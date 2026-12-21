"""玩家侧接口的回归测试（不含成绩后台）。

跑法：在仓库根目录执行
    python3 -m unittest discover -s tests -v
"""

import asyncio
import importlib.util
import os
import sqlite3
import tempfile
import time
import unittest
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parent.parent
APP_PATH = ROOT / "backend" / "app.py"


class ASGIClient:
    """在进程内直接走 ASGI，不占端口。"""

    def __init__(self, app):
        self.app = app

    def request(self, method, path, **options):
        async def go():
            async with httpx.AsyncClient(
                transport=httpx.ASGITransport(app=self.app),
                base_url="https://testserver",
            ) as client:
                return await client.request(method, path, **options)

        return asyncio.run(go())

    def get(self, path, **o):
        return self.request("GET", path, **o)

    def post(self, path, **o):
        return self.request("POST", path, **o)


class ApiTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        os.environ["HG_DATA_DIR"] = self.tmp.name

        spec = importlib.util.spec_from_file_location("hg_app_under_test", APP_PATH)
        self.server = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.server)
        self.client = ASGIClient(self.server.app)

        # 预置两名演示工号
        conn = sqlite3.connect(os.path.join(self.tmp.name, "hg.db"))
        now = time.strftime("%Y-%m-%d %H:%M:%S")
        conn.executemany(
            "INSERT INTO players(emp_no,name,created_at,last_seen) VALUES(?,?,?,?)",
            [("100001", "演示甲", now, now), ("100002", "演示乙", now, now)],
        )
        conn.commit()
        conn.close()

    def tearDown(self):
        self.tmp.cleanup()

    def enter(self, emp="100001"):
        r = self.client.post("/api/enter", json={"emp_no": emp})
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()["token"]

    def start(self, emp="100001", token=None, total=17):
        token = token or self.enter(emp)
        r = self.client.post("/api/attempt/start",
                             json={"emp_no": emp, "token": token, "level_id": "L1", "total": total})
        self.assertEqual(r.status_code, 200, r.text)
        return token, r.json()["attempt_id"]

    def test_health(self):
        self.assertEqual(self.client.get("/api/health").json(), {"ok": True})

    def test_enter_validates_emp_no(self):
        self.assertEqual(self.client.post("/api/enter", json={"emp_no": "123"}).status_code, 400)
        self.assertEqual(self.client.post("/api/enter", json={"emp_no": "999999"}).status_code, 403)
        r = self.client.post("/api/enter", json={"emp_no": "100001"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["name"], "演示甲")
        self.assertTrue(r.json()["token"])

    def test_full_flow_shows_on_leaderboard(self):
        token, aid = self.start()
        self.client.post("/api/attempt/progress",
                         json={"emp_no": "100001", "token": token, "attempt_id": aid,
                               "step": "S1", "score": 8})
        r = self.client.post("/api/attempt/finish",
                             json={"emp_no": "100001", "token": token, "attempt_id": aid,
                                   "score": 15, "errors": 2, "duration_s": 90,
                                   "passed": True, "steps": ["S1", "S2"], "total": 17,
                                   "submission_id": "sub-1"})
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual(r.json()["score"], 15)

        board = self.client.get("/api/leaderboard", params={"level": "L1", "total": 17}).json()["items"]
        self.assertEqual(len(board), 1)
        self.assertEqual(board[0]["emp_no"], "100001")
        self.assertEqual(board[0]["best"], 15)

        # 不带 level 的是总榜（所有局都算），这里也应有这条记录
        all_board = self.client.get("/api/leaderboard").json()["items"]
        self.assertEqual(all_board[0]["emp_no"], "100001")

    def test_unpassed_attempt_is_recorded_but_not_ranked(self):
        token, aid = self.start()
        self.client.post("/api/attempt/progress",
                         json={"emp_no": "100001", "token": token, "attempt_id": aid,
                               "step": "S1", "score": 3})
        self.client.post("/api/attempt/finish",
                         json={"emp_no": "100001", "token": token, "attempt_id": aid,
                               "score": 3, "errors": 9, "duration_s": 60,
                               "passed": False, "steps": ["S1"], "total": 17})
        # 单关榜只统计通过的局
        board = self.client.get("/api/leaderboard", params={"level": "L1", "total": 17}).json()["items"]
        self.assertEqual(board, [])
        me = self.client.get("/api/me", params={"emp_no": "100001"}).json()
        self.assertEqual(me["tries"], 1)
        self.assertEqual(me["best"], 3)

    def test_duplicate_submission_is_idempotent(self):
        token, aid = self.start()
        self.client.post("/api/attempt/progress",
                         json={"emp_no": "100001", "token": token, "attempt_id": aid,
                               "step": "S1", "score": 5})
        payload = {"emp_no": "100001", "token": token, "attempt_id": aid, "score": 12,
                   "errors": 1, "duration_s": 70, "passed": True,
                   "steps": ["S1"], "total": 17, "submission_id": "same-id"}
        first = self.client.post("/api/attempt/finish", json=payload)
        second = self.client.post("/api/attempt/finish", json=payload)
        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json()["score"], second.json()["score"])
        # 同一局只能算一次
        me = self.client.get("/api/me", params={"emp_no": "100001"}).json()
        self.assertEqual(me["tries"], 1)

    def test_shared_login_limits(self):
        # A class sharing one IP must not share one employee's retry budget.
        for _ in range(20):
            self.enter()
        limited = self.client.post("/api/enter", json={"emp_no": "100001"})
        self.assertEqual(limited.status_code, 429)
        self.assertIn(int(limited.headers["retry-after"]), range(1, 61))
        self.enter("100002")

    def test_bad_inputs_share_one_budget(self):
        for _ in range(10):
            self.assertEqual(self.client.post("/api/enter", json={"emp_no": "bad"}).status_code, 400)
            self.assertEqual(self.client.post("/api/enter", json={"emp_no": "999999"}).status_code, 403)
        self.assertEqual(self.client.post("/api/enter", json={"emp_no": "bad"}).status_code, 429)
        self.enter()

    def test_budget_expiry(self):
        from unittest.mock import patch

        now = self.server.time.monotonic()
        with patch.object(self.server.time, "monotonic", return_value=now):
            self.server.rate_limit("test", 1)
            with self.assertRaises(self.server.HTTPException) as error:
                self.server.rate_limit("test", 1)
            self.assertEqual(error.exception.status_code, 429)
        with patch.object(self.server.time, "monotonic", return_value=now + 60):
            self.server.rate_limit("another", 1)
            self.assertNotIn("test", self.server._BUCKETS)
            self.server.rate_limit("test", 1)

    def test_token_required(self):
        r = self.client.post("/api/attempt/start",
                             json={"emp_no": "100001", "token": "bad", "level_id": "L1"})
        self.assertEqual(r.status_code, 401)


if __name__ == "__main__":
    unittest.main()
