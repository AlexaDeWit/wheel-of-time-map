"""Runs the unit tests of every world tool: tools/*/test_*.py, with unittest.

Then bakes the real world at its coarsest levels and checks it with world.py. `npm run check:tools` calls this.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

TOOLS = Path(__file__).resolve().parent.parent


def main() -> int:
    failed = []
    for folder in sorted({p.parent for p in TOOLS.glob("*/test_*.py")}):
        print(f"tools/{folder.name}", flush=True)
        # One process each, so two tools may use the same module names.
        if subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", str(folder), "-t", str(folder)]).returncode:
            failed.append(folder.name)
    if (TOOLS.parent / "world/skeleton/geometry.json").exists():
        print("world", flush=True)
        with tempfile.TemporaryDirectory() as out:
            bake = [sys.executable, str(TOOLS / "bake/bake.py"), "--world", str(TOOLS.parent / "world"), "--out", out, "--max-zoom", "1"]
            if subprocess.run(bake).returncode or subprocess.run([sys.executable, str(TOOLS / "check/world.py"), out]).returncode:
                failed.append("world")
    if failed:
        print("Failed: " + ", ".join(failed))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
