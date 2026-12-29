importScripts("crypto.js", "sweep.js");
const host = "org.loquat.backup";
const origins = {
  claude: "https://claude.ai",
  chatgpt: "https://chatgpt.com",
  gemini: "https://gemini.google.com",
};
const local = chrome.storage.local;
local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
chrome.alarms.create("retry", { periodInMinutes: 1 });
const pending = (key) => key.startsWith("queue:");
async function queueKeys() {
  const keys = local.getKeys
    ? await local.getKeys()
    : Object.keys(await local.get(null));
  return keys.filter(pending).sort();
}
async function badge() {
  const data = await local.get(["error", "oversize"]);
  const count = (await queueKeys()).length;
  await chrome.action.setBadgeBackgroundColor({ color: "#aa471c" });
  await chrome.action.setBadgeText({
    text: data.error || data.oversize ? "!" : count ? String(count) : "",
  });
}
async function drain() {
  for (const key of await queueKeys()) {
    let item;
    try {
      item = await openRecord(key, (await local.get(key))[key]);
    } catch {
      await local.set({
        error:
          "Unable to decrypt a pending save. Keep this browser profile and its data.",
      });
      return badge();
    }
    let response;
    try {
      response = await chrome.runtime.sendNativeMessage(host, {
        encryptedCapture: item,
      });
    } catch {
      await local.set({
        error: "CLI unavailable. Run loquat browser install, then retry.",
      });
      return badge();
    }
    if (!response?.ok) {
      await local.set({
        error: "Vault write failed. Check disk space and the CLI installation.",
      });
      return badge();
    }
    await local.set({
      ["last:" + item.provider + ":" + item.kind]: {
        time: Date.now(),
        sid: response.sid,
      },
    });
    await local.remove(key);
  }
  await local.remove("error");
  await badge();
}
let chain = Promise.resolve();
function serialize(task) {
  const result = chain.then(task);
  chain = result.catch(async () => {
    await local.set({ error: "Local storage failed. Check free space." });
    await badge();
  });
  return result;
}
// Upgrade local plaintext queue entries before any attempt to send them.
serialize(async () => {
  for (const key of await queueKeys()) {
    const old = (await local.get(key))[key];
    if (old?.provider && old?.kind && !old.v)
      await local.set({ [key]: await sealRecord(key, old) });
  }
  const { sweep: old } = await local.get("sweep");
  if (Array.isArray(old?.paths))
    await local.set({
      sweep: { ...old, paths: await sealRecord("paths:" + old.job, old.paths) },
    });
});
chrome.alarms.onAlarm.addListener(() => serialize(drain));
chrome.runtime.onStartup.addListener(() => serialize(drain));
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (msg.check && sender.tab && sender.origin === origins[msg.check]) {
    local.get("paused").then((data) =>
      reply({
        enabled: !scanTabs.has(sender.tab.id) && !data.paused?.[msg.check],
      }),
    );
    return true;
  }
  if (
    msg.capture &&
    sender.tab &&
    sender.frameId === 0 &&
    sender.origin === origins[msg.capture.provider]
  ) {
    const item = msg.capture;
    serialize(async () => {
      if ((await local.get("paused")).paused?.[item.provider])
        return reply({ accepted: false });
      if (
        new TextEncoder().encode(JSON.stringify(item)).length >
        15 * 1024 * 1024
      ) {
        await local.set({
          oversize: "A capture exceeded 15 MiB and was skipped.",
        });
        await badge();
        return reply({ accepted: false });
      }
      const key = "queue:" + Date.now() + ":" + crypto.randomUUID();
      await local.set({ [key]: await sealRecord(key, item) });
      reply({ accepted: true });
      await drain();
    }).catch(() => reply({ accepted: false }));
    return true;
  }
  if (sender.url !== chrome.runtime.getURL("popup.html")) return;
  if (msg.retry) {
    serialize(async () => {
      await drain();
      const result = await chrome.runtime
        .sendNativeMessage(host, { ping: true })
        .catch(() => null);
      reply({ online: !!result?.encrypted });
    }).catch(() => reply({ online: false }));
    return true;
  }
});
