# Loquat

[![CI](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml)

```text
   ▄▄▄▄▄    ▄█▀
    ▀████▄ ██        ██                                   ██
       ▀████▄        ██ ▄█▀▀▀█▄ ▄█▀▀▀██ ██   ██ ▄█▀▀▀██ ▀▀██▀▀
      ▄███████▄      ██ ██   ██ ██   ██ ██   ██ ██   ██   ██
     ███████████     ██ ▀█▄▄▄█▀ ▀█▄▄▄██ ▀█▄▄▄██ ▀█▄▄▄██   ▀█▄▄
    █████████████                    ██
    █████████████
     ▀█████████▀     Your AI history, yours to keep.
       ▀▀███▀▀       v0.6.0
```

**Back up your AI conversations and memories to an encrypted vault on your computer.** Search across providers, recover an earlier version of a chat, or carry selected context into a new tool.

Loquat works with Claude, ChatGPT and Gemini through an optional Chrome extension. It also reads local sessions from Claude Code, Codex, Gemini CLI, Pi and Copilot CLI. No Loquat account or hosted service is required.

## Install

### Windows 10 and 11 (x64)

Download [Loquat for Windows](https://github.com/FrancisZamora/loquat/releases/download/v0.6.0/loquat-windows-x64.zip). Extract the full ZIP to a permanent location. Open the extracted `loquat` folder in Windows Terminal and run these PowerShell commands.

```powershell
.\loquat.exe --version
.\loquat.exe backup --local-only
.\loquat.exe status
```

Keep `loquat.exe`, `_internal` and `extension` together. No Python installation is required. Add the extracted folder to your user Path to use `loquat` from any terminal, or replace `loquat` with `.\loquat.exe` in the examples. The executable is unsigned. Compare the ZIP's SHA-256 with the [release checksums](https://github.com/FrancisZamora/loquat/releases/tag/v0.6.0) before running it.

### macOS (Intel and Apple silicon)

Review the [formula](https://github.com/FrancisZamora/homebrew-loquat/blob/main/Formula/loquat.rb) before trusting it. Skip the first line if your Homebrew version has no `trust` command.

```sh
brew trust --formula franciszamora/loquat/loquat
brew install franciszamora/loquat/loquat
loquat
```

To use the short name, run `brew tap franciszamora/loquat` once, then `brew install loquat`. The [Homebrew tap](https://github.com/FrancisZamora/homebrew-loquat) includes the CLI and unpacked extension.

## Make your first backup

For local coding agents, run these commands in a private terminal.

```sh
loquat backup --local-only
loquat chats
loquat memories
loquat verify
```

For browser conversations, run `loquat browser install`, then [load the extension in Chrome](#browser-setup). Run `loquat backup` and check `loquat status`. Browser capture depends on what the signed-in pages display. [Check the coverage limits](#coverage-and-privacy) and [save a recovery key](#encryption-and-recovery) before relying on a backup.

| What you want to do | Command |
| --- | --- |
| Open the dashboard | `loquat run` |
| Find a conversation by its text | `loquat chats --search "database design"` |
| Read a transcript | `loquat chat ID` |
| Find an earlier capture | `loquat chat ID --versions` |
| Browse checkpoint files | `loquat files --saved --tree` |
| Schedule hourly backups on Windows or macOS | `loquat schedule install` |
| Package selected chats and memories | `loquat migrate` |

The [migration wizard](#migration-wizard) creates a **plaintext ZIP** with Markdown and JSON files you can review and share. You choose what to copy into the destination. Loquat does not upload the archive or rebuild a provider’s native sidebar.

## Run from source

Use Python 3.10+ on macOS or Linux. The browser extension requires Chrome or Chromium 120+.

```sh
git clone https://github.com/FrancisZamora/loquat.git
cd loquat
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python loquat.py --help
```

Use `.venv/bin/python loquat.py` in place of `loquat` in the examples below. Keep the environment installed while using scheduled backups or the browser bridge.

## Terminal

Run `loquat` for the single-fruit welcome screen and quick commands. This does not open your vault or start a backup. Run `loquat run` for the live dashboard. The logo shrinks to fit shorter terminals. Set `NO_COLOR=1` for monochrome output. Piped output and scheduled jobs omit the artwork.

### Terminal colors

Loquat uses golden loquat `#F5A623` in truecolor terminals. For Apple Terminal and standard 256-color sessions the fallback is xterm 214 (`#FFAF00`). Basic ANSI terminals use the theme's yellow and green. Theme overrides can affect the result. The surrounding background and body text follow your terminal profile.

If automatic detection is wrong, try `LOQUAT_COLOR=256 loquat` or `LOQUAT_COLOR=truecolor loquat`. For a basic palette use `LOQUAT_COLOR=ansi loquat`. Use `NO_COLOR=1 loquat` for monochrome. To persist a choice, set the variable in your shell startup file. NO_COLOR takes priority.

<details>
<summary>Build a private Homebrew tap</summary>

Run `./install-local.sh` from the unpacked source directory on a Mac with Homebrew, Python 3 and Git. The installer builds a local source archive and a file-backed Git tap under ~/.local/share/loquat, registers loquat/local and runs `brew install loquat`. No repository is published. Keep that directory for reinstalls. The installer downloads binary dependencies from PyPI and builds a private Python 3.13 environment in the formula. You can also use `python3 loquat.py` in place of `loquat` after installing the requirements.

</details>

## Encryption and recovery

Loquat encrypts compressed data blocks and snapshot manifests with AES-256-GCM. File paths are inside those manifests. An independent key derived with HKDF protects the deduplication index. Loquat still exposes database size, repeated blocks, timestamps, scan statistics and checkpoint counts. It does not detect deletion or rollback of the entire database.

On Windows, Loquat uses DPAPI to protect the vault key under your Windows account in `%LOCALAPPDATA%\Loquat\keys`. The default vault is `%USERPROFILE%\.loquat`. On macOS each vault gets a random key in the login Keychain. On Linux the key is a private file in `~/.config/loquat/keys`. Setting `LOQUAT_KEY_DIR` explicitly selects a separate key file directory. Windows still uses DPAPI with this override. Use that override consistently across all processes or leave it unset. Never store keys with the archive. These protections cannot stop a process with access to the unlocked user's key or a compromised browser profile.

**Save a recovery key before relying on your vault.** The key alone cannot restore conversations. Keep a copy of the idle vault.sqlite as well. Recovery files and portable memory bundles use separate passphrases, scrypt (N=131072, r=8, p=1), fresh salts and AES-256-GCM. Use long unique passphrases and store them separately. A forgotten passphrase cannot be reset without access to the original key or vault.

```sh
loquat recovery save ~/loquat-recovery.lq
# On the new computer, first copy the idle vault.sqlite to ~/.loquat/
loquat recovery load ~/loquat-recovery.lq
loquat verify
```

Recovery checks the vault identity and key before installation. It refuses to replace an existing key. The CLI never asks for a passphrase in a command argument.

Encryption does not erase earlier disk snapshots, logs, old database copies, original agent logs, inbox files or previously exported text. Keep full-disk encryption enabled. Restores, ordinary exports and provider handoff files are **plaintext**. Protect them accordingly.

## Browse saved memories

Run `loquat memories` to see short previews grouped by matching text, with an ID and source labels. Use `loquat memories ID` for one complete note or `loquat memories --full` for full text and source paths. Filter with `--provider claude`, `--search "language"` or `--id 12` for an earlier checkpoint. Add `--instructions` to include agent guidance. This uses the migration filters below. Review in a private terminal because text can remain in scrollback. No export files are created.

## Migrate saved memories

Use the memory commands to avoid transferring a full chat archive. The source is the latest snapshot unless you choose --id.

```sh
# Direct transfer from a local checkpoint to reviewed ChatGPT text
loquat memory migrate ~/chatgpt-notes --source claude --target chatgpt

# Transfer an encrypted bundle between machines
loquat memory pack ~/memories.lq --source browser
loquat memory unpack ~/memories.lq --target loquat
loquat memory migrate ~/gemini-notes --source imported --target gemini

# Or prepare reviewed text from a bundle without opening a vault
loquat memory unpack ~/memories.lq ~/claude-notes --target claude
```

Pack collects **unreviewed** candidates and their source paths in an encrypted file. Only give the bundle and passphrase to someone who should see all those candidates. Unpack or migrate shows the text and sources in the terminal. Use **y** to accept, **e** to replace, **Enter** to skip or **q** to cancel. Review in private because the terminal may retain scrollback. Importing to loquat stores approved notes in the encrypted vault without writing a plaintext staging directory. Other targets create numbered text files and a guide for manual use. No provider account or live agent instruction file is modified.

Inputs include saved browser memories, Claude Code and Codex memory directories, imported notes, memory files under inbox/memories, and named memory files such as memories.json and memory.md inside the inbox or ZIPs. Use --instructions to include supported agent guidance files. Loquat does not infer personal facts from chat transcripts. It groups whitespace-normalized duplicates, flags competing labeled values and possible contact details, and excludes some likely secrets and hostile instructions. These are heuristics. Review the output before sharing. Unsupported JSON structures and incomplete provider memory views can miss entries.

Choose chatgpt, claude, gemini, codex, claude-code, gemini-cli, portable or loquat as the target. --limit controls characters per output file (default 3000). Oversized individual notes require editing or a larger limit. Provider limits and memory behavior vary. Check what the receiving service retained after using its import controls.

## Browser setup

```sh
loquat browser install
loquat backup
loquat status
loquat run
```

On Windows, use the packaged executable and the default vault for browser capture. Registration is per user. If you move the package, run `loquat browser install` again and reload the extension.

Open `chrome://extensions` in your regular browser profile, enable Developer mode and choose **Load unpacked**. Pick the extension directory printed by browser install. Use one profile. For Chromium use `loquat browser install --browser chromium`. Sign in to the providers you want. The popup switches enable or pause each provider. The extension runs only on claude.ai, chatgpt.com and gemini.google.com, outside incognito.

- **backup** captures local files immediately and queues a history scan. Keep Chrome running. The extension checks the local native host every minute. You can also use **Scan existing history** in the popup. Repeated requests reuse an active job. Use **backup --local-only** for agent files alone.
- **run** starts with a backup and refreshes the terminal dashboard. Press b to back up, v to verify or q to exit. The local interval defaults to 300 seconds. Change it with `loquat run --interval 900`. Automatic browser rescans run daily. Use --local-only to skip browser requests. Quitting leaves the queued browser job intact.
- **schedule install** creates an hourly job in Windows Task Scheduler or macOS LaunchAgents and requests a daily browser scan. On Windows the task runs while you are signed in. On macOS check `~/.loquat/routine.log` and `errors.log`. Use `loquat schedule remove` before reinstalling the job after an upgrade. Re-register the native host and reload the extension if its location changes.
- **status** separates local file counts, browser records in the vault and the latest scan results. A finished scan means the discovered list was processed. Compare counts with the account. A missing memory result means no recognized memory text was confirmed in that pass. Pausing a provider skips remaining items. Resume and start a new scan to try again.

## Coverage and privacy

Local backup reads default paths under your home directory. Claude Code project JSONL and memory Markdown, Codex sessions and archived sessions, Gemini CLI chats and checkpoints, Pi JSONL, Copilot CLI session events and selected instruction files are included. Custom locations, project-local instructions and remote-only agent state may be missing. The vault stores original bytes even when conversion does not understand a record. Place optional JSON, JSONL, ZIP, text, Markdown, CSV or HTML imports in ~/.loquat/inbox.

The browser uses temporary background tabs to visit signed-in history lists and recognized memory settings. It follows same-site chat links, scrolls lists, reads rendered text and stores a version when it changes. It also observes supported conversations you open normally. Opening a page may change read or recent status. Only use this on accounts you own and where you have permission. The extension does not request cookies, send prompts, or call private provider APIs. It does load pages from the three services, which may record these visits.

**A scan cannot prove full account coverage.** Layout changes, other languages, collapsed or virtualized lists, archived chats, other workspaces, attachments, alternate branches, access challenges, rate limits, temporary chats and hidden personalization can leave gaps. Memory recognition relies on English labels and common controls. Partial or newer views may replace a fuller view in the latest snapshot. Prior snapshots remain available. There is one current memory file per provider. Separate OS users are recommended for separate accounts. Do not rely on one successful scan as your only backup.

Browser captures are limited to 15 MiB per record. Ordinary captures queue locally during native host outages. History scans retain progress and report failures. Check for pending data before removing the extension. Use `loquat browser remove` to unregister the native host and disable the extension to stop recording. The queue and vault payloads are encrypted. Use an encrypted disk, protect exports, monitor disk space and keep a separate encrypted backup of the idle vault. Treat restored content as untrusted. Logs may contain secrets.

## Read chats and agent sessions

Run `loquat backup --local-only` to refresh the local checkpoint, then `loquat chats` or **Loquat Chats.command**. The list combines browser captures, recognized local agent sessions and inbox exports. The provider filter groups browser and local files under the same provider. Use `--provider browser` to restrict the list to web captures. Search covers titles and message text.

```sh
loquat chats --provider codex --search "project"
loquat chat ID | less
loquat chat ID --versions
loquat chats ID --id 12
loquat chats --provider claude --full | less
loquat chat latest | less
```

Use a chat ID from the list. The versions command lists the newest checkpoint with each distinct file version for browser and standalone session logs. To find a removed chat, use `loquat list` and `loquat chats --id NUMBER`. Imported multi-chat files can have different IDs after edits. For live Codex logs, `latest` means the most recently modified session and `current` requires CODEX_THREAD_ID in the shell. Live reads do not update the vault.

Full transcripts show recognized user and assistant text in order, including visible Codex progress messages. They exclude tool records, hidden reasoning and binary attachments. ChatGPT exports use the active branch. Partial captures and unsupported formats can leave gaps. Displayed titles and messages can remain in terminal scrollback.

## Browse provider folders

```sh
loquat files
loquat files .claude
loquat files .gemini --tree
loquat files .chatgpt --saved --tree
loquat files .codex/sessions --id 12 --tree
```

Local listings show names and file sizes, skip symbolic links and never print contents. The checkpoint view groups browser captures under virtual paths such as `.chatgpt/browser/` even when no corresponding home folder exists. Browser accounts do not require local dotfolders. Backups include only selected paths. Optional .chatgpt inputs include conversations*.json, JSON and JSONL files under chats/, memories.json, memory.md and Markdown under memories/. Gemini Markdown under memories/ is also supported. Avoid storing credentials there.

## Migration wizard

Run `loquat migrate` or open **Loquat Migration.command**. Pick a source, destination and content type, then choose all chats or specific IDs. Review notes individually, include all eligible notes or skip them. Chat selection only restricts chats. Choose chats only to omit provider-wide memories. The default location is Downloads. Confirm the counts and destination before writing.

```sh
loquat migrate --from claude --to chatgpt
loquat migrate --from codex --to gemini --include chats --chat ID
loquat migrate --from chatgpt --to claude --include memories
loquat migrate --from all --to open-source --output ~/Downloads/loquat.zip
```

Add `--id NUMBER` for an older snapshot. Repeat `--chat` for multiple IDs. Scripts can use `--yes` with explicit source, target and output to skip all prompts and memory review. This includes both content types by default. The ZIP is **unencrypted**. Chat text is unredacted and can contain private data or credentials. Keep it private and review before sharing. For encrypted memory-only transport use `loquat memory pack`.

Unzip locally and read README.txt. Use index.txt to find individual Markdown transcripts, then paste or attach selected context in the destination. Copy reviewed memories from memories.md separately. Use conversations.json or the role/content arrays in messages.jsonl for your own model. This does not upload data, overwrite a destination account, or recreate native chat history. The ZIP is a portable Loquat format. Use original provider exports where a service requires its own import format.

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

If Loquat reports **Legacy database**, follow the [vault upgrade guide](docs/legacy-vaults.md).

## Tests

[CI](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml) checks the CLI on Linux, Windows x64 and both Mac architectures and tests the extension in Chromium with synthetic provider pages. No provider account is required. Live site layouts may differ.

From the [source checkout](#run-from-source), run the Python suite first. The browser test also requires Node.js and npm.

```sh
source .venv/bin/activate
python -m unittest discover -v

npm install --no-save --ignore-scripts playwright-core@1.66.1
./node_modules/.bin/playwright-core install chromium
node browser_test.cjs
```

## Contributing

Issues and pull requests are welcome. Use synthetic examples. Remove conversation text, account identifiers, local paths, keys and vault files from bug reports.

## License

[MIT](LICENSE)
