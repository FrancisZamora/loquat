# Command guide

## Terminal

Run `loquat` for the single-fruit welcome screen and quick commands. This does not open your vault or start a backup. Run `loquat run` for the live dashboard. The logo shrinks to fit shorter terminals. Set `NO_COLOR=1` for monochrome output. Piped output and scheduled jobs omit the artwork.

### Terminal colors

Loquat uses golden loquat `#F5A623` in truecolor terminals. For Apple Terminal and standard 256-color sessions the fallback is xterm 214 (`#FFAF00`). Basic ANSI terminals use the theme's yellow and green. Theme overrides can affect the result. The surrounding background and body text follow your terminal profile.

If automatic detection is wrong, try `LOQUAT_COLOR=256 loquat` or `LOQUAT_COLOR=truecolor loquat`. For a basic palette use `LOQUAT_COLOR=ansi loquat`. Use `NO_COLOR=1 loquat` for monochrome. To persist a choice, set the variable in your shell startup file. NO_COLOR takes priority.

## Read chats and agent sessions

Run `loquat backup --local-only` to refresh the local checkpoint, then `loquat chats` or **Loquat Chats.command**. The list combines browser captures, recognized local agent sessions and inbox exports. The provider filter groups browser and local files under the same provider. Use `--provider browser` to restrict the list to web captures. Search covers titles and message text.

Chats are listed newest first. Each entry shows the time of the last message, the project folder and the last thing you and the agent said. Browser captures have no message times, so they show when that version was saved. Logs written by sub-agents and automatic reviewers are hidden from this list and from migrations that include every chat. They are still backed up. Add `--subagents` to list them.

```sh
loquat chats --provider codex --search "project"
loquat chats --provider antigravity
loquat chat ID | less
loquat chat ID --versions
loquat chats ID --id 12
loquat chats --provider claude --full | less
loquat chat latest | less
```

Use a chat ID from the list. The versions command lists the newest checkpoint with each distinct file version for browser and standalone session logs. To find a removed chat, use `loquat list` and `loquat chats --id NUMBER`. Imported multi-chat files can have different IDs after edits. `loquat chat latest` reads the agent chat with the newest message directly from its live log, and `--provider` on `loquat chats latest` limits it to one agent. `current` requires CODEX_THREAD_ID in the shell. Live reads do not update the vault.

Full transcripts show recognized user and assistant text in order, including visible Codex progress messages. They exclude tool records, hidden reasoning and binary attachments. ChatGPT exports use the active branch. Partial captures and unsupported formats can leave gaps. Displayed titles and messages can remain in terminal scrollback.

## Browse provider folders

```sh
loquat files
loquat files .claude
loquat files .gemini --tree
loquat files .gemini/antigravity --saved --tree
loquat files .chatgpt --saved --tree
loquat files .codex/sessions --id 12 --tree
```

Local listings show names and file sizes, skip symbolic links and never print contents. The checkpoint view groups browser captures under virtual paths such as `.chatgpt/browser/` even when no corresponding home folder exists. Browser accounts do not require local dotfolders. Backups include only selected paths. Optional .chatgpt inputs include conversations*.json, JSON and JSONL files under chats/, memories.json, memory.md and Markdown under memories/. Gemini Markdown under memories/ is also supported. Avoid storing credentials there.

## Reading scan results

The browser vault section of `loquat status` counts files in the latest checkpoint. The history scan section counts recognized links and saves in that single pass. A chat can be only partially rendered. Missed counts only include attempted links. Memory is checked separately. A previously saved file can exist even if the most recent scan could not open the panel or detect entries. An older scan with no error detail is marked unconfirmed.

## Recover and move data

```sh
loquat list
loquat browser history --provider claude
loquat verify
loquat restore ~/loquat-originals --id 1
loquat export ~/loquat-migration --source browser --target chatgpt
loquat export ~/loquat-agent --source codex --target gemini
```

Use a new output directory. Omit --id for the latest snapshot. Omit --source to include all sources. Browser originals are text transcripts in JSON and memory Markdown. Export produces individual Markdown files, records.jsonl and a README with transfer instructions and skipped file notices. Review selected files before sharing. Importing context does not recreate provider accounts.

If Loquat reports **Legacy database**, follow the [vault upgrade guide](legacy-vaults.md).
