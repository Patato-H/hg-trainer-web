"""把工号写进 players 表，让站能进去。

优先级：
  1. 如果 data/roster.csv 存在（仓库自带一份只有 100001 的测试名单），导入它
  2. 否则按数量生成演示工号 100001…1000NN

用法：
    python3 scripts/seed_demo.py                 # 有 csv 用 csv，没有就生成 10 个演示号
    python3 scripts/seed_demo.py 20              # 强制生成 20 个演示号
    HG_DATA_DIR=/var/lib/hgweb python3 scripts/seed_demo.py
    python3 scripts/seed_demo.py --csv 其他.csv  # 指定名单文件

csv 格式：第一行表头 `工号,姓名`，后面每行 `100001,张三`。
"""

import csv
import os
import pathlib
import sqlite3
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = os.environ.get("HG_DATA_DIR") or str(ROOT / "data")
DB = os.path.join(BASE, "hg.db")

args = [a for a in sys.argv[1:]]
csv_path = None
if "--csv" in args:
    i = args.index("--csv")
    csv_path = args[i + 1]
    del args[i:i + 2]
count = int(args[0]) if args else None

if csv_path is None:
    default_csv = pathlib.Path(BASE) / "roster.csv"
    if default_csv.exists():
        csv_path = str(default_csv)

os.makedirs(BASE, exist_ok=True)
conn = sqlite3.connect(DB)
conn.execute(
    """CREATE TABLE IF NOT EXISTS players(
         emp_no TEXT PRIMARY KEY, name TEXT,
         created_at TEXT NOT NULL, last_seen TEXT NOT NULL)"""
)

now = time.strftime("%Y-%m-%d %H:%M:%S")
rows = []
if csv_path:
    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        for rec in csv.DictReader(f):
            emp = (rec.get("工号") or "").strip()
            name = (rec.get("姓名") or "").strip()
            if emp.isdigit() and len(emp) == 6:
                rows.append((emp, name, now, now))
    source = f"名单文件 {csv_path}"
else:
    n = count or 10
    rows = [(f"1000{i:02d}", f"演示{i:02d}", now, now) for i in range(1, n + 1)]
    source = f"自动生成 {n} 个演示工号"

conn.executemany(
    "INSERT OR IGNORE INTO players(emp_no,name,created_at,last_seen) VALUES(?,?,?,?)", rows
)
conn.commit()
total = conn.execute("SELECT COUNT(*) FROM players").fetchone()[0]
sample = conn.execute("SELECT emp_no,name FROM players ORDER BY emp_no LIMIT 3").fetchall()
conn.close()

print(f"{source} → {DB}")
print(f"本次 {len(rows)} 条，名单共 {total} 人，示例 {sample}")
