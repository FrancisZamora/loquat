// Optional integration test. Uses Chrome for Testing and synthetic provider pages.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const http = require("node:http");
const root = fs.mkdtempSync(path.join(os.tmpdir(), "loquat-test-"));
const origin = "chrome-extension://llfjkkbfmifbpjmiinflhiomppmpclok/";
async function run() {
  const fixtures = [
    [
      "chatgpt.com/c/chat-1",
      '<div data-message-author-role="user">Question</div><div data-message-author-role="assistant"><div class="markdown">Answer</div></div>',
      '<h2>Manage memories</h2><div>Use metric chatgpt.com<button aria-label="Delete memory">Delete</button></div>',
    ],
    [
      "claude.ai/chat/chat-2",
      '<div data-testid="user-message">Question</div><div class="font-claude-response"><div class="standard-markdown">Answer</div></div>',
      '<h2>Memory summary</h2><div class="prose">Use metric claude.ai</div>',
    ],
    [
      "gemini.google.com/app/chat-3",
      '<user-query><div class="query-text">Question</div></user-query><model-response><div class="model-response-text"><div class="markdown">Answer</div></div></model-response>',
      "<h2>Saved info</h2><ul><li>Use metric gemini.google.com<button>Delete</button></li></ul>",
    ],
  ];

  const ext = path.join(root, "extension");
  fs.cpSync(path.join(__dirname, "extension"), ext, { recursive: true });
  const hosts = {};
  for (const [example, chat, notes] of fixtures) {
    const site = example.split("/")[0];
    const route = example.slice(site.length);
    const server = http.createServer((req, res) => {
      const list =
        '<nav><a href="' +
        route +
        '">Older</a><a href="' +
        route +
        '-second">Newer</a><a href="https://elsewhere.invalid/c/ignore">Outside</a></nav>';
      const updated =
        site === "chatgpt.com"
          ? '<div data-virtualized-turn><div><h4 class="sr-only">You said:</h4><div><div class="bg-user-message">Question</div></div></div><div><h4 class="sr-only">ChatGPT said:</h4><div><p>Answer</p><div class="turn-action-controls">Copy</div></div></div></div>'
          : site === "gemini.google.com"
            ? '<article><section aria-label="You"><div data-testid="user-prompt-content">Question</div></section><section aria-label="Gemini"><p>Answer</p><div data-testid="chat-response-action-bar">Copy</div></section></article>'
            : chat;
      const memory = '<div role="dialog">' + notes + "</div>";
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(
        "<!doctype html><title>Fixture</title><main>" +
          (req.url.startsWith(route)
            ? req.url.includes("second")
              ? updated
              : chat
            : list +
              (site === "claude.ai"
                ? '<div role="dialog"><h2>Claude’s memory</h2><table><tbody><tr><td role="rowheader">Units</td><td>Metric</td><td>Today</td><td>Delete</td></tr></tbody></table></div>'
                : site === "chatgpt.com"
                  ? '<button onclick="document.querySelector(&quot;dialog&quot;).showModal()">saved memories</button><dialog><h2>Saved memories</h2><span class="whitespace-pre-wrap">Metric</span></dialog>'
                  : memory)) +
          "</main>",
      );
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    server.unref();
    hosts[site] = "127.0.0.1:" + server.address().port;
  }
  for (const file of ["worker.js", "capture.js"]) {
    const name = path.join(ext, file);
    let src = fs
      .readFileSync(name, "utf8")
      .replaceAll("https://", "http://")
      .replaceAll("location.hostname", "location.host");
    for (const [site, host] of Object.entries(hosts))
      src = src.replaceAll(site, host);
    fs.writeFileSync(name, src);
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(ext, "manifest.json")));
  manifest.content_scripts[0].matches = ["http://127.0.0.1/*"];
  fs.writeFileSync(path.join(ext, "manifest.json"), JSON.stringify(manifest));
  const ctx = await chromium.launchPersistentContext(
    path.join(root, "profile"),
    {
      channel: "chromium",
      ignoreDefaultArgs: ["--disable-extensions"],
      headless: true,
      args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
    },
  );
  try {
    const worker =
      ctx.serviceWorkers()[0] ||
      (await ctx.waitForEvent("serviceworker", { timeout: 10000 }));
    assert.equal(worker.url(), origin + "worker.js");
    await worker.evaluate(() => {
      chrome.runtime.sendNativeMessage = async () => {
        throw Error("offline");
      };
    });
    const pages = await Promise.all(
      fixtures.map(async ([url, chat, notes]) => {
        const page = await ctx.newPage();
        const site = url.split("/")[0];
        await page.goto("http://" + hosts[site] + url.slice(site.length));
        await page.evaluate(
          (html) => {
            document.body.innerHTML = html;
          },
          "<main>" +
            chat +
            "</main><div role=dialog>" +
            notes +
            "<textarea>Draft</textarea></div>",
        );
        return page;
      }),
    );
    const queue = () =>
      worker.evaluate(async () =>
        Object.entries(await chrome.storage.local.get(null))
          .filter(([k]) => k.startsWith("queue:"))
          .map(([, item]) => item),
      );
    const waitFor = async (n) => {
      for (let i = 0; i < 50; i++) {
        if ((await queue()).length === n) return;
        await new Promise((r) => setTimeout(r, 100));
      }
      assert.equal((await queue()).length, n);
    };
    await waitFor(6);
    await pages[0]
      .locator(".markdown")
      .evaluate((node) => (node.textContent += " complete"));
    await waitFor(7);
    const popup = await ctx.newPage();
    popup.on("pageerror", console.error);
    await popup.goto(origin + "popup.html");
    await popup
      .getByText("Vault offline", { exact: false })
      .waitFor({ timeout: 5000 });
    await popup.locator("#claude").uncheck();
    await pages[1]
      .locator(".standard-markdown")
      .evaluate((node) => (node.textContent = "Paused"));
    await pages[2]
      .locator("li")
      .evaluate((node) => (node.textContent = "Use Celsius"));
    await waitFor(8);
    const encrypted = await queue();
    assert.ok(
      encrypted.every(
        (row) => row.v === 1 && row.body && !row.messages && !row.text,
      ),
    );
    const captures = await worker.evaluate(async () => {
      queueKey = undefined;
      const entries = Object.entries(
        await chrome.storage.local.get(null),
      ).filter(([k]) => k.startsWith("queue:"));
      const [key, record] = entries[0];
      let rejected = false;
      try {
        await openRecord("wrong:" + key, record);
      } catch {
        rejected = true;
      }
      if (!rejected || (await getKey(false)).extractable)
        throw Error("Queue integrity check failed");
      return Promise.all(
        entries
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, item]) => openRecord(k, item)),
      );
    });
    assert.equal(captures.filter((c) => c.kind === "chat").length, 4);
    for (const c of captures) {
      if (c.kind === "chat") {
        assert.deepEqual(
          c.messages.map((m) => m.role),
          ["user", "assistant"],
        );
        assert.equal(c.messages[0].text, "Question");
        assert.match(c.messages[1].text, /^Answer( complete)?$/);
      } else assert.match(c.text, /^Use (metric [a-z.]+|Celsius)$/);
    }
    const cli = (args, input) =>
      execFileSync(
        "python3",
        [
          path.join(__dirname, "loquat.py"),
          "--vault",
          path.join(root, "vault"),
          ...args,
        ],
        {
          input,
          env: { ...process.env, LOQUAT_KEY_DIR: path.join(root, "keys") },
        },
      );
    for (const item of captures) {
      const data = Buffer.from(JSON.stringify(item));
      const header = Buffer.alloc(4);
      header.writeUInt32LE(data.length);
      const out = cli(["native", origin], Buffer.concat([header, data]));
      assert.equal(out.readUInt32LE(), out.length - 4);
      assert.ok(JSON.parse(out.subarray(4)).ok);
    }
    cli(["verify"]);
    console.log(cli(["browser", "status"]).toString());
    const dest = path.join(root, "transfer");
    cli(["export", dest, "--source", "browser"]);
    const records = fs.readFileSync(path.join(dest, "records.jsonl"), "utf8");
    assert.equal(records.trim().split("\n").length, 6);
    assert.ok(
      records.includes("Answer complete") && records.includes("Use Celsius"),
    );
    await worker.evaluate(() => {
      chrome.runtime.sendNativeMessage = async () => ({
        ok: true,
        sid: 8,
        encrypted: true,
      });
    });
    await popup.locator("#retry").click();
    await waitFor(0);
    await popup
      .getByText("Vault connected", { exact: false })
      .waitFor({ timeout: 5000 });
    for (const page of pages) await page.close();
    await worker.evaluate(async () => {
      await chrome.storage.local.set({ paused: {} });
      globalThis.writes = [];
      chrome.runtime.sendNativeMessage = async (host, item) => {
        if (item.scan === "progress" && item.done)
          globalThis.done = item.report;
        if (item.encryptedCapture)
          globalThis.writes.push(item.encryptedCapture);
        return { ok: true, job: 1, sid: 9 };
      };
    });
    await popup.locator("#scan").click();
    for (let i = 0; i < 90; i++) {
      if (await worker.evaluate(() => !!globalThis.done)) break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    const result = await worker.evaluate(() => ({
      report: globalThis.done,
      writes: globalThis.writes,
    }));
    console.log(result.report);
    for (const record of result.writes.filter(
      (r) => r.kind === "chat" && r.id.endsWith("second"),
    )) {
      assert.deepEqual(
        record.messages.map((m) => m.text),
        ["Question", "Answer"],
      );
    }
    assert.equal(
      result.writes.find((r) => r.kind === "memory" && r.provider === "claude")
        .text,
      "Units: Metric",
    );
    for (const site of ["chatgpt", "claude", "gemini"]) {
      assert.equal(result.report[site].found, 2);
      assert.equal(result.report[site].saved, 2);
      assert.equal(result.report[site].memory, 1);
      assert.equal(result.writes.filter((x) => x.provider === site).length, 3);
    }
    console.log(
      "Background scan of six unopened chats and three memory views passed.",
    );
    if (process.env.LOQUAT_SCREENSHOT)
      await popup
        .locator("body")
        .screenshot({ path: process.env.LOQUAT_SCREENSHOT });
    console.log(
      "Capture, pause, offline queue, native protocol, export and retry passed.",
    );
  } finally {
    await ctx.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
