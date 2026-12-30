# Continue a chat in another agent

Use `loquat handoff` when one agent runs out of usage and you want to carry on in another. It reads the live logs of Claude Code, Codex, Gemini CLI, Antigravity, Pi and Copilot CLI, so no backup is needed first.

```sh
loquat handoff                              # pick from recent chats
loquat handoff latest --from codex          # the Codex chat with the newest message
loquat handoff --search "windows support"   # find a chat by something you said
loquat handoff 3f9c2d71ab --to claude       # a specific chat
```

## Where you can continue

> Desktop apps, Gemini CLI, Antigravity and the clipboard step are new since v0.6.0. Until the next release, [run from source](development.md#run-from-source) to use them.

| Continue in | `--to` | How it opens |
| --- | --- | --- |
| Claude Code in the terminal | `claude` | Starts with the prompt |
| Claude Desktop | `claude-desktop` | New Code session with the prompt filled in. Confirm the folder, then send |
| Codex in the terminal | `codex` | Starts with the prompt |
| Codex desktop app | `codex-desktop` | New chat with the prompt filled in. Send it |
| Gemini CLI | `gemini` | Starts with the prompt |
| Antigravity in the terminal | `antigravity` | Starts with the prompt |
| Antigravity desktop app | `antigravity-desktop` | On macOS the app opens and you paste the prompt. On Windows and Linux, open it yourself |

Chats from the terminal and desktop versions of Claude Code, Codex and Antigravity can all be continued in any of these. In Claude Desktop, this means sessions in the Code tab.

## What it does

1. Lists recent chats, newest first, with the time, folder and last messages. Sub-agent and automatic reviewer logs are left out where the agent marks them.
2. Asks where to continue. Only agents found on your computer are listed.
3. Writes the chat to a new folder in `~/.loquat/handoffs`.
4. Prints a prompt for the new agent and copies it to your clipboard. On Linux this needs `wl-copy`, `xclip` or `xsel`.
5. Shows the program and folder, then offers to open it. Use `--no-launch` to skip this. Chats restored from the vault open in your current folder, as do Antigravity app chats, because those logs do not record a folder.

The prompt asks the new agent to confirm the next step with you before it changes anything. Old chats can quote web pages and files, so review what it proposes.

## Hand off more than once

You can go from Codex to Claude Desktop to Gemini CLI and keep going. Each handoff also copies the earlier conversations in the chain, as `earlier-1.md`, `earlier-2.md` and so on, oldest first. Keep the previous handoff folder until you have made the next one.

## What is carried over

| File | Contents |
| --- | --- |
| `HANDOFF.md` | Project folder, last request, last reply, why the session ended, the last tool calls and every message with its time |
| `earlier-1.md` | The conversation this chat was itself continued from, if any |
| `activity.md` | Every recorded tool call with its output. Long outputs keep their beginning and end |

The new agent starts a new session. Hidden reasoning, image attachments and the old agent's loaded tools and permissions are not transferred. Tool activity is available for Claude Code, Codex, Gemini CLI and Antigravity. Other agents and older vault copies carry messages only. Antigravity shortens some of its own logs, so long outputs can be missing. `HANDOFF.md` links to the original log when it is still on disk.

## Privacy

Handoff files are **plaintext** and can contain anything that appeared in the chat or in command output, including credentials. They are readable only by your user account on macOS and Linux. Loquat uploads nothing, but the agent you open sends what it reads to its provider. Delete the folder in `~/.loquat/handoffs` when you are done.
