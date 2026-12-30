import io
import os
import unittest
from unittest.mock import patch

import loquat as app


class Terminal(io.StringIO):
    encoding = "utf-8"

    def isatty(self):
        return True


class BannerTest(unittest.TestCase):
    def test_welcome(self):
        with (
            patch("sys.stdout", Terminal()) as output,
            patch.dict(
                os.environ,
                {"TERM": "xterm-256color", "COLORTERM": "truecolor"},
                clear=True,
            ),
            patch("sys.argv", ["loquat"]),
            patch.object(app, "connect") as connect,
            patch.object(app.shutil, "get_terminal_size", return_value=(80, 24)),
        ):
            app.main()
            connect.assert_not_called()
            self.assertIn("38;2;245;166;35m", output.getvalue())
            self.assertIn("loquat run", output.getvalue())
            self.assertIn("loquat memories", output.getvalue())
            self.assertIn("Browse saved memories", output.getvalue())
            for phrase in ("Back up your AI chats.", "Pick up where you left off."):
                self.assertIn(phrase, output.getvalue())

    def test_mono_and_compact(self):
        with (
            patch("sys.stdout", Terminal()),
            patch.dict(os.environ, {"TERM": "xterm", "NO_COLOR": "1"}),
        ):
            for width, height, size in [
                (80, 24, 9),
                (64, 24, 9),
                (45, 12, 9),
                (45, 6, 4),
                (80, 6, 4),
                (32, 20, 1),
            ]:
                lines = app.banner(width, height)
                self.assertEqual(len(lines), size)
                self.assertLess(max(map(len, lines)), width)
                self.assertNotIn("\033", "".join(lines))

    def test_pipe(self):
        with patch("sys.stdout", io.StringIO()) as output:
            app.welcome()
            self.assertTrue(output.getvalue().isascii())
            self.assertNotIn("\033", output.getvalue())

    def test_terminal_profiles(self):
        cases = [
            (
                {
                    "TERM": "xterm-256color",
                    "TERM_PROGRAM": "Apple_Terminal",
                    "COLORTERM": "truecolor",
                },
                "256",
            ),
            ({"TERM": "xterm-256color"}, "256"),
            ({"TERM": "screen-256color", "COLORTERM": "truecolor"}, "256"),
            ({"TERM": "tmux-256color"}, "256"),
            ({"TERM": "xterm", "COLORTERM": "24bit"}, "truecolor"),
            ({"TERM": "xterm-256color", "TERM_PROGRAM": "iTerm.app"}, "truecolor"),
            ({"TERM": "linux"}, "ansi"),
            ({"TERM": "vt100"}, None),
            ({"TERM": "xterm", "LOQUAT_COLOR": "truecolor"}, "truecolor"),
            ({"TERM": "xterm", "LOQUAT_COLOR": "none"}, None),
            ({"TERM": "xterm", "LOQUAT_COLOR": "truecolor", "NO_COLOR": "1"}, None),
            ({"TERM": "dumb", "LOQUAT_COLOR": "256"}, None),
        ]
        for env, mode in cases:
            with (
                self.subTest(env=env),
                patch("sys.stdout", Terminal()),
                patch.dict(os.environ, env, clear=True),
            ):
                self.assertEqual(app.color_mode(), mode)
                art = "".join(app.banner(80, 24))
                label = app.gold("loquat")
                if not mode:
                    self.assertNotIn("\033", art + label)
                    continue
                code = {
                    "truecolor": "38;2;245;166;35",
                    "256": "38;5;214",
                    "ansi": "33",
                }[mode]
                self.assertIn(f"\033[{code}m", art)
                self.assertEqual(label, f"\033[{code}mloquat\033[0m")
                if mode != "truecolor":
                    self.assertNotIn("38;2;", art)
                    self.assertNotIn("48;2;", art)
                if mode == "256":
                    self.assertIn("48;5;", art)

    def test_forced_color_stays_out_of_pipes(self):
        with (
            patch("sys.stdout", io.StringIO()),
            patch.dict(
                os.environ, {"TERM": "xterm", "LOQUAT_COLOR": "truecolor"}, clear=True
            ),
        ):
            self.assertEqual(app.gold("loquat"), "loquat")
