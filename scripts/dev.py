#!/usr/bin/env python3
"""本地一条命令跑起来：静态前端 + /api 接口，同一个端口（默认 8000）。

准备：
    python3 -m venv .venv && . .venv/bin/activate
    pip install -r backend/requirements.txt
    python3 scripts/seed_demo.py          # 造几个演示工号，否则进不去
    python3 scripts/dev.py                # 打开 http://127.0.0.1:8000

生产环境不用这个脚本：前端是纯静态文件（Caddy/Nginx 直接出），
后端单独跑 uvicorn，用反向代理把 /api/* 转到后端。
"""

import os
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
os.environ.setdefault("HG_DATA_DIR", str(ROOT / "data"))
sys.path.insert(0, str(ROOT / "backend"))

from fastapi.staticfiles import StaticFiles  # noqa: E402
import uvicorn  # noqa: E402

import app as backend  # noqa: E402

backend.app.mount("/", StaticFiles(directory=str(ROOT / "frontend"), html=True), name="web")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"→ http://127.0.0.1:{port}/   数据目录 {os.environ['HG_DATA_DIR']}")
    uvicorn.run(backend.app, host="127.0.0.1", port=port, log_level="info")
