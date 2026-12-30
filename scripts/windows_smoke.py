"""Exercise the packaged Windows host on an isolated GitHub runner."""

import json
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import winreg

if os.environ.get("GITHUB_ACTIONS") != "true":
    raise SystemExit("Run only on an ephemeral CI runner.")

exe = Path("dist/loquat/loquat.exe").resolve()
assert (exe.parent / "extension/manifest.json").exists()
with tempfile.TemporaryDirectory(prefix="Loquat test ") as temp:
    home = Path(temp).resolve()
    env = dict(os.environ, USERPROFILE=str(home), LOCALAPPDATA=str(home / "Local"))

    def cli(*args, data=b""):
        return subprocess.check_output([str(exe), *args], env=env, input=data, cwd=temp)

    inbox = home / ".loquat/inbox"
    inbox.mkdir(parents=True)
    (inbox / "memory.md").write_text("Use metric units.", encoding="utf8")
    assert b"loquat 0.7.0" in cli("--version")
    cli("backup", "--local-only")
    cli("verify")
    cli("restore", "restored")
    assert (home / "restored/inbox/memory.md").read_bytes() == (
        inbox / "memory.md"
    ).read_bytes()
    assert b"Use metric" in cli("memories", "--full")
    cli("migrate", "--from", "inbox", "--to", "claude", "--yes", "-o", "test.zip")
    assert (home / "test.zip").is_file()
    session = home / ".codex/sessions/example.jsonl"
    session.parent.mkdir(parents=True)
    session.write_text(
        json.dumps(
            dict(
                type="response_item",
                timestamp="2026-01-02T03:04:05Z",
                payload=dict(type="message", role="user", content="Plan a trip"),
            )
        )
    )
    cli("handoff", "latest", "--to", "claude", "--no-launch")
    (handoff,) = (home / ".loquat/handoffs").glob("*/HANDOFF.md")
    assert "Plan a trip" in handoff.read_text(encoding="utf8")
    cli("browser", "install")
    try:
        with winreg.OpenKey(
            winreg.HKEY_CURRENT_USER,
            r"Software\Google\Chrome\NativeMessagingHosts\org.loquat.backup",
        ) as entry:
            manifest = Path(winreg.QueryValueEx(entry, "")[0])
        host = json.loads(manifest.read_text())
        assert Path(host["path"]) == exe
        ping = b'{"ping":true}'
        result = cli(
            host["allowed_origins"][0],
            "--parent-window=0",
            data=struct.pack("<I", len(ping)) + ping,
        )
        assert struct.unpack("<I", result[:4])[0] == len(result) - 4
        assert json.loads(result[4:]) == {"ok": True, "encrypted": True}
    finally:
        cli("browser", "remove")
