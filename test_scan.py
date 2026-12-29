import json
import tempfile
from pathlib import Path
import unittest
import loquat as l


class ScanTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        self.root = self.home / ".loquat"
        import unittest.mock

        keys = unittest.mock.patch.dict(
            "os.environ", {"LOQUAT_KEY_DIR": str(self.home / "keys")}
        )
        keys.start()
        self.addCleanup(keys.stop)
        self.db = l.connect(self.root)
        self.addCleanup(self.db.close)

    def test_scan(self):
        self.assertEqual(
            l.scan_message(self.db, {"scan": "poll"}), {"ok": True, "job": None}
        )
        job = l.request_scan(self.db)
        self.assertEqual(l.scan_message(self.db, {"scan": "poll"})["job"], job)
        report = dict(
            claude=dict(found=2, saved=1, failed=1, limited=0, paused=0, memory=1)
        )
        self.assertTrue(
            l.scan_message(
                self.db, dict(scan="progress", job=job, report=report, done=True)
            )["ok"]
        )
        self.assertIsNone(l.scan_message(self.db, {"scan": "poll"})["job"])
        self.assertEqual(l.request_scan(self.db, daily=True), job)
        self.assertGreater(l.request_scan(self.db), job)
        self.assertFalse(
            l.scan_message(
                self.db, dict(scan="progress", job=job, report=report, done=True)
            )["ok"]
        )

    def test_agents(self):
        for file, row in [
            (
                ".pi/agent/sessions/project/chat.jsonl",
                dict(
                    type="message",
                    message=dict(
                        role="assistant", content=[dict(type="text", text="Hello")]
                    ),
                ),
            ),
            (
                ".copilot/session-state/abc/events.jsonl",
                dict(type="user.message", data=dict(content="Question")),
            ),
            (".gemini/tmp/project/chats/a.jsonl", dict(type="gemini", content="reply")),
        ]:
            path = self.home / file
            path.parent.mkdir(parents=True)
            path.write_text(json.dumps(row) + "\n")
        sid = l.checkpoint(self.db, self.root, self.home)
        files = l.snapshot(self.db, sid)[1]
        self.assertEqual(len(files), 3)
        l.export(self.db, files, self.home / "out", "portable")
        self.assertEqual(len(list((self.home / "out").glob("chat-*.md"))), 3)
