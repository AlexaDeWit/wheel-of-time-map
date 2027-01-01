"""Runs the unit tests of every world tool: tools/*/test_*.py, with unittest.

Then bakes the real world at its coarsest levels and checks it with world.py. `npm run check:tools` calls this.
`--skip bake world` leaves out the tests in tools/bake and that last bake.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

TOOLS = Path(__file__).resolve().parent.parent


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--skip", nargs="+", default=[])
    skip, failed = parser.parse_args().skip, []
    for folder in sorted({p.parent for p in TOOLS.glob("*/test_*.py")}):
        if folder.name in skip:
            continue
        print(f"tools/{folder.name}", flush=True)
        # One process each, so two tools may use the same module names.
        if subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", str(folder), "-t", str(folder)]).returncode:
            failed.append(folder.name)
    if "world" not in skip and (TOOLS.parent / "world/skeleton/geometry.json").exists():
        print("world", flush=True)
        with tempfile.TemporaryDirectory() as out:
            bake = [sys.executable, str(TOOLS / "bake/bake.py"), "--world", str(TOOLS.parent / "world"), "--out", out, "--max-zoom", "1"]
            if subprocess.run(bake).returncode:  # it checks what it made
                failed.append("world")
    if failed:
        print("Failed: " + ", ".join(failed))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
