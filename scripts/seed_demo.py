"""往 players 表插入演示工号，方便把站跑起来。

真实名单（姓名+工号）不进这个仓库，本地演示用这个脚本生成假数据即可。

用法：
    HG_DATA_DIR=/var/lib/hgweb python3 scripts/seed_demo.py
    HG_DATA_DIR=/var/lib/hgweb python3 scripts/seed_demo.py 20    # 生成 20 个
"""

import os
import sqlite3
import sys
import time

BASE = os.environ.get("HG_DATA_DIR", ".")
COUNT = int(sys.argv[1]) if len(sys.argv) > 1 else 10
DB = os.path.join(BASE, "hg.db")

os.makedirs(BASE, exist_ok=True)
conn = sqlite3.connect(DB)
conn.execute(
    """CREATE TABLE IF NOT EXISTS players(
         emp_no TEXT PRIMARY KEY, name TEXT,
         created_at TEXT NOT NULL, last_seen TEXT NOT NULL)"""
)

now = time.strftime("%Y-%m-%d %H:%M:%S")
rows = [(f"1000{i:02d}", f"演示{i:02d}", now, now) for i in range(1, COUNT + 1)]
conn.executemany(
    "INSERT OR IGNORE INTO players(emp_no,name,created_at,last_seen) VALUES(?,?,?,?)", rows
)
conn.commit()
total = conn.execute("SELECT COUNT(*) FROM players").fetchone()[0]
conn.close()

print(f"已写入 {DB}：本次 {len(rows)} 个演示工号（100001…1000{COUNT:02d}），名单共 {total} 人")
