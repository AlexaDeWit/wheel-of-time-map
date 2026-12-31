"""Runs the unit tests of every world tool: tools/*/test_*.py, with unittest.

`npm run check:tools` calls this. The Bake piece owns this folder and adds the world checks here.
"""
import sys
import unittest
from pathlib import Path

TOOLS = Path(__file__).resolve().parent.parent


def main() -> int:
    ok = True
    for folder in sorted({p.parent for p in TOOLS.glob("*/test_*.py")}):
        sys.path.insert(0, str(folder))
        print(f"tools/{folder.name}", flush=True)
        suite = unittest.TestLoader().discover(str(folder), top_level_dir=str(folder))
        ok &= unittest.TextTestRunner().run(suite).wasSuccessful()
        sys.path.remove(str(folder))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
