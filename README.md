# 站台门故障处置演练 · 前端

给地铁站务员用的站台门故障处置演练：八关情景演练，按步骤操作设备，考核评分并生成成绩单。

本仓库**只包含前端**：纯静态 HTML + CSS + 原生 JavaScript，无框架、无外部依赖、不需要构建工具链。

> 后端（FastAPI + SQLite）、成绩后台、员工名单、部署脚本都不在本仓库里。前端调用同域的 `/api/*` 接口，接口由部署方提供。

## 内容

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
tools/build.py            把 frontend/ 复制成可发布的独立目录
VERSION                   版本号（页面右下角也显示）
```

## 本地预览

```sh
python3 -m http.server 8080 -d frontend
```

打开 <http://localhost:8080/>。没有后端时页面能正常浏览，但进入演练后提交成绩、排行榜这类需要接口的功能会失败——这是预期行为，不是 bug。

## 构建

```sh
python3 tools/build.py <输出目录>
```

- 不带参数：产出可直接放到站点根目录的版本
- `--web <n>`：生成可挂在子路径 `/<n>` 下的版本（自动写入 `<base href="/<n>/">`）

## 接口约定

前端只用同域相对路径，不需要配置 base URL：

```
POST /api/enter                工号进入，返回会话 token
POST /api/attempt/start        开始一局
POST /api/attempt/progress     上报进度（断线可续）
POST /api/attempt/finish       交卷，返回成绩
GET  /api/leaderboard          排行榜
GET  /api/me                   当前工号的成绩
```

## 浏览器支持

移动端优先。iOS Safari 15+ / Android Chrome 100+ 均可，桌面浏览器也能跑。

## 贡献

欢迎 fork 后提 PR：

1. fork 本仓库
2. 在自己的分支上改（`git checkout -b fix/xxx`）
3. 本地用上面的「本地预览」跑一遍，确认界面没坏
4. 提 PR，说明改了什么、怎么验证的

界面相关的改动请在手机尺寸下自查（360×640 / 375×667 / 390×844），这几个尺寸是主要使用场景。

## 许可

未附带开源许可证，版权归作者所有。要用于其他用途请先联系作者。
