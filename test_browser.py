import io
import json
import os
import struct
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
import loquat as r


class BrowserTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        self.root = self.home / "vault with spaces"
        import unittest.mock

        keys = unittest.mock.patch.dict(
            "os.environ", {"LOQUAT_KEY_DIR": str(self.home / "keys")}
        )
        keys.start()
        self.addCleanup(keys.stop)
        self.db = r.connect(self.root)
        self.addCleanup(self.db.close)
        self.note = dict(
            provider="claude", kind="memory", id="saved", text="Use metric"
        )

    @unittest.skipIf(os.name == "nt", "Windows tests the packaged host separately")
    def test_installed_bridge(self):
        def setup(action):
            subprocess.run(
                [
                    sys.executable,
                    str(Path(r.__file__)),
                    "--vault",
                    str(self.root),
                    "browser",
                    action,
                ],
                check=True,
                env={**os.environ, "HOME": str(self.home)},
                capture_output=True,
            )

        setup("install")
        path = next(self.home.rglob("org.loquat.backup.json"))
        config = json.loads(path.read_text())
        self.assertEqual(config["allowed_origins"], [r.ORIGIN])

        def send(item, origin=r.ORIGIN):
            data = json.dumps(item).encode()
            result = subprocess.run(
                [config["path"], origin],
                input=struct.pack("=I", len(data)) + data,
                capture_output=True,
            )
            if origin != r.ORIGIN:
                self.assertNotEqual(result.returncode, 0)
                return
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(
                struct.unpack("=I", result.stdout[:4])[0], len(result.stdout) - 4
            )
            return json.loads(result.stdout[4:])

        send(self.note, "chrome-extension://other/")
        self.assertEqual(send({"ping": True}), {"ok": True, "encrypted": True})
        self.assertFalse(send(dict(self.note, id="../outside"))["ok"])
        self.assertEqual(send({"encryptedCapture": self.note}), {"ok": True, "sid": 1})
        setup("remove")
        self.assertFalse(path.exists())
        self.assertEqual(r.snapshot(self.db, None)[0], 1)

    def test_interleaved_checkpoints(self):
        self.assertEqual(r.browser_record(self.db, self.note), 1)
        self.assertEqual(r.browser_record(self.db, self.note), 1)
        (self.root / "inbox/file.md").write_text("Shared")
        self.assertEqual(r.checkpoint(self.db, self.root, self.home, True), 2)
        self.assertEqual(r.browser_record(self.db, dict(self.note, text="New")), 3)
        first = r.snapshot(self.db, 1)[1]
        latest = r.snapshot(self.db, None)[1]
        self.assertEqual(len(latest), 2)
        key = "browser/claude/memory-saved.md"
        self.assertEqual(b"".join(r.chunks(self.db, first[key])), b"Use metric")
        self.assertEqual(b"".join(r.chunks(self.db, latest[key])), b"New")
        output = io.StringIO()
        with redirect_stdout(output):
            r.browser_history(self.db, "claude")
        self.assertEqual(
            [x.split()[0] for x in output.getvalue().splitlines()], ["#1", "#3"]
        )

    def test_validation(self):
        for field, value in [
            ("provider", "unknown"),
            ("text", ""),
            ("id", "/path"),
            ("kind", "file"),
        ]:
            with self.assertRaises(ValueError):
                r.browser_record(self.db, {**self.note, field: value})

    def test_reader(self):
        from argparse import Namespace

        data = dict(
            kind="chat",
            provider="gemini",
            id="demo",
            title="Demo\033[1m",
            messages=[dict(role="user", text="First")],
        )
        r.browser_record(self.db, data)
        data["messages"][0]["text"] = "Second"
        r.browser_record(self.db, data)
        key = next(r.saved_chats(self.db, 1, "gemini", "demo"))[0]
        output = io.StringIO()
        with redirect_stdout(output):
            r.show_chats(
                self.db, Namespace(command="chats", provider=None, search=None, id=None)
            )
        self.assertIn("Second", output.getvalue())
        self.assertIn("saved Today", output.getvalue())
        self.assertNotIn("\033", output.getvalue())
        output = io.StringIO()
        with redirect_stdout(output):
            r.show_chats(self.db, Namespace(command="chat", key=key, id=1))
        self.assertIn("First", output.getvalue())
        self.assertNotIn("Second", output.getvalue())
        self.assertNotIn("\033", output.getvalue())
        self.assertEqual(list(r.saved_chats(self.db, None, "claude")), [])
