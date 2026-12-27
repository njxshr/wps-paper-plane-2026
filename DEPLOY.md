# 「纸飞机隔空干杯 · 金山办公 2026 跨会场年会互动 H5」部署与运维文档

本文档面向活动主办方、技术评审及企业内网运维人员，涵盖本项目的目录结构、本地演示、公网静态托管、企业内网 Nginx/Docker 部署、年会现场投屏操作及公网多端联机扩展方案。

---

## 1. 项目交付清单与目录结构

本项目为**零构建、零外部 CDN、零后端依赖**的纯静态前端 H5（全部脚本采用经典 `<script defer>` 挂载在 `window.WPSPlane` 命名空间下，无跨域模块限制）。

```text
wps-paper-plane-2026/
├── index.html             # 主页面（含大屏舞台、手机 H5、抽奖/扫码/详情/海报/创意说明弹窗）
├── styles.css             # 深空视觉样式与响应式布局（双屏 / 大屏 / 手机端）
├── .nojekyll              # 禁用 GitHub Pages Jekyll 解析
├── .gitignore             # Git 忽略规则
├── README.md              # 项目概览与快速上手
├── SUBMISSION.md          # 金山办公「互动小工具征集表」投稿说明文案
├── DEPLOY.md              # 本文档：完整部署与现场使用指南
├── assets/                # 定制配图与 3D 立体纸飞机资源（零系统 Emoji）
│   ├── bg-aurora-night.jpg        # 极光星河跨年夜空主背景图（大屏与纪念海报共用）
│   ├── brand-logo.png             # 产品左上角定制 3D 纸飞机徽标与 Favicon
│   ├── paper-planes/              # 5 种立体纸飞机 × 5 个 3D 飞行视角帧（共 25 张透明精灵图）
│   └── ui-*.png                   # 12 张定制卡通功能插画（抽奖/干杯/雷达/航线/海报等）
└── js/
    ├── data.js            # 6 个事业部会场、7 种卡通机型、UI 素材预加载与热梗模板
    ├── sound.js           # Web Audio API 合成交互音效与静音管理
    ├── qrcode.js          # 离线纯 JS QR Code 矩阵生成与 Canvas 渲染（Version 1-10, ECC M）
    ├── store.js           # 状态管理、5 秒高可用限频保护、BroadcastChannel 同步与分享编解码
    ├── canvasPlanes.js    # Canvas 极光夜空、三次贝塞尔随机曲线航线、卡通飞机与抽奖漩涡引擎
    ├── poster.js          # 离屏 Canvas 750×1080 极光夜空高清 PNG 纪念海报生成器
    ├── screenView.js      # 大屏 HUD、弹幕层、会场时间轴与主持人控制台
    ├── mobileView.js      # 手机端三大 Tab（折纸起飞 / 截获盲盒 / 航线图鉴）
    └── app.js             # 应用启动、视图模式路由、快捷键与仿真热场定时循环
```

---

## 2. 快速本地运行与演示

### 方式 A：Python 内置静态服务器（推荐）
```bash
cd wps-paper-plane-2026
python3 -m http.server 8080 --bind 127.0.0.1
```
浏览器打开 `http://127.0.0.1:8080/` 即可进入双屏演示界面。

### 方式 B：Node.js 一键静态服务
```bash
cd wps-paper-plane-2026
npx serve . -l 8080
```

### 方式 C：直接双击打开（离线环境可用）
在无网络的现场或本地演示电脑上，可直接双击 `index.html` 用 Chrome / Edge / Safari 打开（`file://` 协议下 Canvas、音效、二维码、本地海报生成与 `localStorage` 均可正常使用；如需跨标签页 `BroadcastChannel` 同步，建议通过 HTTP 服务访问）。

---

## 3. 静态公网托管部署（免服务器）

由于项目全部为静态文件，解压后直接上传整个 `wps-paper-plane-2026` 目录即可上线：

### 3.1 GitHub Pages（当前线上已部署方式）
1. 将代码推送到 GitHub 仓库的 `main` 分支（仓库根目录已内置 `.nojekyll`）。
2. 进入仓库 **Settings → Pages**。
3. **Build and deployment → Source** 选择 `Deploy from a branch`，Branch 选择 `main` 与 `/ (root)`，点击 **Save**。
4. 等待约 30–60 秒即可通过 `https://<用户名>.github.io/<仓库名>/` 访问（当前线上体验地址：`https://njxshr.github.io/wps-paper-plane-2026/`）。

### 3.2 Vercel
```bash
cd wps-paper-plane-2026
npx vercel --prod
```
按提示回车确认即可生成全球 HTTPS 访问链接（无需配置 Build Command，Output Directory 保持默认 `.`）。

### 3.3 Cloudflare Pages / Netlify
1. 登录 Cloudflare Pages 或 Netlify 控制台，选择 **Direct Upload（直接上传静态文件夹）**。
2. 将 `wps-paper-plane-2026` 文件夹拖入上传区域即可生成 HTTPS 域名。

### 3.4 阿里云 OSS / 腾讯云 COS 静态托管
1. 创建 Bucket 并开启「静态网站托管」，将默认首页设为 `index.html`。
2. 将 `wps-paper-plane-2026/` 内的文件（含 `index.html`、`styles.css`、`js/`）上传至 Bucket 根目录或指定子目录，绑定自定义 HTTPS 域名即可。

---

## 4. 企业内网 / 自建服务器部署（Nginx / Docker）

若希望部署到公司内网服务器或年会现场局域网主机，推荐以下两种方案：

### 4.1 Nginx 静态站点配置

将 `wps-paper-plane-2026` 拷贝至服务器 `/var/www/wps-paper-plane-2026`，配置示例：

```nginx
server {
    listen 80;
    server_name nianhui.example.internal;

    root /var/www/wps-paper-plane-2026;
    index index.html;

    # 如需 HTTPS，建议配置 443 端口证书，手机端剪贴板与全屏 API 体验更佳
    gzip on;
    gzip_types text/css application/javascript text/html application/json;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(css|js)$ {
        expires 1d;
        add_header Cache-Control "public, max-age=86400";
    }
}
```

> **子路径部署说明**：页面内全部资源均使用相对路径（`./styles.css`、`./js/*.js`），因此无论是部署在域名根目录 `/` 还是子路径 `/annual-2026/paper-plane/`，均无需修改代码或重新构建。

### 4.2 Docker 一键启动（Nginx Alpine）

在 `wps-paper-plane-2026` 所在上级目录执行：

```bash
docker run -d \
  --name wps-paper-plane-2026 \
  -p 8080:80 \
  -v "$(pwd)/wps-paper-plane-2026:/usr/share/nginx/html:ro" \
  nginx:alpine
```

启动后访问 `http://<服务器IP>:8080/`；同局域网下的手机可直接连接 Wi-Fi 扫码体验。

---

## 5. 年会现场投屏与操作手册

### 5.1 URL 参数与视图模式

| URL 参数 | 适用场景 | 效果说明 |
| --- | --- | --- |
| 默认无参数 | 评审 / 桌面演示 | 视口宽度 `>= 960px` 自动进入**双屏演示**（左大屏 + 右手机）；`< 960px` 自动进入**手机互动** |
| `?mode=screen` | 现场 LED 大屏 | 隐藏手机仿真框，全屏展示星空纸飞机、弹幕、6 会场时间轴与主持人控制台 |
| `?mode=mobile` | 员工扫码 H5 | 全屏手机交互界面（折纸起飞 / 截获盲盒 / 航线图鉴） |
| `?mode=split` | 强制双屏同框 | 在宽屏设备上强制展示双屏联动模式 |
| `?venue=<id>` | 分会场专属二维码 | 指定扫码员工默认所在事业部会场，可选值：`zhuhai`、`beijing`、`wuhan`、`guangzhou`、`overseas`、`platform` |
| `?plane=<token>` | 好友分享直达 | 打开单架被分享纸飞机的详情卡片（由「航线图鉴 → 复制分享卡片链接」自动生成） |

**分会场专属扫码示例**：
- 珠海主会场：`https://你的域名/?mode=mobile&venue=zhuhai`
- 武汉会场：`https://你的域名/?mode=mobile&venue=wuhan`

### 5.2 大屏主持人快捷键

在双屏或大屏模式下（非输入框聚焦状态）：
- **`F`**：切换浏览器全屏（建议投屏时开启）
- **`C`**：触发「全员隔空干杯」金色礼花与音效
- **`L`**：打开「天降神签 · 纸飞机大屏抽奖」弹窗
- **`Esc`**：关闭当前弹窗并恢复纸飞机巡航状态

---

## 6. 升级为多手机跨网实时同屏版（架构扩展指南）

当前交付包为**纯前端静态原型**：
- 单机/双屏演示与同浏览器多标签页间通过 `BroadcastChannel('wps-paper-plane-2026')` + `localStorage('wps_plane_2026_v1')` 实现毫秒级实时同步；
- 不同设备间支持通过「扫码大窗」生成移动入口、「复制分享卡片链接」点对点传递单架纸飞机，以及 JSON 导入导出汇总数据。

若正式上线需要**多部手机跨公网实时同步到同一块现场大屏**，仅需修改 [js/store.js](js/store.js) 中的 `broadcast(eventType, payload)` 与初始化拉取逻辑（已预留 `syncAdapter` 注释说明），对接以下任一轻量方案即可：

1. **方案一：WPS 轻维表 / 多维表格 OpenAPI（最贴合内部生态）**
   - 建一张包含 `id / author / venueId / targetVenueId / category / message / cheers / createdAt` 字段的轻维表；
   - 手机端调用 `launchPlane` / `cheersPlane` 时写入/更新记录；
   - 大屏端每 2–3 秒增量拉取新记录并调用 `notify('plane:launched', ...)`，即可零自建数据库运行。
2. **方案二：轻量 WebSocket / SSE 房间服务（高并发千人现场推荐）**
   - 部署一个约 50 行的 Node.js `ws` 或 Cloudflare Durable Objects 服务，按年会房间广播 JSON 事件；
   - 在 `js/store.js` 的 `init()` 建立 WebSocket 连接，在 `broadcast()` 中 `ws.send(...)`，收到服务端推送时触发 `notify(...)`。

---

## 7. 常见问题排查（FAQ）

1. **大屏点击声音按钮后没有声音？**
   - 现代浏览器要求用户至少点击或按键一次页面后才允许解锁 `AudioContext`；点击页面任意位置或再次点击音效按钮即可正常发声。
2. **修改了 `js/data.js` 里的会场或初始文案，刷新页面没生效？**
   - 页面会优先读取浏览器 `localStorage` 中保存的互动记录；点击大屏底部控制台的 **「🔄 重置数据」** 按钮即可刷新为最新预设数据。
3. **GitHub Pages 刚开启时打开显示 404？**
   - 首次开启 Pages 构建通常需要 30–60 秒，在仓库 `Actions` 或 `Settings → Pages` 显示部署成功后刷新即可；确保仓库内包含 `.nojekyll`。
4. **如何定制更多事业部会场名称或日期？**
   - 直接编辑 [js/data.js](js/data.js) 中的 `VENUES` 数组（支持任意数量与颜色配置），`screenView.js` 与 `mobileView.js` 会自动适配渲染。
