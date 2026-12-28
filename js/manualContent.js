(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  var VENUES_URL_ROWS = [
    { name: '个人业务 · 珠海主会场', date: '12.18', key: 'zhuhai' },
    { name: '政企业务 · 北京会场',   date: '12.22', key: 'beijing' },
    { name: 'WPS AI · 武汉会场',     date: '12.26', key: 'wuhan' },
    { name: '协作与云 · 广州会场',   date: '12.29', key: 'guangzhou' },
    { name: '海外业务 · 跨时区会场', date: '01.05', key: 'overseas' },
    { name: '职能大中台 · 收官会场', date: '01.08', key: 'platform' }
  ];

  function getBaseUrl() {
    try {
      var loc = global.location;
      if (loc && (loc.protocol === 'http:' || loc.protocol === 'https:')) {
        var cleanPath = loc.pathname.replace(/manual\.html$/i, '').replace(/index\.html$/i, '');
        if (cleanPath.charAt(cleanPath.length - 1) !== '/') cleanPath += '/';
        return loc.origin + cleanPath;
      }
    } catch (e) {}
    return 'https://njxshr.github.io/wps-paper-plane-2026/';
  }

  function buildVenueUrlTableHtml() {
    var base = getBaseUrl();
    var rows = [];
    for (var i = 0; i < VENUES_URL_ROWS.length; i++) {
      var v = VENUES_URL_ROWS[i];
      var url = base + '?mode=mobile&venue=' + v.key;
      rows.push(
        '<tr>' +
          '<td>' + v.name + '</td>' +
          '<td class="manual-td-center">' + v.date + '</td>' +
          '<td><code class="manual-url-code">' + url + '</code></td>' +
          '<td class="manual-td-center">' +
            '<button type="button" class="manual-copy-btn" data-copy-url="' + url + '">复制</button>' +
          '</td>' +
        '</tr>'
      );
    }
    return rows.join('');
  }

  function buildManualBodyHtml() {
    return (
      '<!-- ==================== 总览与快速入口 ==================== -->' +
      '<section class="manual-section" data-manual-section="overview">' +
        '<div class="manual-section-head">' +
          '<span class="manual-role-badge overview">快速总览</span>' +
          '<h3>跨会场互动总览与访问入口</h3>' +
        '</div>' +
        '<p class="manual-lead">' +
          '「纸飞机隔空干杯 · 金山办公 2026 跨会场互动」是一款纯静态 H5 跨会场联动工具，支持 <b>PC 与移动端自适应协同</b>（前端为静态 H5 网页，数据可存储至多维表格并部署到 Comate 轻应用中）。本手册分为两大部分：<b>先介绍普通用户（员工手机端）全部玩法，再介绍管理员（大屏主持人 / 现场运维）控场与配置流程</b>。' +
        '</p>' +
        '<div class="manual-card-grid">' +
          '<div class="manual-mini-card"><strong><img class="ui-icon xs" src="./assets/ui-qr.png" alt="" /> 手机微信 / 浏览器扫码</strong><p>自动进入「手机互动」模式（<code>?mode=mobile</code>），即扫即玩，无需注册登录。</p></div>' +
          '<div class="manual-mini-card"><strong><img class="ui-icon xs" src="./assets/ui-routes.png" alt="" /> PC 浏览器（宽 ≥ 960px）</strong><p>默认进入「双屏演示」（<code>?mode=split</code>），左大屏 + 右手机端同步彩排。</p></div>' +
          '<div class="manual-mini-card"><strong><img class="ui-icon xs" src="./assets/ui-fullscreen.png" alt="" /> 年会 LED 现场投屏</strong><p>点击顶部「大屏投屏」或访问 <code>?mode=screen</code>，按 <kbd>F</kbd> 键全屏沉浸展示。</p></div>' +
        '</div>' +
        '<figure class="manual-figure landscape">' +
          '<img src="./docs/screenshots/01-overview-split.png" alt="双屏协同演示总览" loading="lazy" />' +
          '<figcaption>图 1：双屏协同演示总览（左：极光夜空云端大屏 / 右：员工手机端模拟器，点击图片可放大查看）</figcaption>' +
        '</figure>' +
        '<div class="manual-callout tip">' +
          '<strong>高可用防刷限频保护：</strong>为保障千人同场高并发稳定运行，<b>折纸放飞、截取飞机、单架干杯、回句弹幕、全员隔空干杯</b> 均内置 <b>5 秒冷却限频</b>，冷却期间按钮显示倒计时，结束后自动恢复。' +
        '</div>' +
        '<div class="manual-table-wrap">' +
          '<table class="manual-table">' +
            '<thead><tr><th>URL 参数</th><th>可选值</th><th>作用说明</th></tr></thead>' +
            '<tbody>' +
              '<tr><td><code>mode</code></td><td><code>split</code> / <code>screen</code> / <code>mobile</code></td><td>强制指定视图：双屏演示 / 纯净大屏 / 手机互动</td></tr>' +
              '<tr><td><code>venue</code></td><td><code>zhuhai</code> / <code>beijing</code> / <code>wuhan</code> / <code>guangzhou</code> / <code>overseas</code> / <code>platform</code></td><td>预设手机端默认所在会场，适合各事业部定制专属二维码</td></tr>' +
              '<tr><td><code>plane</code></td><td>纸飞机 ID（如 <code>seed-01</code>）</td><td>通过分享卡片链接直达并高亮展示指定一架纸飞机</td></tr>' +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</section>' +

      '<!-- ==================== 第一部分：普通用户（员工手机端） ==================== -->' +
      '<section class="manual-section" data-manual-section="user">' +
        '<div class="manual-section-head">' +
          '<span class="manual-role-badge user">第一部分 · 普通用户</span>' +
          '<h3>员工手机端完整操作指南</h3>' +
        '</div>' +
        '<p class="manual-lead">' +
          '普通员工扫码后无需安装 App，直接参与 <b>「折纸起飞」「截取飞机」「航线图鉴」</b> 三大核心互动玩法，并可随时生成个人高清纪念海报。' +
        '</p>' +

        '<div class="manual-step-card">' +
          '<h4>1.1 顶部工具栏、实时干杯滚动栏与身份设置</h4>' +
          '<ul class="manual-list">' +
            '<li><b>顶部功能栏</b>：右侧可一键开关 <b>「音效开 / 已静音」</b>、随时打开本 <b>「操作手册」</b> 或查看 <b>「创意说明」</b>。</li>' +
            '<li><b>最上方「实时干杯」滚动播报条（常驻置顶）</b>：实时无缝滚动播报全公司各会场的隔空干杯动态；当主持人发起「全员隔空干杯」或同事为你干杯时，播报条会自动闪亮并插播最新一条，悬停/长按可暂停阅读。</li>' +
            '<li><b>所在会场 &amp; 花名</b>：下拉选择所在事业部会场（扫码进入分会场专属码会自动锁定）；花名默认随机生成金山人趣味昵称，可自由修改或点击右侧 <b>骰子按钮</b> 一键更换。</li>' +
          '</ul>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>1.2 核心玩法一：折纸起飞（底部第 1 个 Tab）</h4>' +
          '<ol class="manual-list ordered">' +
            '<li><b>选一种纸飞机</b>：在 5×2 配色网格中任选 <b>10 款圆角纸飞机</b>（极光蓝、翠绿清风、暖橙冲浪、灵犀星云、香槟鎏金、樱花粉雾、晴空冰蓝、<b>酷炫黑</b>、朱砂新年、奶雾珍珠）；也可点击发射台飞机图标或药丸快捷轮换配色。</li>' +
            '<li><b>写一句跨会场祝福或金山人神梗</b>：支持最多 80 字自定义输入；点击右上角金色 <b>「灵感盲盒」</b> 可一键填充金山人热梗或跨会场祝福，支持多次切换与二次编辑。</li>' +
            '<li><b>选择漂流目的地</b>：默认「随机漂流到全公司任意会场」，也可下拉定向飞往 6 大会场中的任意一个。</li>' +
            '<li><b>放飞方式（双操作）</b>：直接点击 <b>「折好飞机 · 立即放飞」</b>，或在虚线发射台内按住纸飞机<b>向上滑动</b>将其掷向云端大屏！</li>' +
          '</ol>' +
          '<div class="manual-figure-row">' +
            '<figure class="manual-figure portrait">' +
              '<img src="./docs/screenshots/02-mobile-launch.png" alt="手机端折纸起飞界面" loading="lazy" />' +
              '<figcaption>图 2：折纸起飞全流程（顶部实时干杯栏 + 10 款纸飞机选中酷炫黑 + 灵感盲盒）</figcaption>' +
            '</figure>' +
            '<figure class="manual-figure portrait">' +
              '<img src="./docs/screenshots/03-mobile-launch-success.png" alt="放飞成功与 5 秒防刷冷却" loading="lazy" />' +
              '<figcaption>图 3：放飞成功后展示绿色反馈卡（生成海报 / 再放飞）与 5 秒防刷冷却倒计时</figcaption>' +
            '</figure>' +
          '</div>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>1.3 一键生成并保存个人高清纪念海报</h4>' +
          '<p>在放飞成功卡片、截取卡片、航线图鉴任意记录中点击 <b>「生成纪念海报 / 纪念海报」</b>，即可合成带极光星河背景、所选纸飞机样式、祝福全文、起飞/目的会场、花名与干杯数的专属海报；点击底部 <b>「保存高清 PNG 海报」</b> 即可下载原图发朋友圈或工作群留念。</p>' +
          '<figure class="manual-figure portrait">' +
            '<img src="./docs/screenshots/04-mobile-poster.png" alt="高清纪念海报弹窗" loading="lazy" />' +
            '<figcaption>图 4：2026 跨会场年会纸飞机高清纪念海报弹窗与一键下载按钮</figcaption>' +
          '</figure>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>1.4 核心玩法二：截取飞机（底部第 2 个 Tab）</h4>' +
          '<p>点击底部 <b>「截取飞机」</b> 进入跨时空雷达，点击主按钮随机截取来自其他会场同事放飞的纸飞机（5 秒冷却限频）。截获卡片支持三大互动：</p>' +
          '<ul class="manual-list">' +
            '<li><b>隔空干杯</b>：为该纸飞机点赞加杯，并实时推送至大屏与全员手机端最上方「实时干杯」滚动条（5 秒限频）。</li>' +
            '<li><b>回句弹幕</b>：点击展开弹幕回复输入框，输入祝福或神吐槽点击 <b>「发射」</b>，弹幕瞬间划过云端大屏（5 秒限频）。</li>' +
            '<li><b>纪念海报</b>：一键生成「截获留念」版专属 PNG 纪念海报；冷却结束后可点最下方按钮继续截取下一架飞机。</li>' +
          '</ul>' +
          '<figure class="manual-figure portrait">' +
            '<img src="./docs/screenshots/05-mobile-catch.png" alt="手机端截取飞机界面" loading="lazy" />' +
            '<figcaption>图 5：「截取飞机」卡片、隔空干杯、展开弹幕回复框与 5 秒再次截取冷却提示</figcaption>' +
          '</figure>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>1.5 核心玩法三：航线图鉴与分享备份（底部第 3 个 Tab）</h4>' +
          '<ul class="manual-list">' +
            '<li><b>6 大分会场接力时间轴</b>：实时展示珠海、北京、武汉、广州、海外、大中台 6 个会场的日程状态与起飞架数。</li>' +
            '<li><b>我放飞的 / 我截获的</b>：切换查看个人所有互动记录；每条卡片均可点 <b>「纪念海报」</b> 重制海报，或点 <b>「复制分享卡片链接」</b> 生成带 <code>?plane=</code> 参数的专属直达链接发给好友。</li>' +
            '<li><b>导出 / 导入</b>：点击右侧 <b>「导出」</b> 将当前记录保存为 JSON 备份，点击 <b>「导入」</b> 可跨设备恢复或接续上一场年会数据。</li>' +
          '</ul>' +
          '<figure class="manual-figure portrait">' +
            '<img src="./docs/screenshots/06-mobile-routes.png" alt="手机端航线图鉴与收藏界面" loading="lazy" />' +
            '<figcaption>图 6：「航线图鉴」6 大会场接力时间轴、个人收藏记录、分享链接与导出/导入入口</figcaption>' +
          '</figure>' +
        '</div>' +
      '</section>' +

      '<!-- ==================== 第二部分：管理员（大屏主持人 / 现场运维） ==================== -->' +
      '<section class="manual-section" data-manual-section="admin">' +
        '<div class="manual-section-head">' +
          '<span class="manual-role-badge admin">第二部分 · 管理员</span>' +
          '<h3>大屏主持人与现场运维操作指南</h3>' +
        '</div>' +
        '<p class="manual-lead">' +
          '适用于年会导播台、现场主持人及活动运维人员。建议使用 Chrome / Edge 打开 <code>?mode=screen</code>（或点击顶栏 <b>「大屏投屏」</b>），按 <kbd>F</kbd> 键进入 16:9 沉浸全屏投屏。' +
        '</p>' +

        '<div class="manual-step-card">' +
          '<h4>2.1 大屏投屏主视图与六大功能区域</h4>' +
          '<figure class="manual-figure landscape">' +
            '<img src="./docs/screenshots/07-admin-screen.png" alt="管理员大屏投屏主视图" loading="lazy" />' +
            '<figcaption>图 7：管理员大屏投屏全览（KPI 看板、扫码小窗、极光纸飞机主画布、6 会场接力筛选栏与底部控台）</figcaption>' +
          '</figure>' +
          '<div class="manual-table-wrap">' +
            '<table class="manual-table">' +
              '<thead><tr><th>大屏区域</th><th>位置</th><th>核心功能与主持用法</th></tr></thead>' +
              '<tbody>' +
                '<tr><td><b>1. 顶部模式与工具栏</b></td><td>顶部通栏</td><td>切换双屏演示 / 大屏投屏 / 手机互动；右侧一键控制音效、打开本操作手册与创意说明</td></tr>' +
                '<tr><td><b>2. 实时 KPI 看板</b></td><td>左上角</td><td>实时显示「已起飞纸飞机」「隔空干杯次数」「联动会场（6 场）」，便于主持人口播热度</td></tr>' +
                '<tr><td><b>3. 扫码小窗</b></td><td>右上角</td><td>常驻高清离线二维码，点击可放大弹出「扫码大窗」，下方支持一键「复制手机端链接」</td></tr>' +
                '<tr><td><b>4. 极光云端主画布</b></td><td>中央舞台</td><td>10 色圆角纸飞机沿自然随机曲线飞翔，自动轮播聚光祝福气泡与实时弹幕，<b>点击任意纸飞机可查看详情</b></td></tr>' +
                '<tr><td><b>5. 6 会场接力筛选栏</b></td><td>底部上方</td><td>展示各事业部接力进度；<b>点击任意会场节点可聚焦高亮该会场纸飞机</b>（其余会场柔和降暗），再点取消</td></tr>' +
                '<tr><td><b>6. 主持人控制台（Dock）</b></td><td>最底部居中</td><td>集成抽奖、全员干杯、仿真热场、扫码大窗、全屏、音效与数据重置；最左侧圆钮可一键折叠/展开</td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>2.2 点击飞行中的纸飞机：现场读祝福与实时互动</h4>' +
          '<p>暖场或访谈环节中，直接用鼠标点击大屏上<b>任意一架正在飞行的纸飞机</b>，即可弹出「云端纸飞机详情」卡片，朗读员工祝福全文；点击 <b>「为这架飞机干杯」</b> 触发金色礼花并同步至手机端顶部实时干杯栏（5 秒限频），也可现场点击 <b>「生成纪念海报」</b> 大屏留念。</p>' +
          '<figure class="manual-figure landscape">' +
            '<img src="./docs/screenshots/08-admin-plane-detail.png" alt="大屏点击纸飞机详情弹窗" loading="lazy" />' +
            '<figcaption>图 8：点击任意飞行中纸飞机弹出的云端详情卡片（含干杯与海报生成入口）</figcaption>' +
          '</figure>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>2.3 主持人控制台（底部 Dock）全功能详解</h4>' +
          '<ul class="manual-list">' +
            '<li><b>① 折叠 / 展开按钮（最左侧小飞机圆钮）</b>：节目演出时一键收起控台保持大屏纯净，互动时再展开。</li>' +
            '<li><b>② 天降神签抽奖（橙金高亮，快捷键 <kbd>L</kbd>）</b>：每一架飞上大屏的纸飞机都是一张奖券。支持按 <b>全部 6 个事业部会场</b> 或 <b>指定单个会场</b> 筛选奖池，自由切换 <b>单抽 1 位 / 三连抽 3 位</b>；点击 <b>「启动云端漩涡开奖」</b> 后纸飞机卷入金色漩涡旋转 2 秒揭晓中奖卡片，底部已中奖名单<b>自动去重</b>并支持一键「清空中奖记录」。</li>' +
          '</ul>' +
          '<figure class="manual-figure landscape">' +
            '<img src="./docs/screenshots/09-admin-lottery.png" alt="天降神签三连抽开奖结果" loading="lazy" />' +
            '<figcaption>图 9：「天降神签 · 纸飞机大屏抽奖」三连抽揭晓卡片与底部自动去重中奖名单</figcaption>' +
          '</figure>' +
          '<ul class="manual-list">' +
            '<li><b>③ 全员隔空干杯（金色按钮，快捷键 <kbd>C</kbd>）</b>：主持人倒数喊出干杯口令时触发，大屏绽放金色礼花与碰杯欢呼音效，干杯 KPI 瞬间 +5，且全员手机端最上方「实时干杯」播报条立即闪亮插播主持人全员干杯通知（5 秒限频防误触）。</li>' +
            '<li><b>④ 仿真热场开关（开 / 关）</b>：开启时每 5.2 秒自动模拟多会场纸飞机起飞与干杯，适合彩排与开场暖场；<b>正式进入员工扫码互动环节时强烈建议关闭</b>，保证大屏与抽奖池 100% 为真实员工数据。</li>' +
            '<li><b>⑤ 扫码大窗</b>：弹出超大尺寸纯前端离线高清二维码（内网/断网同样可扫），方便后排观众远距离扫码；提供「复制手机端体验链接」及「新标签页打开验证双端同步」按钮。</li>' +
            '<li><b>⑥ 全屏（<kbd>F</kbd>） / 音效 / 重置数据</b>：一键沉浸全屏；现场接音响配 BGM 时可单独关闭网页音效；彩排结束后点击「重置数据」一键清空测试记录并恢复 16 架初始演示纸飞机。</li>' +
          '</ul>' +
          '<figure class="manual-figure landscape">' +
            '<img src="./docs/screenshots/10-admin-qr-modal.png" alt="大屏扫码大窗弹窗" loading="lazy" />' +
            '<figcaption>图 10：「扫码大窗」高清离线投屏二维码、一键复制链接与新标签页双端联调入口</figcaption>' +
          '</figure>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>2.4 快捷键速查 &amp; 6 大分会场专属扫码链接</h4>' +
          '<div class="manual-kbd-grid">' +
            '<div class="manual-kbd-item"><kbd>F</kbd><span>进入 / 退出大屏全屏模式</span></div>' +
            '<div class="manual-kbd-item"><kbd>C</kbd><span>触发全员隔空干杯（5 秒限频）</span></div>' +
            '<div class="manual-kbd-item"><kbd>L</kbd><span>打开「天降神签抽奖」弹窗</span></div>' +
            '<div class="manual-kbd-item"><kbd>Esc</kbd><span>关闭当前弹窗并停止抽奖漩涡</span></div>' +
          '</div>' +
          '<p class="manual-subnote">各事业部可将下方对应链接制成易拉宝或入场牌二维码，员工扫码后系统自动锁定所属会场（基于当前访问域名自动生成，点击右侧按钮可直接复制）：</p>' +
          '<div class="manual-table-wrap">' +
            '<table class="manual-table">' +
              '<thead><tr><th>事业部会场</th><th class="manual-td-center">日期</th><th>专属手机端链接</th><th class="manual-td-center">操作</th></tr></thead>' +
              '<tbody>' + buildVenueUrlTableHtml() + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="manual-step-card">' +
          '<h4>2.5 现场开场前 10 分钟 Checklist 与常见问题</h4>' +
          '<div class="manual-callout warn">' +
            '<strong>开场前必查 4 件事：</strong>' +
            '① Chrome / Edge 打开 <code>?mode=screen</code> 并按 <kbd>F</kbd> 全屏（保持 100% 缩放）；' +
            '② 点「重置数据」清理彩排测试数据；' +
            '③ 暖场开「仿真热场」，正式扫码互动开始前务必切换为「仿真热场: 关」；' +
            '④ 用个人手机试扫一次「扫码大窗」，确认会场名称与加载速度正常。' +
          '</div>' +
          '<ul class="manual-list">' +
            '<li><b>Q：为什么连点放飞或干杯时按钮变灰？</b><br />A：系统内置 5 秒前端高可用限频保护，防止高并发刷屏，等待 5 秒倒计时结束即可继续操作。</li>' +
            '<li><b>Q：当前静态版如何升级为千人跨设备实时同屏？</b><br />A：体验版采用浏览器本地跨标签页实时同步；正式跨设备同屏只需按 <code>DEPLOY.md</code> 指引部署静态 H5 至 <b>Comate 轻应用</b>，并将 <code>js/store.js</code> 数据读写接入 <b>WPS 多维表格</b> 即可。</li>' +
            '<li><b>Q：如何留存本届年会所有跨会场祝福？</b><br />A：在手机端「航线图鉴」点击 <b>「导出」</b> 即可下载完整 JSON 备份，支持在后续分会场通过「导入」接续接力。</li>' +
          '</ul>' +
        '</div>' +
      '</section>'
    );
  }

  function ensureLightbox() {
    var box = document.getElementById('manual-lightbox');
    if (box) return box;

    box = document.createElement('div');
    box.id = 'manual-lightbox';
    box.className = 'manual-lightbox hidden';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '截图原图预览');
    box.innerHTML =
      '<div class="manual-lightbox-inner">' +
        '<button type="button" class="manual-lightbox-close" aria-label="关闭大图">✕</button>' +
        '<img class="manual-lightbox-img" src="" alt="" />' +
        '<div class="manual-lightbox-caption"></div>' +
      '</div>';

    document.body.appendChild(box);

    function closeBox() {
      box.classList.add('hidden');
    }

    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.classList.contains('manual-lightbox-close')) {
        closeBox();
      }
    });

    return box;
  }

  function openLightbox(src, caption) {
    var box = ensureLightbox();
    var img = box.querySelector('.manual-lightbox-img');
    var cap = box.querySelector('.manual-lightbox-caption');
    img.src = src;
    img.alt = caption || '操作手册截图';
    cap.textContent = caption || '';
    box.classList.remove('hidden');
  }

  function closeLightbox() {
    var box = document.getElementById('manual-lightbox');
    if (box && !box.classList.contains('hidden')) {
      box.classList.add('hidden');
      return true;
    }
    return false;
  }

  function mount(options) {
    var bodyEl = options && options.bodyEl;
    var tabsEl = options && options.tabsEl;
    var onToast = (options && options.onToast) || function () {};
    if (!bodyEl) return;

    if (!bodyEl.getAttribute('data-manual-mounted')) {
      bodyEl.innerHTML = buildManualBodyHtml();
      bodyEl.setAttribute('data-manual-mounted', '1');

      // 点击截图弹出高清放大预览；点击复制按钮复制分会场链接
      bodyEl.addEventListener('click', function (e) {
        var target = e.target;
        if (!target) return;

        var copyBtn = target.closest ? target.closest('.manual-copy-btn') : null;
        if (copyBtn) {
          var url = copyBtn.getAttribute('data-copy-url') || '';
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () {
              onToast('已复制分会场专属链接');
            }).catch(function () {
              onToast('请长按或手动复制链接');
            });
          } else {
            onToast('链接：' + url);
          }
          return;
        }

        if (target.tagName === 'IMG' && target.closest && target.closest('.manual-figure')) {
          var fig = target.closest('.manual-figure');
          var capEl = fig ? fig.querySelector('figcaption') : null;
          openLightbox(target.getAttribute('src'), capEl ? capEl.textContent : target.alt);
        }
      });
    }

    if (tabsEl && !tabsEl.getAttribute('data-tabs-bound')) {
      tabsEl.setAttribute('data-tabs-bound', '1');
      tabsEl.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-manual-filter]') : null;
        if (!btn) return;
        var filter = btn.getAttribute('data-manual-filter') || 'all';
        var allBtns = tabsEl.querySelectorAll('[data-manual-filter]');
        for (var i = 0; i < allBtns.length; i++) {
          allBtns[i].classList.toggle('active', allBtns[i] === btn);
        }
        var sections = bodyEl.querySelectorAll('[data-manual-section]');
        for (var j = 0; j < sections.length; j++) {
          var secName = sections[j].getAttribute('data-manual-section');
          var visible = filter === 'all' || secName === filter;
          sections[j].classList.toggle('hidden', !visible);
        }
        bodyEl.scrollTop = 0;
      });
    }
  }

  WPSPlane.Manual = {
    mount: mount,
    closeLightbox: closeLightbox
  };
})(window);
