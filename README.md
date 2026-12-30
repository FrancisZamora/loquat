# Loquat

[![CI](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FrancisZamora/loquat/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/FrancisZamora/loquat)](https://github.com/FrancisZamora/loquat/releases/latest)
[![License: MIT](https://img.shields.io/github/license/FrancisZamora/loquat)](LICENSE)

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

**Back up your AI chats to an encrypted vault on your computer, and pick up any of them in another agent.**

- **Out of usage? Keep going.** Move a chat between Codex, Claude, Gemini CLI and Antigravity with its messages and command history.
- **Find the right chat.** See when each one ended, which folder it was in and the last thing you said.
- **One vault for everything.** Claude Code, Codex, Gemini CLI, Antigravity, Pi and Copilot CLI, plus Claude, ChatGPT and Gemini in Chrome.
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
loquat backup --local-only   # save your coding agent sessions
loquat chats                 # browse them, newest first
loquat handoff               # continue one in another agent
```

To include Claude, ChatGPT and Gemini on the web, [set up the Chrome extension](docs/browser.md).

## Switch agents mid-task

When an agent hits its limit, run `loquat handoff` and pick the chat.

```text
$ loquat handoff
 1  3f9c2d71ab  Today 6:31 PM  codex  99 messages  ~/code/trip-planner
    Chat  Build a trip planner
    You   it only runs on my Mac. we need to support Windows
    Agent Both Mac runners passed. I'll check the Windows build next.
    Ended You've hit your usage limit.

 2  b81e05c4d6  Yesterday 5:56 PM  claude  12 messages  ~/code/website
    Chat  Fix the signup form
    You   can you add a test for that?
    Agent Added a test for empty email addresses.

Which chat? [1] >
```

Then choose where to continue. Loquat saves the conversation, copies a prompt to your clipboard and offers to open the new agent in the same folder. The agent recaps where things stopped and checks the next step with you.

| | Continue from | Continue in |
| --- | --- | --- |
| Claude Code, Codex | Terminal and desktop | Terminal and desktop |
| Antigravity | Terminal and desktop | Terminal, or desktop by pasting the prompt |
| Gemini CLI | Terminal | Terminal |

You can chain handoffs, such as Codex to Claude Desktop to Gemini CLI, and the earlier conversations come along. [How handoff works](docs/handoff.md).

> Desktop apps, Gemini CLI and Antigravity arrive in the release after v0.6.0. To use them now, [run from source](docs/development.md#run-from-source).

## Everyday commands

| Command | What it does |
| --- | --- |
| `loquat run` | Open the live dashboard and keep backing up |
| `loquat chats --search "database design"` | Search titles and messages |
| `loquat chat ID` | Read a transcript |
| `loquat handoff` | Pick a recent chat and continue it in another agent |
| `loquat handoff latest --to claude` | Continue your newest chat in Claude Code |
| `loquat memories` | Browse saved memories |
| `loquat migrate` | Package chats and memories as a ZIP |
| `loquat schedule install` | Back up every hour on macOS or Windows |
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
