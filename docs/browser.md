# Browser capture

## Browser setup

```sh
loquat browser install
loquat backup
loquat status
loquat run
```

On Windows, use the packaged executable and the default vault for browser capture. Registration is per user. If you move the package, run `loquat browser install` again and reload the extension.

Open `chrome://extensions` in your regular browser profile, enable Developer mode and choose **Load unpacked**. Pick the extension directory printed by browser install. On a Mac, press Command-Shift-G in the file window to paste it. Use one profile. For Chromium use `loquat browser install --browser chromium`. Sign in to the providers you want. The popup switches enable or pause each provider. The extension runs only on claude.ai, chatgpt.com and gemini.google.com, outside incognito.

- **backup** captures local files immediately and queues a history scan. Keep Chrome running. The extension checks the local native host every minute. You can also use **Scan existing history** in the popup. Repeated requests reuse an active job. Use **backup --local-only** for agent files alone.
- **run** starts with a backup and refreshes the terminal dashboard. Press b to back up, v to verify or q to exit. The local interval defaults to 300 seconds. Change it with `loquat run --interval 900`. Automatic browser rescans run daily. Use --local-only to skip browser requests. Quitting leaves the queued browser job intact.
- **schedule install** creates an hourly job in Windows Task Scheduler or macOS LaunchAgents and requests a daily browser scan. On Windows the task runs while you are signed in. On macOS check `~/.loquat/routine.log` and `errors.log`. With Homebrew, the job and the Chrome connection follow upgrades. The extension lives in `~/.loquat/extension`, and Loquat updates it there. Chrome uses the new files after a restart or a reload in `chrome://extensions`. If you move a source checkout, run `loquat schedule install` and `loquat browser install` again.
- **status** separates local file counts, browser records in the vault and the latest scan results. A finished scan means the discovered list was processed. Compare counts with the account. A missing memory result means no recognized memory text was confirmed in that pass. Pausing a provider skips remaining items. Resume and start a new scan to try again.

## Coverage and privacy

Local backup reads default paths under your home directory. Claude Code project JSONL and memory Markdown, Codex sessions and archived sessions, Gemini CLI chats and checkpoints, Antigravity app, CLI and IDE transcripts, Pi JSONL, Copilot CLI session events and selected instruction files are included. Custom locations, project-local instructions and remote-only agent state may be missing. The vault stores original bytes even when conversion does not understand a record. Place optional JSON, JSONL, ZIP, text, Markdown, CSV or HTML imports in ~/.loquat/inbox.

The browser uses temporary background tabs to visit signed-in history lists and recognized memory settings. It follows same-site chat links, scrolls lists, reads rendered text and stores a version when it changes. It also observes supported conversations you open normally. Opening a page may change read or recent status. Only use this on accounts you own and where you have permission. The extension does not request cookies, send prompts, or call private provider APIs. It does load pages from the three services, which may record these visits.

**A scan cannot prove full account coverage.** Layout changes, other languages, collapsed or virtualized lists, archived chats, other workspaces, attachments, alternate branches, access challenges, rate limits, temporary chats and hidden personalization can leave gaps. Memory recognition relies on English labels and common controls. Partial or newer views may replace a fuller view in the latest snapshot. Prior snapshots remain available. There is one current memory file per provider. Separate OS users are recommended for separate accounts. Do not rely on one successful scan as your only backup.

Browser captures are limited to 15 MiB per record. Ordinary captures queue locally during native host outages. History scans retain progress and report failures. Check for pending data before removing the extension. Use `loquat browser remove` to unregister the native host and disable the extension to stop recording. The queue and vault payloads are encrypted. Use an encrypted disk, protect exports, monitor disk space and keep a separate encrypted backup of the idle vault. Treat restored content as untrusted. Logs may contain secrets.
