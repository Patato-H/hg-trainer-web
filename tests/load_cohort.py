"""Run locally with python tests/load_cohort.py. Uses temporary storage only."""
import asyncio
import sqlite3
import time

import httpx

from test_api import ApiTest


CASES = [(1, 17), (2, 17), (3, 25), (4, 25), (5, 19), (5, 17),
         (6, 14), (6, 12), (7, 17), (8, 19), (8, 18)]


async def cohort(size):
    fixture = ApiTest()
    fixture.setUp()
    db = sqlite3.connect(fixture.server.DB)
    try:
        employees = [str(800000 + i) for i in range(size)]
        db.executemany(
            "INSERT INTO players(emp_no,name,created_at,last_seen) VALUES(?,?,?,?)",
            [(emp, "test" + emp, "2026-01-01", "2026-01-01") for emp in employees],
        )
        db.commit()
        transport = httpx.ASGITransport(app=fixture.server.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            async def post(path, **data):
                response = await client.post("/api/" + path, json=data)
                response.raise_for_status()
                return response.json()

            async def play(i, employee):
                level, total = CASES[i % len(CASES)]
                account = await post("enter", emp_no=employee)
                auth = dict(emp_no=employee, token=account["token"])
                start = await post("attempt/start", **auth, level_id=f"L{level}", total=total)
                score = total - (i // len(CASES) % 2) * 0.5
                duration = size - i
                passed = i % 5 != 4
                attempt = dict(auth, attempt_id=start["attempt_id"], score=score)
                await post("attempt/progress", **attempt, step="test")
                payload = dict(attempt, duration_s=duration, total=total, passed=passed,
                               submission_id="round" + employee, steps=[])
                for _ in range(2):
                    result = await post("attempt/finish", **payload)
                    assert (result["score"], result["passed"]) == (score, passed)
                me = (await client.get("/api/me", params={"emp_no": employee})).json()
                assert me["tries"] == 1
                row = me["items"][0]
                assert (row["id"], row["score"], row["total"]) == (start["attempt_id"], score, total)
                return level, total, score, duration, employee, passed

            started = time.monotonic()
            results = await asyncio.gather(*(play(i, e) for i, e in enumerate(employees)))
            assert db.execute("SELECT COUNT(*) FROM attempts WHERE steps IS NOT NULL").fetchone()[0] == size
            for level, total in CASES:
                response = await client.get("/api/leaderboard", params={
                    "level": level, "total": total, "limit": 100,
                })
                board = response.json()["items"]
                expected = sorted((-s, d, e) for l, t, s, d, e, p in results
                                  if (l, t) == (level, total) and p)
                assert [(-x["best"], x["best_time"], x["emp_no"]) for x in board] == expected
            print(f"PASS {size} users, {len(CASES)} leaderboards, {time.monotonic()-started:.2f}s", flush=True)
    finally:
        db.close()
        fixture.tearDown()


if __name__ == "__main__":
    for count in (50, 100, 200):
        asyncio.run(cohort(count))
