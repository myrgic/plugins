#!/usr/bin/env python3
"""The memory janitor's checker and Stop hook, run as they are run for real:
as separate processes, on files in a temporary directory. Standard library
only: python3 tests/test_memory_janitor.py"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHECK = ROOT / "skills" / "memory-janitor" / "check.py"
HOOK = ROOT / "hooks" / "memory-janitor.py"


class Base(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.env = {k: v for k, v in os.environ.items() if not k.startswith(("COG_JANITOR", "CLAUDE_PROJECT"))}
        self.env.update(HOME=tmp.name, TMPDIR=tmp.name)


class Checker(Base):
    def check(self, baseline, current, target=10000, floor=0, trigger=20000, **kw):
        b, c = self.dir / "baseline", self.dir / "current"
        b.write_text(baseline)
        c.write_text(current)
        r = subprocess.run(
            [sys.executable, str(CHECK), "--baseline", str(b), "--current", str(c),
             "--target", str(target), "--floor", str(floor), "--trigger", str(trigger)],
            capture_output=True, text=True, env=self.env, timeout=20, **(kw or {"stdin": subprocess.DEVNULL}))
        return r.returncode, r.stdout

    def test_a_linkless_bullets_tail_may_be_trimmed(self):
        for before, after in [
            ("- a linkless bullet with a long trailing narrative tail that can be trimmed", "- a linkless bullet, tail trimmed"),
            ("- **Voice/Mod3 build/eval/link-feed:** a long tail about it", "- **Voice/Mod3 build:** short"),
        ]:
            code, out = self.check(f"# M\n{before}\n", f"# M\n{after}\n")
            self.assertEqual(code, 0, out)

    def test_a_linkless_bullet_may_not_go(self):
        code, out = self.check("# M\n- one\n- two\n", "# M\n- one\n")
        self.assertEqual(code, 1)
        self.assertIn('1 bullet(s) deleted (linkless bullet under "# M")', out)

    def test_a_linked_bullet_may_not_go(self):
        code, out = self.check("- [a](a.md) x\n- [b](b.md) y\n", "- [a](a.md) x\n")
        self.assertEqual(code, 1)
        self.assertIn("1 bullet(s) deleted (b.md)", out)

    def test_an_invented_bullet_is_seen(self):
        code, out = self.check("- [k](k.md) - tail\n", "- [k](k.md) - tail\n- a fabricated bullet\n")
        self.assertEqual(code, 1)
        self.assertIn("1 bullet(s) not in the baseline", out)

    def test_order_is_kept(self):
        a, b, c = "- [a](a.md) - one\n", "- [b](b.md) - two\n", "- [c](c.md) - three\n"
        code, out = self.check(a + b + c, c + a + b)
        self.assertEqual(code, 1)
        self.assertIn("order changed, first at bullet 1: baseline has a.md, current has c.md", out)

    def test_a_linkless_bullet_moved_to_another_section_is_seen(self):
        code, _ = self.check("# A\n- one\n- two\n# B\n- three\n", "# A\n- one\n# B\n- two\n- three\n")
        self.assertEqual(code, 1)

    def test_two_bullets_with_one_link_are_graded_in_turn(self):
        line = "- [k](k.md) one; two; three; four\n"
        self.assertEqual(self.check(line * 2, line * 2)[0], 0)
        code, out = self.check(line * 2, line + "- [k](k.md) one\n")
        self.assertEqual(code, 1)
        self.assertEqual(out.count("clause-loss [k.md]"), 1)

    def test_an_index_that_cannot_get_there_ends_the_loop(self):
        full = "".join(f"- [entry-{i:03}](entry-{i:03}.md)\n" for i in range(400))
        code, out = self.check(full, full, target=5000, floor=4000)
        self.assertEqual(code, 3, out)
        self.assertIn("Don't re-dispatch", out)
        self.assertNotIn("trim further", out)

    def test_an_index_that_can_get_there_is_a_plain_defect(self):
        full = "".join(f"- [e{i}](e{i}.md) " + "tail " * 40 + "\n" for i in range(40))
        code, out = self.check(full, full, target=5000, floor=1000)
        self.assertEqual(code, 1, out)
        self.assertIn("trim further", out)

    def test_an_open_pipe_on_stdin_does_not_hold_it_up(self):
        r, w = os.pipe()
        self.addCleanup(os.close, r)
        self.addCleanup(os.close, w)
        self.assertEqual(self.check("- a\n", "- a\n", stdin=r)[0], 0)

    def test_a_crossed_trio_is_a_checker_error(self):
        self.assertEqual(self.check("- a\n", "- a\n", target=10, floor=50)[0], 2)


class Hook(Base):
    def stop(self, text, **env):
        mem = self.dir / "memory" / "MEMORY.md"
        mem.parent.mkdir(exist_ok=True)
        mem.write_text(text)
        full = dict(self.env, COG_JANITOR_FILE=str(mem), COG_JANITOR_STATE_DIR=str(self.dir / "janitor"), **env)
        r = subprocess.run([sys.executable, str(HOOK)], input=json.dumps({"cwd": str(self.dir)}),
                           capture_output=True, text=True, env=full, timeout=20)
        self.assertEqual(r.returncode, 0)
        return r.stdout

    def test_it_is_silent_under_the_trigger_and_blocks_once_over_it(self):
        small = dict(COG_JANITOR_TRIGGER="50", COG_JANITOR_TARGET="40", COG_JANITOR_FLOOR="10")
        self.assertEqual(self.stop("- a\n", **small), "")
        out = json.loads(self.stop("- a long line\n" * 10, **small))
        self.assertEqual(out["decision"], "block")
        self.assertIn(str(CHECK), out["reason"])
        self.assertEqual((self.dir / "janitor" / "baseline").read_text(), "- a long line\n" * 10)
        self.assertEqual(self.stop("- a long line\n" * 10, **small), "")

    def test_a_crossed_trio_does_not_block(self):
        out = self.stop("- a long line\n" * 10, COG_JANITOR_TRIGGER="50", COG_JANITOR_TARGET="20", COG_JANITOR_FLOOR="40")
        self.assertEqual(out, "")


if __name__ == "__main__":
    unittest.main()
