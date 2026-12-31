"""Runs the unit tests of every world tool: tools/*/test_*.py, with unittest.

`npm run check:tools` calls this. The Bake piece owns this folder and adds the world checks here.
"""
import subprocess
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent.parent


def main() -> int:
    failed = []
    for folder in sorted({p.parent for p in TOOLS.glob("*/test_*.py")}):
        print(f"tools/{folder.name}", flush=True)
        # One process each, so two tools may use the same module names.
        if subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", str(folder), "-t", str(folder)]).returncode:
            failed.append(folder.name)
    if failed:
        print("Failed: " + ", ".join(failed))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
