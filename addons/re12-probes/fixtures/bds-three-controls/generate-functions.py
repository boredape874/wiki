from pathlib import Path
import sys

out = Path(sys.argv[1]) / "functions" / "btc"
out.mkdir(parents=True, exist_ok=False)
count = "scoreboard players add visits btc_branch 1"

def write(name, lines):
    (out / f"{name}.mcfunction").write_text("\n".join(lines) + "\n", encoding="utf-8")

write("flat", [count] + [
    f"execute if score input btc_branch matches {value} run scoreboard players set choice btc_branch {value}"
    for value in range(1000)
])

def tree(lo, hi):
    name = f"n_{lo}_{hi}"
    if lo == hi:
        write(name, [count, f"scoreboard players set choice btc_branch {lo}"])
        return
    mid = (lo + hi) // 2
    write(name, [count,
        f"execute if score input btc_branch matches {lo}..{mid} run function btc/n_{lo}_{mid}",
        f"execute if score input btc_branch matches {mid + 1}..{hi} run function btc/n_{mid + 1}_{hi}"])
    tree(lo, mid)
    tree(mid + 1, hi)

tree(0, 999)
