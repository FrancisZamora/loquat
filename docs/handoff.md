# Continue a chat in another agent

Use `loquat handoff` when one agent runs out of usage and you want to carry on in another. It reads the live logs of Claude Code, Codex, Gemini CLI, Pi and Copilot CLI, so no backup is needed first.

```sh
loquat handoff                              # pick from recent chats
loquat handoff latest --from codex          # the Codex chat with the newest message
loquat handoff --search "windows support"   # find a chat by something you said
loquat handoff 3f9c2d71ab --to claude       # a specific chat
```

## What it does

1. Lists recent chats, newest first, with the time, folder and last messages. Sub-agent and automatic reviewer logs are left out.
2. Writes the chat to a new folder in `~/.loquat/handoffs`.
3. Prints a prompt you can paste into any agent on the same computer, including the desktop apps.
4. Shows the program and folder, then offers to open Claude Code or Codex there with that prompt. Use `--no-launch` to skip this. Chats restored from the vault open in your current folder.

The prompt asks the new agent to confirm the next step with you before it changes anything. Old chats can quote web pages and files, so review what it proposes.

The default target is Claude Code, or Codex when the chat came from Claude Code.

## What is carried over

| File | Contents |
| --- | --- |
| `HANDOFF.md` | Project folder, last request, last reply, why the session ended, the last tool calls and every message with its time |
| `activity.md` | Every recorded tool call with its output. Long outputs keep their beginning and end |

The new agent starts a new session. Hidden reasoning, image attachments and the old agent's loaded tools and permissions are not transferred. Tool activity is available for Claude Code and Codex. Other agents and older vault copies carry messages only. `HANDOFF.md` links to the original log when it is still on disk.

## Privacy

Handoff files are **plaintext** and can contain anything that appeared in the chat or in command output, including credentials. They are readable only by your user account on macOS and Linux. Loquat uploads nothing, but the agent you open sends what it reads to its provider. Delete the folder in `~/.loquat/handoffs` when you are done.
