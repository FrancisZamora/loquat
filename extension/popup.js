const byId = (id) => document.getElementById(id);
const names = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini" };
const local = chrome.storage.local;
let online;
for (const [id, name] of Object.entries(names)) {
  const row = document.createElement("label");
  row.innerHTML =
    '<span><strong></strong><small></small><small></small></span><input type="checkbox" role="switch">';
  row.querySelector("strong").textContent = name;
  const toggle = row.querySelector("input");
  toggle.id = id;
  toggle.setAttribute("aria-label", "Capture " + name);
  toggle.onchange = async () => {
    const { paused = {} } = await local.get("paused");
    paused[id] = !toggle.checked;
    await local.set({ paused });
    if (toggle.checked) {
      for (const tab of await chrome.tabs.query({}))
        chrome.tabs.sendMessage(tab.id, { rescan: true }).catch(() => {});
    }
  };
  byId("providers").append(row);
}
async function render() {
  const keys = local.getKeys
    ? await local.getKeys()
    : Object.keys(await local.get(null));
  const data = await local.get(keys.filter((k) => !k.startsWith("queue:")));
  const count = keys.filter((k) => k.startsWith("queue:")).length;
  byId("status").textContent =
    (online === undefined
      ? "Checking vault…"
      : online
        ? "Vault connected"
        : "Vault offline") +
    " · " +
    count +
    " pending";
  const scan = data.sweep;
  if (scan) {
    const counts = Object.entries(scan.report).map(
      ([site, r]) =>
        names[site] +
        " " +
        (r.paused
          ? "paused"
          : r.saved +
            "/" +
            r.found +
            " chats, memory " +
            (r.memory
              ? "saved"
              : {
                  panel_missing: "panel not found",
                  no_response: "page unavailable",
                  no_entries: "no entries detected",
                  write: "save failed",
                  interrupted: "interrupted",
                }[r.memoryReason] || "unconfirmed")),
    );
    byId("progress").textContent =
      (scan.current
        ? "Scanning " + names[scan.current]
        : "Scan #" + scan.job + " ended") +
      " · " +
      counts.join(" · ");
  } else
    byId("progress").textContent =
      online === false ? "Connect the CLI to scan history." : "";
  byId("scan").disabled = !online;
  const warning = [
    data.error ||
      (online === false
        ? "Run loquat browser install from the source folder, then retry."
        : ""),
    data.oversize,
  ]
    .filter(Boolean)
    .join("\n");
  byId("warning").hidden = !warning;
  byId("warning").textContent = warning;
  for (const id of Object.keys(names)) {
    const toggle = byId(id);
    toggle.checked = !data.paused?.[id];
    const lines = toggle.parentNode.querySelectorAll("small");
    ["chat", "memory"].forEach((kind, i) => {
      const last = data["last:" + id + ":" + kind];
      lines[i].textContent =
        (i ? "Memory" : "Chat") +
        " · " +
        (last
          ? "#" +
            last.sid +
            " · " +
            new Date(last.time).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })
          : "No checkpoint yet");
    });
  }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const info =
    tab &&
    (await chrome.tabs
      .sendMessage(tab.id, { inspect: true })
      .catch(() => null));
  if (info)
    byId("page").textContent =
      names[info.provider] +
      " · " +
      (data.paused?.[info.provider]
        ? "Capture paused"
        : info.turns +
          " messages detected · " +
          (info.notes
            ? "Memory entries detected"
            : "No memory entries detected"));
}
async function retry() {
  byId("retry").disabled = true;
  try {
    online = (await chrome.runtime.sendMessage({ retry: true }))?.online;
  } finally {
    byId("retry").disabled = false;
    await render();
  }
}
chrome.storage.onChanged.addListener(render);
render();
retry();
byId("retry").addEventListener("click", retry);
byId("scan").onclick = async () => {
  byId("progress").textContent = "Requesting scan…";
  await chrome.runtime.sendMessage({ startScan: true });
  setTimeout(render, 1500);
};
