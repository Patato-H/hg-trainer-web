"""hg 站台门演练 · 后端
- 工号进入、记录每次成绩、排行榜
- SQLite（WAL），无第三方依赖
"""
import hmac
import secrets
import hashlib
import json
import math
import os
import sqlite3
import time
from threading import Lock
from pathlib import Path

from fastapi import FastAPI, Form, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from pydantic import BaseModel

BASE = Path(os.environ.get("HG_DATA_DIR") or (Path(__file__).resolve().parent.parent / "data"))
BASE.mkdir(parents=True, exist_ok=True)
DB = BASE / "hg.db"
SECRET = (BASE / "secret").read_bytes().strip() if (BASE / "secret").exists() else os.urandom(32)
if not (BASE / "secret").exists():
    (BASE / "secret").write_bytes(SECRET)
    os.chmod(BASE / "secret", 0o600)

LEVEL_TOTALS = dict(zip('12345678', (17, 17, 25, 25, 21, 14, 17, 19)))


def level_key(value: str) -> str:
    level = value.removeprefix('L')
    if level not in LEVEL_TOTALS:
        raise HTTPException(400, '关卡无效')
    return level

app = FastAPI(title="hg-api")

# ---- 简易限流（单进程内存，够用）----
_BUCKETS: dict[str, tuple[int, float]] = {}
_RATE_LOCK = Lock()
_next_cleanup = 0.0


def rate_limit(key: str, limit: int, window: int = 60):
    global _next_cleanup
    with _RATE_LOCK:
        now = time.monotonic()
        if now >= _next_cleanup:
            for expired in [k for k, (_, end) in _BUCKETS.items() if end <= now]:
                del _BUCKETS[expired]
            _next_cleanup = now + 60
        count, end = _BUCKETS.get(key, (0, now + window))
        if now >= end:
            count, end = 0, now + window
        if count >= limit:
            delay = max(1, math.ceil(end - now))
            raise HTTPException(429, f"操作太频繁，请在 {delay} 秒后重试",
                                headers={"Retry-After": str(delay)})
        _BUCKETS[key] = (count + 1, end)


def client_ip(request) -> str:
    xff = request.headers.get("x-forwarded-for", "")
    return xff.split(",")[0].strip() if xff else (request.client.host if request.client else "?")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


from contextlib import contextmanager


@contextmanager
def db():
    """每次用完必须关闭：之前直接返回连接，导致 fd 泄漏 + WAL 不回收 + 读到旧快照。"""
    c = sqlite3.connect(DB, timeout=10)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA journal_mode=WAL")
    try:
        yield c
        c.commit()
    except Exception:
        c.rollback()
        raise
    finally:
        c.close()


def init():
    with db() as c:
        c.executescript(
            """
            CREATE TABLE IF NOT EXISTS players(
              emp_no TEXT PRIMARY KEY,
              name TEXT,
              created_at TEXT NOT NULL,
              last_seen TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS attempts(
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              emp_no TEXT NOT NULL,
              level TEXT NOT NULL DEFAULT '1',
              score REAL NOT NULL DEFAULT 0,
              total REAL NOT NULL DEFAULT 17,
              errors INTEGER NOT NULL DEFAULT 0,
              duration_s INTEGER NOT NULL DEFAULT 0,
              passed INTEGER NOT NULL DEFAULT 0,
              steps TEXT,
              created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_attempts_emp ON attempts(emp_no, created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_attempts_score ON attempts(score DESC, duration_s ASC);
            CREATE TABLE IF NOT EXISTS events(
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              emp_no TEXT,
              kind TEXT NOT NULL,
              detail TEXT,
              created_at TEXT NOT NULL
            );
            """
        )


init()


def _migrate():
    with db() as c:
        c.execute("BEGIN IMMEDIATE")
        cols = [r["name"] for r in c.execute("PRAGMA table_info(attempts)")]
        if "last_step" not in cols:
            c.execute("ALTER TABLE attempts ADD COLUMN last_step TEXT")
        if "last_score" not in cols:
            c.execute("ALTER TABLE attempts ADD COLUMN last_score REAL DEFAULT 0")
        if "submission_id" not in cols:
            c.execute("ALTER TABLE attempts ADD COLUMN submission_id TEXT")


_migrate()


def sign(emp_no: str, exp: int) -> str:
    mac = hmac.new(SECRET, f"{emp_no}:{exp}".encode(), hashlib.sha256).hexdigest()[:32]
    return f"{exp}.{mac}"


def verify(emp_no: str, token: str) -> bool:
    try:
        exp_s, mac = token.split(".", 1)
        exp = int(exp_s)
    except Exception:
        return False
    if exp < time.time():
        return False
    good = hmac.new(SECRET, f"{emp_no}:{exp}".encode(), hashlib.sha256).hexdigest()[:32]
    return hmac.compare_digest(mac, good)


class EnterBody(BaseModel):
    emp_no: str
    name: str | None = None


@app.post("/api/enter")
def enter(body: EnterBody, request: Request):
    # 同一出口可容纳集中练习，错误工号和重复登录分别保留每分钟 20 次的上限。
    ip = client_ip(request)
    rate_limit("enter:" + ip, 240)
    emp = (body.emp_no or "").strip()
    if not emp.isdigit() or len(emp) != 6:
        rate_limit("invalid:" + ip, 20)
        raise HTTPException(400, "工号应为 6 位数字")
    now = time.strftime("%Y-%m-%d %H:%M:%S")
    with db() as c:
        row = c.execute("SELECT emp_no, name FROM players WHERE emp_no=?", (emp,)).fetchone()
        if not row:
            rate_limit("invalid:" + ip, 20)
            raise HTTPException(403, "工号不在名单内，请联系管理员")
        rate_limit(f"employee:{ip}:{emp}", 20)
        c.execute("UPDATE players SET last_seen=? WHERE emp_no=?", (now, emp))
        c.execute("INSERT INTO events(emp_no,kind,detail,created_at) VALUES(?,?,?,?)",
                  (emp, "enter", None, now))
        prev = c.execute(
            "SELECT score,total,duration_s,passed,created_at FROM attempts WHERE emp_no=? ORDER BY id DESC LIMIT 1",
            (emp,)).fetchone()
    return {
        "ok": True,
        "emp_no": emp,
        "name": row["name"],
        "token": sign(emp, int(time.time()) + 86400 * 7),
        "last": dict(prev) if prev else None,
    }


class StartBody(BaseModel):
    emp_no: str
    token: str
    level_id: str = "L1"
    total: float | None = None


@app.post("/api/attempt/start")
def attempt_start(body: StartBody):
    if not verify(body.emp_no, body.token):
        raise HTTPException(401, "登录已过期，请重新输入工号")
    now = time.strftime("%Y-%m-%d %H:%M:%S")
    with db() as c:
        level = level_key(body.level_id)
        total = LEVEL_TOTALS[level] if body.total is None else body.total
        if not 0 < total <= LEVEL_TOTALS[level]:
            raise HTTPException(400, "本局满分无效")
        cur = c.execute("INSERT INTO attempts(emp_no,created_at,level,total) VALUES(?,?,?,?)",
                        (body.emp_no, now, level, total))
        aid = cur.lastrowid
        c.execute("INSERT INTO events(emp_no,kind,detail,created_at) VALUES(?,?,?,?)",
                  (body.emp_no, "start", str(aid), now))
    return {"ok": True, "attempt_id": aid}


class FinishBody(BaseModel):
    emp_no: str
    token: str
    attempt_id: int
    score: float
    errors: int = 0
    duration_s: int = 0
    passed: bool = True
    steps: list | None = None
    total: float | None = None
    submission_id: str | None = None


SCENARIO_RANKING = """
    WITH ranked AS (
        SELECT emp_no, score, duration_s, COUNT(*) OVER (PARTITION BY emp_no) AS tries,
               ROW_NUMBER() OVER (PARTITION BY emp_no ORDER BY score DESC, duration_s ASC, id ASC) AS pos
        FROM attempts WHERE level=? AND total=? AND steps IS NOT NULL AND passed=1
    ),
    board AS (
        SELECT p.emp_no, p.name, r.score AS best, r.duration_s AS best_time, r.tries,
               ROW_NUMBER() OVER (ORDER BY r.score DESC, r.duration_s ASC, p.emp_no) AS rank
        FROM ranked r JOIN players p USING(emp_no) WHERE r.pos=1
    )
"""


def finish_receipt(c, aid, emp_no, level, total):
    recorded = c.execute("SELECT score, passed FROM attempts WHERE id=?", (aid,)).fetchone()
    standing = c.execute(SCENARIO_RANKING + "SELECT best, rank FROM board WHERE emp_no=?",
                         (level, total, emp_no)).fetchone()
    return {"ok": True, "score": recorded["score"], "passed": bool(recorded["passed"]),
            "best": standing["best"] if standing else None,
            "rank": standing["rank"] if standing else None}


@app.post("/api/attempt/finish")
def attempt_finish(body: FinishBody):
    if not verify(body.emp_no, body.token):
        raise HTTPException(401, "登录已过期")
    now = time.strftime("%Y-%m-%d %H:%M:%S")
    steps = body.steps or []
    if body.submission_id is not None and not 1 <= len(body.submission_id) <= 80:
        raise HTTPException(400, "提交标识无效")
    with db() as c:
        c.execute("BEGIN IMMEDIATE")
        row = c.execute("SELECT emp_no, steps, last_step, level, total, submission_id FROM attempts WHERE id=?",
                        (body.attempt_id,)).fetchone()
        if not row or row["emp_no"] != body.emp_no:
            raise HTTPException(404, "这次记录不存在")
        if row["steps"] is not None:
            if body.submission_id and body.submission_id == row["submission_id"]:
                return finish_receipt(c, body.attempt_id, body.emp_no, row["level"], row["total"])
            raise HTTPException(409, "这一局已经结算过了")
        total = row["total"] if body.total is None else body.total
        if not 0 < total <= row["total"]:
            raise HTTPException(400, "本局满分无效")
        score = max(0.0, min(body.score, total))
        if not row["last_step"]:
            score = 0.0
        c.execute(
            """UPDATE attempts SET score=?, total=?, errors=?, duration_s=?, passed=?, steps=?,
                      last_step='END', last_score=?, submission_id=? WHERE id=?""",
            (round(score, 1), total, body.errors, body.duration_s,
             1 if body.passed else 0, json.dumps(steps, ensure_ascii=False),
             round(score, 1), body.submission_id, body.attempt_id),
        )
        if body.submission_id:
            return finish_receipt(c, body.attempt_id, body.emp_no, row["level"], total)
        best = c.execute("SELECT MAX(score) m FROM attempts WHERE emp_no=? AND level=? AND total=? AND steps IS NOT NULL",
                         (body.emp_no, row["level"], total)).fetchone()["m"] or 0
        rank = c.execute("SELECT COUNT(DISTINCT emp_no)+1 n FROM attempts WHERE level=? AND total=? AND steps IS NOT NULL AND score>?",
                         (row["level"], total, best)).fetchone()["n"]
    return {"ok": True, "best": best, "rank": rank}


class ProgressBody(BaseModel):
    emp_no: str
    token: str
    attempt_id: int
    step: str
    score: float = 0


@app.post("/api/attempt/progress")
def attempt_progress(body: ProgressBody):
    if not verify(body.emp_no, body.token):
        raise HTTPException(401, "登录已过期")
    with db() as c:
        c.execute("UPDATE attempts SET last_step=?, last_score=? WHERE id=? AND emp_no=? AND steps IS NULL",
                  (body.step, round(body.score, 1), body.attempt_id, body.emp_no))
    return {"ok": True}


@app.get("/api/leaderboard")
def leaderboard(limit: int = 20, level: str | None = None, total: float | None = None):
    with db() as c:
        if level is not None:
            key = level_key(level)
            eligible = total if total is not None else LEVEL_TOTALS[key]
            rows = c.execute(SCENARIO_RANKING + """
                SELECT emp_no, name, best, best_time, tries FROM board ORDER BY rank LIMIT ?
            """, (key, eligible, max(1, min(limit, 100)))).fetchall()
            return {"ok": True, "items": [dict(r) for r in rows]}
        rows = c.execute(
            """
            SELECT p.emp_no, p.name, MAX(a.score) AS best,
                   MIN(CASE WHEN a.score = (SELECT MAX(score) FROM attempts x WHERE x.emp_no=a.emp_no)
                        THEN a.duration_s END) AS best_time,
                   COUNT(a.id) AS tries
            FROM attempts a JOIN players p ON p.emp_no = a.emp_no
            GROUP BY a.emp_no
            ORDER BY best DESC, best_time ASC
            LIMIT ?
            """, (limit,)).fetchall()
    return {"ok": True, "items": [dict(r) for r in rows]}


@app.get("/api/me")
def me(emp_no: str):
    with db() as c:
        rows = c.execute(
            "SELECT id,score,total,errors,duration_s,passed,created_at FROM attempts WHERE emp_no=? ORDER BY id DESC LIMIT 20",
            (emp_no,)).fetchall()
        best = c.execute("SELECT MAX(score) m, COUNT(*) n FROM attempts WHERE emp_no=?", (emp_no,)).fetchone()
    return {"ok": True, "best": best["m"] or 0, "tries": best["n"], "items": [dict(r) for r in rows]}


@app.get("/api/health")
def health():
    return {"ok": True}
