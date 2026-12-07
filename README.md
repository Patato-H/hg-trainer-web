# 站台门故障处置演练

给地铁站务员用的站台门故障处置演练：八关情景演练，输入 6 位工号进入，按步骤操作设备（PSL / IBP / LCB / 间隙探测器），按步骤评分、统计失误与用时，交卷后生成成绩单，成绩按工号入库并参与关卡排行。

- **前端**：纯静态 HTML + CSS + 原生 JavaScript，无框架、无外部依赖
- **后端**：FastAPI + SQLite（WAL），单文件
- **移动端优先**：手机上单手操作，横滑切换关卡

## 功能

- 八关情景：门无法关闭 / 门无法打开 / 多扇门无法关闭 / 多扇门无法打开 / 间隙探测报警 / 应急门故障 / 门体破裂 / 进出站过程故障
- 练习模式与考核模式，考核按步骤配分、含一票否决项
- 步骤评分、失误统计、用时统计，交卷生成成绩单
- 断线续传：进度实时上报，刷新页面能接着做
- 成绩按工号入库，单关排行榜、个人历史成绩
- 设备外观覆盖 PSL / IBP / LCB / 间隙探测器，支持近景切换

## 目录

```
frontend/                 前端整目录，就是可直接发布的站点
  index.html              页面骨架、八关数据、SVG 场景、状态机
  home.css                首页（横滑关卡卡片）
  player.css              日夜配色变量、演练界面外观
  improvements.js         评分规则与条件分支、场景设置、进度保存
  assessment.js           考核模式的配分与一票否决
  learning.js             引导练习 / 独立练习
  simulation.js           场景可观察状态（门、灯、障碍）
  visual.js cinematic.js  八关统一视觉、镜头与过渡
  key-polish.js t-key.js  钥匙拖动与转动
  real-equipment.js       实物设备外观（PSL / IBP / LCB / 间隙探测器）
  all-equipment.js training-plus.js  设备外观路由、操作记录、设备辨认
  results.js              结算成绩单、本机最近成绩
  icons/                  站点图标
backend/
  app.py                  接口：工号进入、开局、进度、交卷、排行榜
  requirements.txt        依赖
scripts/
  dev.py                  本地一条命令跑起来（静态 + 接口同端口）
  seed_demo.py            把工号导入 players 表
tests/
  test_api.py             接口回归测试
tools/
  build.py                把 frontend/ 复制成可发布的独立目录
data/
  roster.csv              名单（工号,姓名），仓库自带一条测试号
VERSION                   版本号（页面右下角也显示）
```

## 本地跑起来

```sh
python3 -m venv .venv && . .venv/bin/activate
pip install -r backend/requirements.txt
python3 scripts/seed_demo.py          # 导入 data/roster.csv（仓库自带，只有 100001）
python3 scripts/dev.py                # 打开 http://127.0.0.1:8000/
```

用 `100001` 进去就能玩完整流程。数据落在仓库下的 `data/`（数据库已 gitignore）。

也可以分开跑：`uvicorn app:app --app-dir backend --port 8000` 起接口，另用
`python3 -m http.server 8080 -d frontend` 看界面——但这样前端调不到接口，只适合改样式。

## 接口

前端只用同域相对路径 `/api`：

```
POST /api/enter                工号进入（校验工号在名单内），返回 7 天有效 token
POST /api/attempt/start        开始一局，返回 attempt_id
POST /api/attempt/progress     上报进度（断线可续，交卷前必须有进度）
POST /api/attempt/finish       交卷；带 submission_id 时同一局重复提交是幂等的
GET  /api/leaderboard          排行榜；不带 level 是总榜，带 level&total 是单关榜（只算通过）
GET  /api/me                   某工号最近 20 局与最好成绩
GET  /api/health               健康检查
```

## 数据

数据库在 `HG_DATA_DIR`（默认仓库下 `data/`）的 `hg.db`，首次启动自动建表，WAL 模式。
表只有三张：`players`（工号与姓名）、`attempts`（每局成绩）、`events`（进入与操作流水）。

工号必须先存在于 `players` 表：仓库自带 `data/roster.csv`（只有 `100001,测试` 一条），
`scripts/seed_demo.py` 会导入它；没有 csv 时会自动生成 `100001…1000NN` 的演示号。
换成自己的名单就改 `data/roster.csv`，或用 `--csv` 指定别的文件。

## 构建前端

```sh
python3 tools/build.py <输出目录>
```

- 不带参数：产出可直接放到站点根目录的版本
- `--web <n>`：生成可挂在子路径 `/<n>` 下的版本（自动写入 `<base href="/<n>/">`）

## 测试

```sh
pip install httpx
python3 -m unittest discover -s tests -v
```

覆盖：工号校验、完整一局流程与上榜、未通过不上单关榜但留记录、重复提交幂等、token 校验。

## 浏览器支持

移动端优先。iOS Safari 15+ / Android Chrome 100+ 均可，桌面浏览器也能跑。

## 贡献

欢迎 fork 后提 PR：

1. fork 本仓库
2. 在自己的分支上改（`git checkout -b fix/xxx`）
3. 本地按上面的「本地跑起来」跑一遍，确认界面和接口都没坏
4. 提 PR，说明改了什么、怎么验证的

界面相关的改动请在手机尺寸下自查（360×640 / 375×667 / 390×844），这几个尺寸是主要使用场景。

## 部署提示

生产上建议：前端静态文件交给 Caddy / Nginx，`/api/*` 反代到后端进程；数据库和 `secret` 放在独立目录（`HG_DATA_DIR`），别放进网站根目录。后端只监听回环地址，由反向代理对外。

## 许可

未附带开源许可证，版权归作者所有。要用于其他用途请先联系作者。
