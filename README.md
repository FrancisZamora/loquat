<div align="center">

<img src="https://raw.githubusercontent.com/FrancisZamora/loquat/main/assets/loquat.svg" width="150" alt="A golden loquat with a green leaf">

# Loquat

**Back up your AI chats. Pick up where you left off.**

[![CI](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/FrancisZamora/loquat)](https://github.com/FrancisZamora/loquat/releases/latest)
[![License: MIT](https://img.shields.io/github/license/FrancisZamora/loquat)](LICENSE)

</div>

Loquat saves your AI chats to an encrypted vault on your computer, so losing an account does not mean losing your history. When one agent runs out of usage, it hands the chat to another so you can keep going.

- **Lost your account? Keep your chats.** Your backups stay on your computer, and you can search and read them any time.
- **Out of usage? Keep going.** Move a chat between Codex, Claude and Antigravity with its messages and command history.
- **Find the right chat.** See when each one ended, which folder it was in and the last thing you said.
- **One vault for everything.** Claude Code, Codex, Antigravity, Pi and Copilot CLI, plus Claude and ChatGPT in Chrome.
- **Private by default.** AES-256-GCM encryption, no account and no hosted service.

## Install

**macOS** (Apple silicon and Intel)

```sh
brew install franciszamora/loquat/loquat
```

If Homebrew asks you to trust the formula, [review it](https://github.com/FrancisZamora/homebrew-loquat/blob/main/Formula/loquat.rb), run `brew trust --formula franciszamora/loquat/loquat` and try again.

**Windows** 10 and 11 (x64)

Download [loquat-windows-x64.zip](https://github.com/FrancisZamora/loquat/releases/latest/download/loquat-windows-x64.zip), extract the whole folder and run `.\loquat.exe` inside it. Python is not required. The executable is unsigned, so compare the ZIP with the checksum on the [release page](https://github.com/FrancisZamora/loquat/releases/latest).

**Linux**: [run from source](docs/development.md#run-from-source).

<a id="make-your-first-backup"></a>

## Quick start

```sh
loquat backup --local-only   # save your coding agent chats
loquat chats                 # browse them, newest first
loquat handoff               # continue one in another agent
```

## Back up your chats and memories

### 1. Set up the Chrome extension

Claude and ChatGPT on the web are saved through Chrome. Skip this step if you only use coding agents.

1. Connect Loquat to Chrome.

   ```sh
   loquat browser install
   ```

2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that the command printed. On a Mac, press Command-Shift-G to paste the path.
4. Sign in to Claude and ChatGPT in the same Chrome profile, then refresh any tabs that were already open.

The extension only runs on supported AI sites, and its popup can pause each one. [What it reads and what it can miss](docs/browser.md#coverage-and-privacy).

### 2. Run a backup

```sh
loquat backup                # coding agents, plus a scan of your web chats and memories
loquat backup --local-only   # coding agents only
loquat status                # follow the web scan
```

Keep Chrome open during a web scan. Loquat opens and closes background tabs while it reads your history. To back up every hour on macOS or Windows, run `loquat schedule install`.

### 3. Check the backup

```sh
loquat verify                # confirm every saved file can be read back
loquat list                  # see each backup and when it was made
```

Then compare the chat counts in `loquat status` with your accounts.

### 4. Look through your history

```sh
loquat chats                             # every saved chat, newest first
loquat chats --search "database design"  # search titles and messages
loquat chat ID                           # read one chat
loquat chat ID --versions                # find earlier copies of it
```

### 5. Look through your memories

`loquat backup` also saves the memories it finds in Claude, ChatGPT and your coding agents.

```sh
loquat memories                       # short previews, with where each came from
loquat memories ID                    # read one in full
loquat memories --provider claude     # only one app
loquat memories --search "writing"    # search the text
```

If `loquat status` says memory was not saved, run `loquat backup` again with Chrome open. To move memories to another AI, see [migration](docs/migration.md).

## Switch agents mid-task

When an agent hits its limit, run `loquat handoff` and pick the chat.

```text
$ loquat handoff
 1  3f9c2d71ab  Today 6:31 PM  Codex CLI  99 messages  ~/code/trip-planner
    Chat  Build a trip planner
    You   it only runs on my Mac. we need to support Windows
    Agent Both Mac runners passed. I'll check the Windows build next.
    Ended You've hit your usage limit.

 2  b81e05c4d6  Yesterday 5:56 PM  Claude Desktop  12 messages  ~/code/website
    Chat  Fix the signup form
    You   can you add a test for that?
    Agent Added a test for empty email addresses.

Which chat? [1] > 1

Continue in
  1  Claude Code CLI
  2  Claude Desktop
  3  Codex desktop app
  4  Antigravity CLI
  5  Antigravity desktop app
Which one? [1] >
```

The menu lists the agents installed on your computer, without the app the chat is already in. Loquat saves the conversation, copies a prompt to your clipboard and offers to open the new agent in the same folder. The agent recaps where things stopped and checks the next step with you.

You can chain handoffs, such as Codex to Claude Desktop and back to Codex, and the earlier conversations come along. [How handoff works](docs/handoff.md).

## Everyday commands

| Command | What it does |
| --- | --- |
| `loquat run` | Open the live dashboard and keep backing up |
| `loquat handoff` | Pick a recent chat and continue it in another agent |
| `loquat handoff latest --to claude` | Continue your newest chat in Claude Code |
| `loquat migrate` | Package chats and memories as a ZIP |
| `loquat recovery save FILE` | Save a recovery key |

Run `loquat --help` for the rest.

## Before you rely on it

- **Save a recovery key.** Without the vault key, a backup cannot be opened. [Recovery](docs/security.md).
- **Browser scans can miss chats.** Compare the results with your account. [Coverage limits](docs/browser.md#coverage-and-privacy).
- **Handoffs, exports and migration ZIPs are plaintext.** They can contain secrets, so delete them when you are done.

## Documentation

[Handoff](docs/handoff.md) · [Command guide](docs/guide.md) · [Browser capture](docs/browser.md) · [Migration](docs/migration.md) · [Security and recovery](docs/security.md) · [Older vaults](docs/legacy-vaults.md) · [Development](docs/development.md)

## Contributing

Issues and pull requests are welcome. See [development](docs/development.md) to run the tests. Use synthetic examples and keep conversation text, account identifiers, keys and vault files out of bug reports.

## License

[MIT](LICENSE)
