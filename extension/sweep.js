// A native request contains only a sequence number. URLs come from fixed site
// routes and same-origin history links in a fresh inactive tab.
const routes = {
  claude: {
    list: ["/recents", "/chats"],
    memory: [
      "/new#settings/memory",
      "/settings/memory",
      "/settings/capabilities",
      "/settings/profile",
    ],
  },
  chatgpt: {
    list: ["/"],
    memory: ["/settings/personalization", "/#settings/Personalization"],
  },
  gemini: {
    list: ["/app"],
    memory: ["/saved-info", "/personal-context", "/instructions"],
  },
};
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let running = false;
const scanTabs = new Set();
async function visit(provider, path, action) {
  const url = new URL(path, origins[provider]);
  if (url.origin !== origins[provider]) throw Error("Unexpected history URL");
  const tab = await chrome.tabs.create({ url: url.href, active: false });
  scanTabs.add(tab.id);
  let taken = false;
  const focus = (info) => {
    if (info.tabId === tab.id) taken = true;
  };
  chrome.tabs.onActivated.addListener(focus);
  try {
    const send = async (historyTask, id) => {
      if (taken || (await chrome.tabs.get(tab.id)).active)
        throw Error("Tab in use");
      if ((await local.get("paused")).paused?.[provider]) throw Error("Paused");
      return chrome.tabs
        .sendMessage(tab.id, { historyTask, provider, id })
        .catch(() => null);
    };
    return await action(send);
  } finally {
    chrome.tabs.onActivated.removeListener(focus);
    if (!taken && !(await chrome.tabs.get(tab.id).catch(() => null))?.active)
      await chrome.tabs.remove(tab.id).catch(() => {});
    scanTabs.delete(tab.id);
  }
}
async function discover(provider, stats) {
  const paths = new Map();
  for (const route of routes[provider].list) {
    await visit(provider, route, async (send) => {
      let idle = 0;
      for (let i = 0; i < 1000; i++) {
        await delay(850);
        const page = await send("list");
        const before = paths.size;
        for (const path of page?.paths || []) {
          const id = path.split("/").filter(Boolean).pop();
          if (/^[\w-]{1,160}$/.test(id)) paths.set(id, path);
        }
        idle = before === paths.size && !page?.more ? idle + 1 : 0;
        if (idle >= (paths.size ? 4 : 10)) return;
      }
      stats.limited = 1;
    });
    if (paths.size) break;
  }
  if (!paths.size) stats.limited = 1;
  return [...paths];
}
async function writeScan(item) {
  if (!item || (await local.get("paused")).paused?.[item.provider])
    return false;
  if (new TextEncoder().encode(JSON.stringify(item)).length > 15 * 1024 * 1024)
    return false;
  const result = await chrome.runtime.sendNativeMessage(host, {
    encryptedCapture: item,
  });
  if (!result?.ok) return false;
  await local.set({
    ["last:" + item.provider + ":" + item.kind]: {
      sid: result.sid,
      time: Date.now(),
    },
  });
  return true;
}
async function readChat(provider, [id, path], stats) {
  return visit(provider, path, async (send) => {
    let reason = "no_response";
    let last = "",
      stable = 0,
      item;
    for (let i = 0; i < 22; i++) {
      await delay(750);
      const response = await send("chat", id);
      if (response?.reason) reason = response.reason;
      if (!response?.item) continue;
      item = response.item;
      const current = JSON.stringify(item.messages);
      stable = last === current ? stable + 1 : 0;
      last = current;
      if (stable >= 2) break;
    }
    if (!item) {
      stats.reasons[reason] = (stats.reasons[reason] || 0) + 1;
      return false;
    }
    const ok = await writeScan(item);
    if (!ok) stats.reasons.write = (stats.reasons.write || 0) + 1;
    return ok;
  });
}
async function readMemory(provider, stats) {
  stats.memoryReason = "no_response";
  for (const path of routes[provider].memory) {
    const success = await visit(provider, path, async (send) => {
      for (let i = 0; i < 10; i++) {
        await delay(900);
        const response = await send("memory");
        if (response && stats.memoryReason === "no_response")
          stats.memoryReason = "panel_missing";
        if (response?.panelSeen) stats.memoryReason = "no_entries";
        if (response?.item) {
          stats.memoryReason = "write";
          return writeScan(response.item);
        }
      }
      return false;
    });
    if (success) {
      delete stats.memoryReason;
      return true;
    }
  }
  return false;
}
async function progress(state, done = false) {
  await local.set({
    sweep: {
      ...state,
      paths: state.paths
        ? await sealRecord("paths:" + state.job, state.paths)
        : null,
    },
  });
  const result = await chrome.runtime.sendNativeMessage(host, {
    scan: "progress",
    job: state.job,
    report: state.report,
    done,
  });
  if (!result?.ok) throw Error("Job expired");
}
async function sweep(command = "poll") {
  if (running) return;
  running = true;
  try {
    const { job } = await chrome.runtime.sendNativeMessage(host, {
      scan: command,
    });
    if (!job) return;
    await chain;
    const saved = (await local.get("sweep")).sweep;
    if (saved?.job === job && saved.paths)
      saved.paths = await openRecord("paths:" + job, saved.paths);
    const state =
      saved?.job === job
        ? saved
        : { job, report: {}, completed: [], paths: null, index: 0 };
    for (const provider of Object.keys(routes)) {
      if (state.completed.includes(provider)) continue;
      const stats = (state.report[provider] ??= {
        found: 0,
        saved: 0,
        failed: 0,
        memory: 0,
        paused: 0,
        limited: 0,
      });
      stats.reasons ??= {};
      state.current = provider;
      await progress(state);
      const paused = async () =>
        !!(await local.get("paused")).paused?.[provider];
      if (!(await paused())) {
        if (!state.paths) {
          stats.memory = Number(
            await readMemory(provider, stats).catch(() => {
              stats.memoryReason = "interrupted";
              return false;
            }),
          );
          state.paths = await discover(provider, stats).catch(() => {
            stats.limited = 1;
            return [];
          });
          stats.found = state.paths.length;
          await progress(state);
        }
        while (state.index < state.paths.length && !(await paused())) {
          const entry = state.paths[state.index];
          if (
            await readChat(provider, entry, stats).catch(() => {
              stats.reasons.interrupted = (stats.reasons.interrupted || 0) + 1;
              return false;
            })
          )
            stats.saved++;
          else stats.failed++;
          state.index++;
          await progress(state);
        }
      }
      stats.paused = Number(await paused());
      state.paths = null;
      state.index = 0;
      state.completed.push(provider);
      await progress(state);
    }
    state.current = null;
    await progress(state, true);
  } catch {
    // The next alarm resumes at the last persisted cursor when the bridge returns.
  } finally {
    running = false;
  }
}
chrome.alarms.onAlarm.addListener(() => sweep());
chrome.runtime.onStartup.addListener(() => sweep());
chrome.runtime.onInstalled.addListener(() => sweep());
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.startScan && sender.url === chrome.runtime.getURL("popup.html")) {
    reply({ started: !running });
    sweep("request");
  }
});
