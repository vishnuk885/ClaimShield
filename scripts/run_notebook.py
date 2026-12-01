"""Execute notebooks/final_ml_project.ipynb cell-by-cell with live progress logging."""

from __future__ import annotations

import os
import time
from pathlib import Path

import nbformat
from nbclient import NotebookClient

ROOT = Path(__file__).resolve().parent.parent
NB_PATH = ROOT / "notebooks" / "final_ml_project.ipynb"


def main() -> None:
    with open(NB_PATH, "r", encoding="utf-8") as f:
        nb = nbformat.read(f, as_version=4)

    client = NotebookClient(
        nb,
        timeout=600,
        kernel_name="python3",
        resources={"metadata": {"path": str(ROOT / "notebooks")}},
    )

    total = len(nb.cells)
    with client.setup_kernel():
        for idx, cell in enumerate(nb.cells):
            if cell.cell_type != "code":
                continue
            first_line = cell.source.strip().splitlines()[0][:70] if cell.source.strip() else ""
            t0 = time.perf_counter()
            print(f"[Cell {idx + 1}/{total}] Running: {first_line}", flush=True)
            client.execute_cell(cell, idx)
            dt = time.perf_counter() - t0
            print(f"[Cell {idx + 1}/{total}] Done in {dt:.1f}s", flush=True)

    with open(NB_PATH, "w", encoding="utf-8") as f:
        nbformat.write(nb, f)
    print(f"Successfully executed and saved {NB_PATH}", flush=True)


if __name__ == "__main__":
    main()
