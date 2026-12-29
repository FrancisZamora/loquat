// Runs in the isolated world of the three supported sites. No page scripts or API calls.
const provider = {
  "chatgpt.com": "chatgpt",
  "claude.ai": "claude",
  "gemini.google.com": "gemini",
}[location.hostname];
const rules = {
  chatgpt: {
    route: /\/c\/([\w-]+)\/?$/,
    user: '[data-message-author-role="user"]',
    assistant: '[data-message-author-role="assistant"]',
    body: ".markdown, .whitespace-pre-wrap",
  },
  claude: {
    route: /^\/chat\/([\w-]+)\/?$/,
    user: '[data-testid="user-message"]',
    assistant: '[data-testid="assistant-message"], .font-claude-response',
    body: ".standard-markdown, .progressive-markdown",
  },
  gemini: {
    route: /^\/(?:u\/\d+\/)?(?:app|gem\/[\w-]+)\/([\w-]+)\/?$/,
    user: "user-query, user-query-content",
    assistant: "model-response, message-content.model-response-text",
    body: ".query-text, .model-response-text, .markdown",
  },
};
const rule = rules[provider];
const excluded =
  'button, input, textarea, select, script, style, svg, [role="button"], [role="textbox"], [contenteditable="true"], [aria-hidden="true"], [hidden], [data-testid*="thinking"], .thinking-block';
function visible(node) {
  return (
    !node.closest(excluded) &&
    node.getClientRects().length &&
    getComputedStyle(node).visibility === "visible"
  );
}
function outer(nodes) {
  const set = new Set(nodes);
  return nodes.filter((n) => {
    for (let p = n.parentElement; p; p = p.parentElement)
      if (set.has(p)) return false;
    return true;
  });
}
function read(node) {
  // Keep code and paragraph breaks without copying controls, hidden content or form fields.
  let result = "";
  function walk(n) {
    if (n.nodeType === Node.TEXT_NODE) {
      result += n.data;
      return;
    }
    if (
      n.nodeType !== Node.ELEMENT_NODE ||
      n.matches(excluded) ||
      n.matches(
        '.turn-action-controls,.sr-only,[data-testid="chat-response-action-bar"],[data-testid="response-language-live-region"],[data-testid="user-turn-actions"]',
      )
    )
      return;
    const style = getComputedStyle(n);
    if (style.display === "none" || style.visibility === "hidden") return;
    const line = /^(block|list-item|table-row|flex|grid)$/.test(style.display);
    if (line && result && !result.endsWith("\n")) result += "\n";
    if (n.tagName === "BR") result += "\n";
    for (const child of n.childNodes) walk(child);
    if (line && !result.endsWith("\n")) result += "\n";
  }
  walk(node);
  return result.trim();
}
// New layouts use accessible speaker headings in place of role attributes.
function currentTurns() {
  if (provider === "chatgpt") {
    const turns = [];
    for (const h of document.querySelectorAll(
      "main [data-virtualized-turn] h4.sr-only",
    )) {
      const label = h.textContent
        .trim()
        .toLowerCase()
        .replace(/[:：]$/, "")
        .trim();
      const body = h.nextElementSibling;
      if (!body || !visible(body)) continue;
      const bubble = body.querySelector(".bg-user-message");
      const role =
        bubble || label === "you said"
          ? "user"
          : label === "chatgpt said"
            ? "assistant"
            : null;
      if (!role) continue;
      const text = read(bubble || body);
      if (text) turns.push({ role, text });
    }
    return turns;
  }
  if (provider === "gemini") {
    const turns = [];
    for (const section of document.querySelectorAll(
      "article section[aria-label]",
    )) {
      const prompt = section.querySelector(
        '[data-testid="user-prompt-content"]',
      );
      const answer =
        section.matches('[aria-label="Gemini"]') ||
        section.querySelector('[data-testid="chat-response-action-bar"]');
      if (!visible(section) || (!prompt && !answer)) continue;
      const text = read(prompt || section);
      if (text) turns.push({ role: prompt ? "user" : "assistant", text });
    }
    return turns;
  }
  return [];
}

function transcript() {
  const id = location.pathname.match(rule.route)?.[1];
  if (
    !id ||
    new URLSearchParams(location.search).get("temporary-chat") === "true"
  )
    return;
  const messages = [];
  const nodes = [
    ...document.querySelectorAll(rule.user + ", " + rule.assistant),
  ].filter(visible);
  for (const node of outer(nodes)) {
    if (node.closest('aside, nav, [role="dialog"]')) continue;
    const bodies = outer([...node.querySelectorAll(rule.body)].filter(visible));
    const text = (
      bodies.length ? bodies.map(read).join("\n\n") : read(node)
    ).trim();
    if (text)
      messages.push({
        role: node.matches(rule.user) ? "user" : "assistant",
        text,
      });
  }
  if (!messages.length) messages.push(...currentTurns());
  if (messages.length)
    return {
      provider,
      kind: "chat",
      id,
      title: document.title.slice(0, 500),
      messages,
    };
}
let panelSeen = false;
function memory() {
  const marker =
    /^(?:claude[’']s memory|manage (?:saved )?memories|saved memories|saved info|memory(?: summary| from your chats| from chats)?|your saved info|manage memory|your saved memories|what claude remembers|your memory|what (?:claude|gemini|chatgpt) (?:knows|remembers) about you|instructions for gemini)$/i;
  const page =
    /\/(?:saved-info|savedinfo|personal-context|memory|memories|instructions|saved-info-and-instructions|saved-info-and-personalization)\/?$/i.test(
      location.pathname,
    );
  const roots = [
    ...document.querySelectorAll(
      'dialog, [role="dialog"], [data-testid="memory-panel"], [data-testid="memory-modal"]',
    ),
  ]
    .filter(visible)
    .reverse();
  if (/^\/(?:u\/\d+\/)?settings(?:\/|$)/.test(location.pathname)) {
    for (const heading of document.querySelectorAll(
      'main h1,main h2,main h3,main [role="heading"]',
    )) {
      const section = heading.closest("section");
      if (section && visible(heading) && marker.test(heading.innerText.trim()))
        roots.push(section);
    }
  }
  if (page) roots.push(document.querySelector("main") || document.body);
  for (const root of roots) {
    const heading = [
      ...root.querySelectorAll('h1,h2,h3,[role="heading"]'),
    ].find((el) => visible(el) && marker.test(el.innerText.trim()));
    if (
      !page &&
      !heading &&
      !marker.test(root.getAttribute("aria-label") || "") &&
      !root.matches('[data-testid^="memory-"]')
    )
      continue;
    panelSeen = true;
    if (
      provider === "claude" &&
      heading &&
      /^claude[’']s memory$/i.test(heading.innerText.trim())
    ) {
      const notes = [...root.querySelectorAll("tbody tr")]
        .filter(visible)
        .map((row) => {
          const cells = row.querySelectorAll("td");
          if (cells.length < 2 || !cells[0].matches('[role="rowheader"]'))
            return "";
          const value = read(cells[1]);
          return value
            ? [read(cells[0]), value].filter(Boolean).join(": ")
            : "";
        })
        .filter(Boolean);
      if (notes.length)
        return {
          provider,
          kind: "memory",
          id: "saved",
          text: notes.join("\n\n"),
        };
      return;
    }
    const section = heading?.closest('section, [role="tabpanel"]') || root;
    const entries = [
      ...section.querySelectorAll(
        '[data-testid*="memory-item"], [data-testid*="memory-row"], [data-testid="memory-content"], [data-testid="memory-summary"], saved-info-card, .saved-info-item, .memory-item, .memory-content, [role="listitem"], li, tr, .prose, .standard-markdown, .whitespace-pre-wrap, [role="row"]',
      ),
    ].filter((n) => visible(n) && !n.closest("nav,aside,thead"));
    // Some settings views render notes as plain blocks beside a Delete menu.
    if (!entries.length) {
      for (const action of section.querySelectorAll(
        "button[aria-label],button[title]",
      )) {
        if (
          !/^(delete|remove|edit|more options)/i.test(
            action.ariaLabel || action.title || "",
          )
        )
          continue;
        for (
          let parent = action.parentElement;
          parent && parent !== section;
          parent = parent.parentElement
        ) {
          if (
            parent.querySelector("h1,h2,h3,nav,form") ||
            parent.closest("aside,nav")
          )
            break;
          if (visible(parent) && read(parent)) {
            entries.push(parent);
            break;
          }
        }
      }
    }
    const texts = outer(entries).map(read).filter(Boolean);
    if (texts.length)
      return {
        provider,
        kind: "memory",
        id: "saved",
        text: texts.join("\n\n"),
      };
  }
}
let previous = new Map(),
  route = location.pathname,
  timer,
  busy = false;
async function scan() {
  if (busy || !chrome.runtime?.id) return;
  if (location.pathname !== route) {
    route = location.pathname;
    previous.clear();
    scheduleScan();
    return;
  }
  busy = true;
  try {
    const state = await chrome.runtime.sendMessage({ check: provider });
    if (!state?.enabled || route !== location.pathname) return;
    for (const item of [transcript(), memory()]) {
      if (!item) continue;
      const data = JSON.stringify(item);
      if (previous.get(item.kind) === data) continue;
      const result = await chrome.runtime.sendMessage({ capture: item });
      if (result?.accepted) previous.set(item.kind, data);
    }
  } catch {
    /* A reloaded extension needs a page refresh. */
  } finally {
    busy = false;
  }
}
function scheduleScan() {
  clearTimeout(timer);
  timer = setTimeout(scan, 1100);
}
new MutationObserver(scheduleScan).observe(document, {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ["hidden", "open", "aria-hidden"],
});
setInterval(scan, 15000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) scan();
  else scheduleScan();
});
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.inspect) {
    const chat = transcript(),
      notes = memory();
    reply({ provider, turns: chat?.messages.length || 0, notes: !!notes });
  }
  if (msg.rescan) {
    previous.clear();
    scheduleScan();
  }
});
scheduleScan();

// Scan only navigation and history lists. Never follow links embedded in a message.
function historyPage() {
  const paths = new Set();
  const anchors = [...document.querySelectorAll("a[href]")];
  let list;
  for (const link of anchors) {
    if (
      link.closest(
        rule.user + "," + rule.assistant + ",article,[role=dialog],.markdown",
      )
    )
      continue;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !rule.route.test(url.pathname))
      continue;
    if (
      provider === "chatgpt" &&
      !/^\/(?:g\/[\w-]+\/)?c\/[\w-]+\/?$/.test(url.pathname)
    )
      continue;
    if (
      !link.closest(
        'aside,nav,[role=navigation],mat-sidenav,[data-testid*="sidebar"],.conversation-list,.conversations-container',
      ) &&
      location.pathname !== "/recents" &&
      location.pathname !== "/chats"
    )
      continue;
    paths.add(url.pathname);
    list = link;
  }
  // Some layouts collapse the navigation at narrower window sizes.
  if (!list) {
    const menu = document.querySelector(
      'button[aria-label="Open sidebar"],button[aria-label="Expand menu"],button[aria-label="Open menu"]',
    );
    if (menu && visibleControl(menu)) menu.click();
  }
  let container = list?.parentElement;
  while (
    container &&
    (container.scrollHeight <= container.clientHeight + 2 ||
      !/auto|scroll/.test(getComputedStyle(container).overflowY))
  )
    container = container.parentElement;
  if (!container && ["/recents", "/chats"].includes(location.pathname))
    container = document.scrollingElement;
  if (container)
    container.scrollTop += Math.max(200, container.clientHeight * 0.85);
  const more =
    container &&
    container.scrollTop + container.clientHeight < container.scrollHeight - 3;
  if (!more && list) {
    const panel =
      list.closest("nav,aside,main,mat-sidenav,[role=navigation]") ||
      list.parentElement;
    const next = [...panel.querySelectorAll("button")].find(
      (el) =>
        visibleControl(el) &&
        /^(load more|show more chats|older chats|next page)$/i.test(
          el.innerText.trim(),
        ),
    );
    if (next) next.click();
  }
  return { paths: [...paths], more: !!more };
}
function visibleControl(el) {
  return (
    el.getClientRects().length &&
    !el.disabled &&
    getComputedStyle(el).visibility === "visible"
  );
}
const opened = new WeakSet();
function visitMemory() {
  const note = memory();
  if (note) return note;
  if (provider === "chatgpt") {
    const button = [...document.querySelectorAll("button")].find(
      (el) =>
        visibleControl(el) &&
        /^saved memories$/i.test(el.innerText.trim()) &&
        !el.closest("article,nav,aside"),
    );
    if (button && !opened.has(button)) {
      opened.add(button);
      button.click();
      return;
    }
  }
  const controls = document.querySelectorAll(
    "button,[role=button],[role=tab],a[href]",
  );
  for (const el of controls) {
    if (
      opened.has(el) ||
      !visibleControl(el) ||
      el.closest("article,form,.markdown")
    )
      continue;
    const label = (el.innerText || el.getAttribute("aria-label") || "").trim();
    const specific =
      /^(manage (saved )?memories|view memory|view and edit memory|saved info|your claude|instructions for gemini|personal context|memory|personalization)$/i.test(
        label,
      );
    const contextual =
      /^(manage|open|view)$/i.test(label) &&
      /\bmemor(y|ies)\b/i.test(
        el.parentElement?.parentElement?.innerText || "",
      );
    if (!specific && !contextual) continue;
    if (
      el.matches("a") &&
      (el.origin !== location.origin || el.target === "_blank")
    )
      continue;
    if (
      el.matches(
        "[aria-checked], [aria-pressed], [aria-selected=true], [role=switch]",
      )
    )
      continue;
    opened.add(el);
    el.click();
    break;
  }
}
function loadEarlier() {
  const first = document.querySelector(
    rule.user +
      "," +
      rule.assistant +
      ",main [data-virtualized-turn],article [data-testid=user-prompt-content]",
  );
  for (let n = first?.parentElement; n; n = n.parentElement) {
    if (
      n.scrollHeight > n.clientHeight + 5 &&
      /scroll|auto/.test(getComputedStyle(n).overflowY)
    ) {
      n.scrollTop = 0;
      break;
    }
  }
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (
    !msg.historyTask ||
    sender.id !== chrome.runtime.id ||
    msg.provider !== provider
  )
    return;
  if (msg.historyTask === "list") return void reply(historyPage());
  if (msg.historyTask === "memory")
    return void reply({ item: visitMemory() || null, panelSeen });
  if (msg.historyTask === "chat") {
    loadEarlier();
    const item = transcript();
    reply({
      item: item?.id === msg.id ? item : null,
      reason:
        location.pathname.match(rule.route)?.[1] === msg.id
          ? "no_text"
          : "redirect",
    });
  }
});
