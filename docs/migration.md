# Move chats and memories

## Migration wizard

Run `loquat migrate` or open **Loquat Migration.command**. Pick a source, destination and content type, then choose all chats or specific IDs. Review notes individually, include all eligible notes or skip them. Chat selection only restricts chats. Choose chats only to omit provider-wide memories. The default location is Downloads. Confirm the counts and destination before writing.

```sh
loquat migrate --from claude --to chatgpt
loquat migrate --from codex --to gemini --include chats --chat ID
loquat migrate --from antigravity --to claude --include chats
loquat migrate --from chatgpt --to antigravity
loquat migrate --from chatgpt --to claude --include memories
loquat migrate --from all --to open-source --output ~/Downloads/loquat.zip
```

Add `--id NUMBER` for an older snapshot. Repeat `--chat` for multiple IDs. Scripts can use `--yes` with explicit source, target and output to skip all prompts and memory review. This includes both content types by default. The ZIP is **unencrypted**. Chat text is unredacted and can contain private data or credentials. Keep it private and review before sharing. For encrypted memory-only transport use `loquat memory pack`.

Unzip locally and read README.txt. Use index.txt to find individual Markdown transcripts, then paste or attach selected context in the destination. Copy reviewed memories from memories.md separately. Use conversations.json or the role/content arrays in messages.jsonl for your own model. This does not upload data, overwrite a destination account, or recreate native chat history. The ZIP is a portable Loquat format. Use original provider exports where a service requires its own import format.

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

Choose chatgpt, claude, gemini, antigravity, codex, claude-code, gemini-cli, portable or loquat as the target. --limit controls characters per output file (default 3000). Oversized individual notes require editing or a larger limit. Provider limits and memory behavior vary. Check what the receiving service retained after using its import controls.
