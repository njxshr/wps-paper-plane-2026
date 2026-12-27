(function (global) {
  'use strict';

  var WPSPlane = (global.WPSPlane = global.WPSPlane || {});

  var VENUES = [
    {
      id: 'zhuhai',
      name: '个人业务·珠海主会场',
      shortName: '珠海主会场',
      city: '珠海',
      date: '12.18',
      status: 'completed',
      statusLabel: '已完成接力',
      color: '#2D7FF9'
    },
    {
      id: 'beijing',
      name: '政企业务·北京会场',
      shortName: '北京会场',
      city: '北京',
      date: '12.22',
      status: 'completed',
      statusLabel: '已完成接力',
      color: '#10B981'
    },
    {
      id: 'wuhan',
      name: 'WPS AI·武汉会场',
      shortName: '武汉会场',
      city: '武汉',
      date: '12.26',
      status: 'live',
      statusLabel: '火热进行中',
      color: '#8B5CF6'
    },
    {
      id: 'guangzhou',
      name: '协作与云·广州会场',
      shortName: '广州会场',
      city: '广州',
      date: '12.29',
      status: 'upcoming',
      statusLabel: '即将启航',
      color: '#FF5A36'
    },
    {
      id: 'overseas',
      name: '海外业务·跨时区会场',
      shortName: '海外会场',
      city: 'Global',
      date: '01.05',
      status: 'upcoming',
      statusLabel: '即将启航',
      color: '#38BDF8'
    },
    {
      id: 'platform',
      name: '职能大中台·收官会场',
      shortName: '大中台会场',
      city: '多地联动',
      date: '01.08',
      status: 'upcoming',
      statusLabel: '即将启航',
      color: '#F59E0B'
    }
  ];

  // 5 种不同折法与配色的立体纸飞机设计图，每种配备 5 个 3D 飞行视角帧（飞行中按曲线俯仰/压坡自动平滑切换）
  var AIRCRAFT_TYPES = [
    {
      id: 'blue',
      name: '蓝翼星光纸飞机',
      src: './assets/paper-planes/pp-blue-level.png',
      category: 'wish',
      color: '#2D7FF9',
      baseWidth: 74,
      frames: {
        level: './assets/paper-planes/pp-blue-level.png',
        climb: './assets/paper-planes/pp-blue-climb.png',
        dive: './assets/paper-planes/pp-blue-dive.png',
        bankTop: './assets/paper-planes/pp-blue-bank-top.png',
        bankBottom: './assets/paper-planes/pp-blue-bank-bottom.png'
      }
    },
    {
      id: 'green',
      name: '翠绿清风纸飞机',
      src: './assets/paper-planes/pp-green-level.png',
      category: 'meme',
      color: '#10B981',
      baseWidth: 76,
      frames: {
        level: './assets/paper-planes/pp-green-level.png',
        climb: './assets/paper-planes/pp-green-climb.png',
        dive: './assets/paper-planes/pp-green-dive.png',
        bankTop: './assets/paper-planes/pp-green-bank-top.png',
        bankBottom: './assets/paper-planes/pp-green-bank-bottom.png'
      }
    },
    {
      id: 'orange',
      name: '暖橙冲浪纸飞机',
      src: './assets/paper-planes/pp-orange-level.png',
      category: 'buddy',
      color: '#FF5A36',
      baseWidth: 74,
      frames: {
        level: './assets/paper-planes/pp-orange-level.png',
        climb: './assets/paper-planes/pp-orange-climb.png',
        dive: './assets/paper-planes/pp-orange-dive.png',
        bankTop: './assets/paper-planes/pp-orange-bank-top.png',
        bankBottom: './assets/paper-planes/pp-orange-bank-bottom.png'
      }
    },
    {
      id: 'purple',
      name: '灵犀星际纸飞机',
      src: './assets/paper-planes/pp-purple-level.png',
      category: 'lucky',
      color: '#8B5CF6',
      baseWidth: 76,
      frames: {
        level: './assets/paper-planes/pp-purple-level.png',
        climb: './assets/paper-planes/pp-purple-climb.png',
        dive: './assets/paper-planes/pp-purple-dive.png',
        bankTop: './assets/paper-planes/pp-purple-bank-top.png',
        bankBottom: './assets/paper-planes/pp-purple-bank-bottom.png'
      }
    },
    {
      id: 'gold',
      name: '香槟庆典纸飞机',
      src: './assets/paper-planes/pp-gold-level.png',
      category: 'wish',
      color: '#F59E0B',
      baseWidth: 76,
      frames: {
        level: './assets/paper-planes/pp-gold-level.png',
        climb: './assets/paper-planes/pp-gold-climb.png',
        dive: './assets/paper-planes/pp-gold-dive.png',
        bankTop: './assets/paper-planes/pp-gold-bank-top.png',
        bankBottom: './assets/paper-planes/pp-gold-bank-bottom.png'
      }
    }
  ];

  // 全部定制卡通插画配图（替代系统 emoji / icon）
  var SKY_BG = './assets/bg-aurora-night.jpg';

  var UI_ICONS = {
    brand: './assets/brand-logo.png',
    lottery: './assets/ui-lottery.png',
    cheers: './assets/ui-cheers.png',
    radar: './assets/ui-radar.png',
    routes: './assets/ui-routes.png',
    idea: './assets/ui-idea.png',
    poster: './assets/ui-poster.png',
    qr: './assets/ui-qr.png',
    dice: './assets/ui-dice.png',
    sound: './assets/ui-sound.png',
    sparkle: './assets/ui-sparkle.png',
    fullscreen: './assets/ui-fullscreen.png',
    reset: './assets/ui-reset.png'
  };

  var CATEGORIES = {
    wish: {
      id: 'wish',
      label: '祝福签',
      subLabel: 'WPS 文字 · 跨会场祝愿',
      aircraftId: 'blue',
      aircraftVariants: ['blue', 'gold'],
      img: './assets/paper-planes/pp-blue-level.png',
      color: '#2D7FF9',
      glow: 'rgba(45, 127, 249, 0.55)'
    },
    meme: {
      id: 'meme',
      label: '职场梗',
      subLabel: 'WPS 表格 · 办公人懂的',
      aircraftId: 'green',
      aircraftVariants: ['green'],
      img: './assets/paper-planes/pp-green-level.png',
      color: '#10B981',
      glow: 'rgba(16, 185, 129, 0.55)'
    },
    buddy: {
      id: 'buddy',
      label: '寻搭子',
      subLabel: 'WPS 演示 · 跨部门扩列',
      aircraftId: 'orange',
      aircraftVariants: ['orange'],
      img: './assets/paper-planes/pp-orange-level.png',
      color: '#FF5A36',
      glow: 'rgba(255, 90, 54, 0.55)'
    },
    lucky: {
      id: 'lucky',
      label: '锦鲤签',
      subLabel: '灵犀 AI · 2026 许愿',
      aircraftId: 'purple',
      aircraftVariants: ['purple', 'gold'],
      img: './assets/paper-planes/pp-purple-level.png',
      color: '#8B5CF6',
      glow: 'rgba(139, 92, 246, 0.55)'
    }
  };

  var INSPIRATIONS = {
    wish: [
      '从珠海情侣路的海风里放飞一架蓝翼小客机，祝北京和武汉的小伙伴 2026 需求一次过！',
      '虽然今年分头办年会，但按下 Ctrl+S 的默契永远在线，隔空跟大家碰个杯！',
      '愿 2026 的每一次发布都丝滑上线，服务器稳如泰山，头发越长越茂密！',
      '把今年最暖的一句祝福装进机舱，飞去下一场开年会的小伙伴手里～'
    ],
    meme: [
      '2026 最大愿望：再也不要收到《终版_v3_真的不改了_打死也不改.pptx》！',
      '感谢 WPS 自动保存救我狗命一百次，今天年会不写周报，只干杯！',
      '如果 2026 灵犀 AI 能帮我自动应付「这个表很简单我只要两分钟」，我就给它磕一个。',
      '别人跨年放烟花，办公人跨年祈祷多人协同编辑永远不冲突！'
    ],
    buddy: [
      '珠海园区寻找周末羽毛球搭子！北京/武汉来出差的同学随时欢迎约战～',
      '求一个懂做鬼畜 PPT 动画的大神组队，2026 年一起整点大活！',
      '大中台干饭小分队在线扩列，哪位同学知道各大园区最隐藏的奶茶神店？',
      '有没有正在研究 AI Agent 的跨事业部同学？截获这架飞机咱俩约杯咖啡！'
    ],
    lucky: [
      '接 2026 超级锦鲤！愿灵犀一闪灵感不断，年终奖和快乐一起到账！',
      '许愿 2026 年会抽中特等奖，也祝屏幕前抢到这架飞机的你今天手气爆棚！',
      '今年写的每一行代码、画的每一张图，都会变成 2026 闪闪发光的底气！',
      '向云端投喂一架星际许愿机：2026 身体健康、不加班、文档永不丢失！'
    ]
  };

  var NICKNAMES = [
    'Ctrl+S 守护神',
    '灵犀小飞侠',
    '排版不对齐会死星人',
    'VLOOKUP 狂魔',
    '珠海海风吹吹',
    '深夜修 PPT 战士',
    '云文档冲浪手',
    '咖啡续命架构师',
    '摸鱼划水锦鲤',
    '表格透视大师',
    '演示动画魔法师',
    '需求一次过代表',
    '早睡早起挑战者',
    '代码零 Bug 祈愿官',
    '跨部门扩列达人',
    '唐家湾追风少年'
  ];

  var SEED_PLANES = [
    {
      id: 'seed-01',
      author: '唐家湾追风少年',
      venueId: 'zhuhai',
      targetVenueId: 'beijing',
      category: 'wish',
      aircraftId: 'blue',
      message: '珠海今天阳光正好！先替大伙把海风折进纸飞机，飞去北京会场给政企的同学们暖暖场～',
      cheers: 18,
      createdAt: Date.now() - 1000 * 60 * 180
    },
    {
      id: 'seed-02',
      author: 'Ctrl+S 守护神',
      venueId: 'zhuhai',
      targetVenueId: 'all',
      category: 'meme',
      aircraftId: 'green',
      message: '2026 年最大心愿：世界上不再出现《最终版_确认版_真的最后一版.docx》！',
      cheers: 32,
      createdAt: Date.now() - 1000 * 60 * 165
    },
    {
      id: 'seed-03',
      author: 'VLOOKUP 狂魔',
      venueId: 'beijing',
      targetVenueId: 'wuhan',
      category: 'wish',
      aircraftId: 'gold',
      message: '北京刚飘过小雪，收到珠海的太阳啦！隔空给武汉研发的同学们满上，今晚别加班只干杯！',
      cheers: 24,
      createdAt: Date.now() - 1000 * 60 * 140
    },
    {
      id: 'seed-04',
      author: '深夜修 PPT 战士',
      venueId: 'beijing',
      targetVenueId: 'all',
      category: 'meme',
      aircraftId: 'green',
      message: '以前改十遍目录要掉半把头发，现在交给 WPS AI 一键生成大纲，发际线终于守住了！',
      cheers: 27,
      createdAt: Date.now() - 1000 * 60 * 125
    },
    {
      id: 'seed-05',
      author: '灵犀小飞侠',
      venueId: 'wuhan',
      targetVenueId: 'guangzhou',
      category: 'lucky',
      aircraftId: 'purple',
      message: '武汉会场正在热火朝天！折一只紫色灵犀星际纸飞机，愿广州场的伙伴 2026 灵感大爆发！',
      cheers: 19,
      createdAt: Date.now() - 1000 * 60 * 110
    },
    {
      id: 'seed-06',
      author: '代码零 Bug 祈愿官',
      venueId: 'wuhan',
      targetVenueId: 'all',
      category: 'meme',
      aircraftId: 'green',
      message: '今天小年会立个 Flag：线上零 P0，周报让 AI 写，剩下的时间全部用来认真生活！',
      cheers: 35,
      createdAt: Date.now() - 1000 * 60 * 95
    },
    {
      id: 'seed-07',
      author: '云文档冲浪手',
      venueId: 'guangzhou',
      targetVenueId: 'zhuhai',
      category: 'buddy',
      aircraftId: 'orange',
      message: '广州协作团队提前探头！谁周末去珠海情侣路骑车？截获这架纸飞机咱组个跨城车队！',
      cheers: 15,
      createdAt: Date.now() - 1000 * 60 * 80
    },
    {
      id: 'seed-08',
      author: '排版不对齐会死星人',
      venueId: 'overseas',
      targetVenueId: 'all',
      category: 'wish',
      aircraftId: 'blue',
      message: '虽然存在时差，但纸飞机的航线没有边界！海外业务的小伙伴提前祝大家 2026 大展宏图！',
      cheers: 29,
      createdAt: Date.now() - 1000 * 60 * 68
    },
    {
      id: 'seed-09',
      author: '咖啡续命架构师',
      venueId: 'platform',
      targetVenueId: 'wuhan',
      category: 'wish',
      aircraftId: 'gold',
      message: '大中台发来跨时空贺电：不管哪个事业部先吃席，记得拍美食馋馋还没开年会的我们！',
      cheers: 21,
      createdAt: Date.now() - 1000 * 60 * 54
    },
    {
      id: 'seed-10',
      author: '表格透视大师',
      venueId: 'zhuhai',
      targetVenueId: 'platform',
      category: 'meme',
      aircraftId: 'green',
      message: '如果有人问我年终总结写了啥，我会说：都在数据透视表里，请自行切片筛选！',
      cheers: 22,
      createdAt: Date.now() - 1000 * 60 * 44
    },
    {
      id: 'seed-11',
      author: '演示动画魔法师',
      venueId: 'beijing',
      targetVenueId: 'overseas',
      category: 'buddy',
      aircraftId: 'orange',
      message: '想认识海外业务做设计的小伙伴！一起聊聊多语言排版和跨文化产品创意～',
      cheers: 13,
      createdAt: Date.now() - 1000 * 60 * 35
    },
    {
      id: 'seed-12',
      author: '摸鱼划水锦鲤',
      venueId: 'wuhan',
      targetVenueId: 'all',
      category: 'lucky',
      aircraftId: 'purple',
      message: '接住这架纸飞机的人：2026 年会抽中大礼、体检全绿灯、奶茶永远第二杯半价！',
      cheers: 41,
      createdAt: Date.now() - 1000 * 60 * 24
    },
    {
      id: 'seed-13',
      author: '早睡早起挑战者',
      venueId: 'guangzhou',
      targetVenueId: 'beijing',
      category: 'wish',
      aircraftId: 'gold',
      message: '向北京的战友隔空敬一杯热茶，过去一年跨部门联调辛苦了，新的一年继续并肩冲！',
      cheers: 17,
      createdAt: Date.now() - 1000 * 60 * 16
    },
    {
      id: 'seed-14',
      author: '跨部门扩列达人',
      venueId: 'platform',
      targetVenueId: 'zhuhai',
      category: 'buddy',
      aircraftId: 'orange',
      message: '刚入职三个月的新人报道！好想看看传说中珠海海景工位长什么样，求带逛园区～',
      cheers: 14,
      createdAt: Date.now() - 1000 * 60 * 10
    },
    {
      id: 'seed-15',
      author: '需求一次过代表',
      venueId: 'overseas',
      targetVenueId: 'wuhan',
      category: 'lucky',
      aircraftId: 'gold',
      message: '从另一片星空飞回来的庆典纸飞机！祝武汉现场的大家今晚欧气爆棚，大奖拿到手软！',
      cheers: 20,
      createdAt: Date.now() - 1000 * 60 * 5
    },
    {
      id: 'seed-16',
      author: '珠海海风吹吹',
      venueId: 'zhuhai',
      targetVenueId: 'all',
      category: 'wish',
      aircraftId: 'blue',
      message: '愿所有金山办公人：无论身处哪座城市、哪场小年会，此刻抬头都有同一片星光！',
      cheers: 38,
      createdAt: Date.now() - 1000 * 60 * 2
    }
  ];

  function hashString(str) {
    var h = 0;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function getVenueById(id) {
    for (var i = 0; i < VENUES.length; i++) {
      if (VENUES[i].id === id) return VENUES[i];
    }
    return VENUES[0];
  }

  function getCategoryById(id) {
    return CATEGORIES[id] || CATEGORIES.wish;
  }

  function getAircraftById(id) {
    // 兼容旧版缓存的 cartoon aircraft id（如 blue-jet -> blue）
    var mappedId = String(id || '').split('-')[0];
    for (var i = 0; i < AIRCRAFT_TYPES.length; i++) {
      if (AIRCRAFT_TYPES[i].id === id || AIRCRAFT_TYPES[i].id === mappedId) {
        return AIRCRAFT_TYPES[i];
      }
    }
    return AIRCRAFT_TYPES[0];
  }

  function getAircraftForPlane(plane) {
    if (plane && plane.aircraftId) {
      return getAircraftById(plane.aircraftId);
    }
    var cat = getCategoryById(plane ? plane.category : 'wish');
    var variants = cat.aircraftVariants || [cat.aircraftId || 'blue'];
    var idx = hashString(plane ? plane.id : '') % variants.length;
    return getAircraftById(variants[idx]);
  }

  // 共享图片资源预加载缓存，供 Canvas 动画与纪念海报同步绘制
  var imageCache = {};
  function preloadImage(src) {
    if (!src) return null;
    if (imageCache[src]) return imageCache[src];
    var img = new global.Image();
    img.decoding = 'async';
    img.src = src;
    imageCache[src] = img;
    return img;
  }

  function preloadAllAssets() {
    preloadImage(SKY_BG);
    for (var i = 0; i < AIRCRAFT_TYPES.length; i++) {
      var ac = AIRCRAFT_TYPES[i];
      preloadImage(ac.src);
      if (ac.frames) {
        for (var fk in ac.frames) {
          if (Object.prototype.hasOwnProperty.call(ac.frames, fk)) {
            preloadImage(ac.frames[fk]);
          }
        }
      }
    }
    for (var k in UI_ICONS) {
      if (Object.prototype.hasOwnProperty.call(UI_ICONS, k)) {
        preloadImage(UI_ICONS[k]);
      }
    }
  }

  function getLoadedImage(src) {
    var img = preloadImage(src);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  preloadAllAssets();

  WPSPlane.DATA = {
    VENUES: VENUES,
    AIRCRAFT_TYPES: AIRCRAFT_TYPES,
    SKY_BG: SKY_BG,
    UI_ICONS: UI_ICONS,
    CATEGORIES: CATEGORIES,
    INSPIRATIONS: INSPIRATIONS,
    NICKNAMES: NICKNAMES,
    SEED_PLANES: SEED_PLANES,
    getVenueById: getVenueById,
    getCategoryById: getCategoryById,
    getAircraftById: getAircraftById,
    getAircraftForPlane: getAircraftForPlane
  };

  WPSPlane.Assets = {
    preloadImage: preloadImage,
    preloadAllAssets: preloadAllAssets,
    getLoadedImage: getLoadedImage
  };
})(window);
