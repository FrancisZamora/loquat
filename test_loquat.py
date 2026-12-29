import json
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path
from unittest.mock import patch

import loquat as r


class RelayTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        self.root = self.home / "vault"
        import unittest.mock

        keys = unittest.mock.patch.dict(
            "os.environ", {"LOQUAT_KEY_DIR": str(self.home / "keys")}
        )
        keys.start()
        self.addCleanup(keys.stop)
        self.db = r.connect(self.root)
        self.addCleanup(self.db.close)
        self.note = self.root / "inbox/memory.md"
        self.note.write_text("Prefer short replies.")

    def save(self, only=False):
        sid = r.checkpoint(self.db, self.root, self.home, only)
        return r.snapshot(self.db, sid)

    def test_history(self):
        self.assertEqual(self.save(), self.save())
        self.note.write_text("Changed")
        self.assertEqual(self.save()[0], 2)
        self.note.unlink()
        _, m = r.snapshot(self.db, 1)
        r.restore(self.db, m, self.home / "out")
        self.assertEqual(
            (self.home / "out/inbox/memory.md").read_text(), "Prefer short replies."
        )
        with self.assertRaises(FileExistsError):
            r.restore(self.db, m, self.home / "out")

    def test_incremental(self):
        with patch.object(r, "BLOCK", 4):
            self.note.write_bytes(b"abcde")
            self.save()
            self.note.write_bytes(b"abcdef")
            self.save()
            self.assertEqual(
                self.db.execute("select count(*) from blocks").fetchone()[0], 3
            )

    def test_damage(self):
        _, m = self.save()
        self.db.execute("update blocks set data=?", (zlib.compress(b"wrong"),))
        with self.assertRaises(ValueError):
            r.restore(self.db, m, self.home / "out")

    def test_zip(self):
        path = self.note.with_name("claude.zip")
        with zipfile.ZipFile(path, "w") as z:
            z.writestr(
                "folder/conversations.json",
                json.dumps(
                    [
                        {
                            "name": "Weather",
                            "chat_messages": [
                                {"sender": "human", "text": "Rain?"},
                                {
                                    "sender": "assistant",
                                    "content": [{"type": "text", "text": "Yes"}],
                                },
                            ],
                        }
                    ]
                ),
            )
            z.writestr("../../escape", "hidden")
        _, m = self.save()
        out = self.home / "out"
        r.export(self.db, m, out, "gemini")
        self.assertIn("Rain?", (out / "chat-00001.md").read_text())
        self.assertFalse((self.home / "escape").exists())
        self.assertEqual(len((out / "records.jsonl").read_text().splitlines()), 2)
        r.restore(self.db, m, self.home / "raw")
        self.assertEqual(
            path.read_bytes(), (self.home / "raw/inbox/claude.zip").read_bytes()
        )

    def test_branch(self):
        nodes = {
            k: {
                "parent": p,
                "message": {"author": {"role": "assistant"}, "content": {"parts": [k]}},
            }
            for k, p in [("a", None), ("b", "a"), ("c", "a")]
        }
        data = json.dumps([{"mapping": nodes, "current_node": "c"}]).encode()
        chat = next(r.parse("conversations-001.json", data, []))[1]
        self.assertEqual([m["text"] for m in chat["messages"]], ["a", "c"])

    def test_local(self):
        for file, content in [
            (
                ".codex/sessions/date/a.jsonl",
                '{"type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"one"}]}}\n{',
            ),
            (
                ".claude/projects/test/session.jsonl",
                '{"type":"assistant","message":{"role":"assistant","content":[{"type":"text","text":"two"}]}}',
            ),
            (
                ".gemini/tmp/project/chats/a.json",
                '{"messages":[{"type":"gemini","content":"three"}]}',
            ),
            (".claude/projects/test/memory/MEMORY.md", "hello"),
            (".codex/auth.json", "secret"),
        ]:
            p = self.home / file
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(content)
        self.note.with_name("link.md").symlink_to(self.note)
        _, m = self.save(True)
        self.assertEqual(len(m), 1)
        _, m = self.save()
        self.assertEqual(len(m), 5)
        r.export(self.db, m, self.home / "out", "chatgpt")
        rows = (self.home / "out/records.jsonl").read_text().splitlines()
        self.assertEqual(len(rows), 5)
        self.assertIn("invalid line", (self.home / "out/README.txt").read_text())

    def test_windows_schedule(self):
        with (
            patch.object(r.sys, "platform", "win32"),
            patch.object(r.sys, "frozen", True, create=True),
            patch.object(r.sys, "executable", "C:/Loquat CLI/loquat.exe"),
            patch.dict(r.os.environ, {"SystemRoot": "C:/Windows"}),
            patch.object(r.subprocess, "run") as run,
        ):
            r.schedule(self.home / "my vault", "install", True)
            args = run.call_args.args[0]
            self.assertIn("HOURLY", args)
            self.assertIn("/IT", args)
            self.assertIn('"C:/Loquat CLI/loquat.exe" --vault "', args[-1])
            self.assertTrue(args[-1].endswith('my vault" scheduled --inbox-only'))
            r.schedule(self.home / "my vault", "remove")
            self.assertIn("/Delete", run.call_args.args[0])

    @unittest.skipIf(r.os.name == "nt", "launchd only")
    def test_schedule(self):
        with (
            patch.object(r, "HOME", self.home),
            patch.object(r.sys, "platform", "darwin"),
            patch.object(r.subprocess, "run") as run,
        ):
            r.schedule(self.root, "install", True)
            config = r.plistlib.loads(next(self.home.rglob("*.plist")).read_bytes())
            self.assertEqual(config["StartInterval"], 3600)
            self.assertEqual(config["ProgramArguments"][-1], "--inbox-only")
            run.assert_called_once()
            r.schedule(self.root, "remove")
