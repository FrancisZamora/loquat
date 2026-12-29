import io
import json
import os
import tempfile
import unittest
import zipfile
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import loquat as app


class MigrationTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        self.root = self.home / "vault"
        for change in (
            patch.object(app, "HOME", self.home),
            patch.dict(
                os.environ,
                {
                    "LOQUAT_KEY_DIR": str(self.home / "keys"),
                    "CODEX_THREAD_ID": "example",
                },
            ),
        ):
            change.start()
            self.addCleanup(change.stop)
        self.db = app.connect(self.root)
        self.addCleanup(self.db.close)
        self.path = self.home / ".codex/sessions/session-example.jsonl"
        self.path.parent.mkdir(parents=True)
        events = [
            dict(
                type="response_item",
                payload=dict(type="message", role=role, content=text),
            )
            for role, text in [
                ("developer", "hidden"),
                ("user", "<environment_context>hidden"),
                ("user", "first"),
                ("assistant", "second"),
                ("tool", "hidden"),
                ("user", "third"),
                ("assistant", "last needle"),
            ]
        ]
        events.append(
            dict(type="event_msg", payload=dict(type="user_message", message="first"))
        )
        self.path.write_text("\n".join(map(json.dumps, events)))
        folder = self.home / ".chatgpt"
        folder.mkdir()
        (folder / "auth.json").write_text("hidden")
        (folder / "memories.json").write_text('["Keep it short"]')
        (folder / "conversations.json").write_text(
            json.dumps(
                [
                    dict(title=x, messages=[dict(role="user", content=x)])
                    for x in ["red", "blue"]
                ]
            )
        )
        app.checkpoint(self.db, self.root, self.home)
        self.dest = self.home / "transfer.zip"

    def cli(self, *args, answers=()):
        result = io.StringIO()
        with (
            patch("sys.argv", ["loquat", "--vault", str(self.root), *map(str, args)]),
            patch("sys.stdin.isatty", return_value=True),
            patch("builtins.input", side_effect=answers),
            redirect_stdout(result),
        ):
            app.main()
        return result.getvalue()

    def test_full_and_live(self):
        key = next(app.saved_chats(self.db, provider="codex"))[0]
        for args in [
            ("chat", "current"),
            ("chat", "latest"),
            ("chats", key),
            ("chats", "--full", "--search", "needle"),
        ]:
            out = self.cli(*args)
            self.assertEqual(out.count("You\n"), 2)
            self.assertIn("last needle", out)
            self.assertNotIn("hidden", out)
        self.assertIn("4 turns", self.cli("chat", key, "--versions"))

    def test_files(self):
        self.assertIn("auth.json", self.cli("files", ".chatgpt"))
        self.assertNotIn("auth.json", self.cli("files", "--saved", "--tree"))
        self.assertIn("conversations.json", self.cli("files", ".chatgpt", "--saved"))
        (self.home / ".chatgpt/link").symlink_to(self.root, target_is_directory=True)
        for path in (".chatgpt/link", ".chatgpt/../vault", "/"):
            with self.assertRaises(ValueError):
                self.cli("files", path)

    def test_wizard(self):
        rows = list(app.saved_chats(self.db, provider="chatgpt"))
        self.assertEqual(len(rows), 2)
        self.cli(
            "migrate",
            answers=[
                "chatgpt",
                "claude",
                "both",
                "",
                rows[1][0],
                "review",
                "y",
                str(self.dest),
                "yes",
            ],
        )
        with zipfile.ZipFile(self.dest) as z:
            self.assertIsNone(z.testzip())
            self.assertEqual(json.loads(z.read("memories.json")), ["Keep it short"])
            self.assertEqual(
                json.loads(z.read("messages.jsonl"))["messages"],
                [dict(role="user", content="blue")],
            )
            self.assertEqual(json.loads(z.read("manifest.json"))["target"], "claude")
            self.assertEqual(
                len([x for x in z.namelist() if x.startswith("chats/")]), 1
            )
            self.assertFalse(any(b"hidden" in z.read(n) for n in z.namelist()))
        if os.name != "nt":
            self.assertEqual(self.dest.stat().st_mode & 0o777, 0o600)

    def test_no_overwrite_or_unrequested_chats(self):
        args = (
            "migrate",
            "--from",
            "codex",
            "--to",
            "open-source",
            "--include",
            "chats",
            "--yes",
            "-o",
            self.dest,
        )
        self.cli(*args)
        with self.assertRaises(FileExistsError):
            self.cli(*args)
        with zipfile.ZipFile(self.dest) as z:
            self.assertNotIn("memories.md", z.namelist())
            self.assertEqual(len(json.loads(z.read("messages.jsonl"))["messages"]), 4)
        with self.assertRaises(ValueError):
            self.cli(*args, "--chat", "deadbeef")

    def test_cancel(self):
        self.cli(
            "migrate", "-o", self.dest, answers=["codex", "gemini", "chats", "y", "n"]
        )
        self.assertFalse(self.dest.exists())
