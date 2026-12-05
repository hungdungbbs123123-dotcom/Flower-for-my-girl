/* Global configuration: flower types, colour palettes, music tracks, limits, and defaults. */
(function (global) {
  'use strict';

  var PAL = [
    ['#ff8fb0', '#d6386d'],
    ['#ff6b7a', '#b01f3f'],
    ['#ffbb94', '#ee6f55'],
    ['#d6b3ff', '#8450d0'],
    ['#ffffff', '#ecd8e4'],
    ['#ffe680', '#f0a920'],
    ['#a8d4ff', '#4a84d6']
  ];

  var PAL_NAMES = [
    'Hồng phấn',
    'Đỏ nhung',
    'Cam đào',
    'Tím mộng mơ',
    'Trắng ngà',
    'Vàng nắng',
    'Xanh trời'
  ];

  /* Stable flower type registry; emoji: null means a mini canvas icon is rendered. */
  var TYPES = [
    { id: 'rose', name: 'Hồng', emoji: '🌹', defaultColor: 0, meaning: 'Tình yêu nồng nàn, dịu dàng và sự trân trọng.' },
    { id: 'tulip', name: 'Tulip', emoji: '🌷', defaultColor: 2, meaning: 'Lời tỏ bày chân thành và niềm vui ấm áp.' },
    { id: 'daisy', name: 'Cúc', emoji: '🌼', defaultColor: 4, meaning: 'Sự ngây thơ, bình yên và lòng tin yêu.' },
    { id: 'lily', name: 'Lily', emoji: '🪷', defaultColor: 3, meaning: 'Vẻ đẹp thanh khiết và lời chúc hạnh phúc vẹn tròn.' },
    { id: 'sunflower', name: 'Hướng dương', emoji: '🌻', defaultColor: 5, meaning: 'Luôn hướng về phía ánh sáng và nụ cười của bạn.' },
    { id: 'peony', name: 'Mẫu đơn', emoji: null, defaultColor: 0, meaning: 'Sự dịu dàng, may mắn và tình cảm sâu sắc.' },
    { id: 'cherry_blossom', name: 'Anh đào', emoji: '🌸', defaultColor: 0, meaning: 'Khoảnh khắc thanh xuân tươi đẹp và rung động đầu mùa.' },
    { id: 'carnation', name: 'Cẩm chướng', emoji: null, defaultColor: 1, meaning: 'Sự biết ơn, ngưỡng mộ và tình cảm bền lâu.' },
    { id: 'hydrangea', name: 'Cẩm tú cầu', emoji: null, defaultColor: 6, meaning: 'Lời cảm ơn chân thành và sự thấu hiểu.' },
    { id: 'lavender', name: 'Oải hương', emoji: null, defaultColor: 3, meaning: 'Sự bình an, thủy chung và dịu êm trong tâm hồn.' },
    { id: 'babys_breath', name: 'Hoa bi', emoji: null, defaultColor: 4, meaning: 'Những điều nhỏ bé thuần khiết nhưng mãi ở bên bạn.' }
  ];

  /* Wrapping paper styles. `tex` picks the texture painted in flowers.js; `pat` is the pattern colour.
     Keep existing ids stable: they are stored inside links that were already sent. */
  var WRAPS = [
    { id: 'kraft', name: 'Kraft ấm', c1: '#f1d4ae', c2: '#d3a674', line: 'rgba(120,70,30,.25)', hi: 'rgba(255,255,255,.22)', tex: 'kraft' },
    { id: 'blush', name: 'Hồng phấn (giấy lụa)', c1: '#ffe0eb', c2: '#f2adc6', line: 'rgba(180,65,105,.22)', hi: 'rgba(255,255,255,.32)', tex: 'tissue' },
    { id: 'cream', name: 'Trắng kem', c1: '#fffdf8', c2: '#e9dcc9', line: 'rgba(145,115,85,.22)', hi: 'rgba(255,255,255,.4)', tex: 'matte' },
    { id: 'noir', name: 'Đen sang trọng', c1: '#42394a', c2: '#1f1a24', line: 'rgba(255,255,255,.16)', hi: 'rgba(255,255,255,.09)', tex: 'matte' },
    { id: 'sage', name: 'Xanh lá dịu', c1: '#deeedc', c2: '#a6cca2', line: 'rgba(55,105,65,.22)', hi: 'rgba(255,255,255,.26)', tex: 'matte' },
    { id: 'lilac', name: 'Tím mộng (giấy lụa)', c1: '#efe0ff', c2: '#c5a2ef', line: 'rgba(105,60,165,.22)', hi: 'rgba(255,255,255,.28)', tex: 'tissue' },
    { id: 'news', name: 'Giấy báo cũ', c1: '#f1ead8', c2: '#d9cfb6', line: 'rgba(60,50,35,.25)', hi: 'rgba(255,255,255,.18)', tex: 'news' },
    { id: 'polka', name: 'Chấm bi hồng', c1: '#fff1f4', c2: '#ffd9e3', pat: '#e0577d', line: 'rgba(180,65,105,.2)', hi: 'rgba(255,255,255,.35)', tex: 'dots' },
    { id: 'stripe', name: 'Sọc xanh', c1: '#ffffff', c2: '#eef3fb', pat: '#86aedc', line: 'rgba(70,100,150,.2)', hi: 'rgba(255,255,255,.4)', tex: 'stripes' },
    { id: 'gingham', name: 'Caro đỏ', c1: '#fffafa', c2: '#fff0f0', pat: '#d6386d', line: 'rgba(160,40,70,.2)', hi: 'rgba(255,255,255,.35)', tex: 'check' },
    { id: 'floral', name: 'Hoa nhí', c1: '#fff8f0', c2: '#f6e4d8', pat: '#e8789a', line: 'rgba(160,90,90,.2)', hi: 'rgba(255,255,255,.35)', tex: 'floral' },
    { id: 'hearts', name: 'Trái tim', c1: '#ffe6ee', c2: '#ffc4d6', pat: '#d6386d', line: 'rgba(180,50,90,.22)', hi: 'rgba(255,255,255,.32)', tex: 'hearts' },
    { id: 'lace', name: 'Ren trắng', c1: '#fffdfb', c2: '#f1e8e0', pat: 'rgba(176,132,122,.85)', line: 'rgba(150,110,100,.22)', hi: 'rgba(255,255,255,.45)', tex: 'lace' },
    { id: 'linen', name: 'Vải lanh', c1: '#ebe0ca', c2: '#cdbd9f', line: 'rgba(110,90,60,.25)', hi: 'rgba(255,255,255,.2)', tex: 'linen' },
    { id: 'mint', name: 'Giấy lụa bạc hà', c1: '#e2f6ee', c2: '#b7e3d2', line: 'rgba(50,120,95,.2)', hi: 'rgba(255,255,255,.3)', tex: 'tissue' },
    { id: 'satin', name: 'Lụa satin hồng', c1: '#f9cddb', c2: '#dd7f9f', line: 'rgba(150,40,80,.2)', hi: 'rgba(255,255,255,.3)', tex: 'satin' },
    { id: 'velvet', name: 'Nhung đỏ rượu', c1: '#92213a', c2: '#5a1021', line: 'rgba(255,200,210,.16)', hi: 'rgba(255,255,255,.1)', tex: 'velvet' },
    { id: 'foil', name: 'Nhũ vàng', c1: '#f8dc82', c2: '#c4902a', line: 'rgba(110,70,10,.28)', hi: 'rgba(255,255,255,.3)', tex: 'foil' }
  ];

  /* Ribbon palettes. */
  var RIBBONS = [
    { id: 'rose', name: 'Hồng đào', band: '#e0577d', bow: '#d6386d', knot: '#b01f3f' },
    { id: 'gold', name: 'Vàng đồng', band: '#f0c050', bow: '#d69b24', knot: '#a67010' },
    { id: 'wine', name: 'Đỏ rượu', band: '#c8374b', bow: '#9b1c2e', knot: '#6e0f1d' },
    { id: 'cream', name: 'Kem ngà', band: '#fff4df', bow: '#e4cfb0', knot: '#c2a782' },
    { id: 'lavender', name: 'Tím oải hương', band: '#a87ee6', bow: '#8450d0', knot: '#5e2fa8' },
    { id: 'sky', name: 'Xanh trời', band: '#6ca8f0', bow: '#427cd0', knot: '#2b589e' }
  ];

  /* Decorative foliage & ambient particle accents. */
  var ACCENTS = [
    { id: 'none', name: 'Tối giản', icon: '✨' },
    { id: 'eucalyptus', name: 'Lá bạc', icon: '🌿' },
    { id: 'ferns', name: 'Lá điểm', icon: '🍃' },
    { id: 'glow', name: 'Đom đóm & Tim', icon: '💫' },
    { id: 'full', name: 'Đầy đủ', icon: '💐' }
  ];

  /* Music tracks: Web Audio API procedural synthesis by default; optional src for MP3 in assets/music/. */
  var TRACKS = [
    { id: 'none', name: 'Không nhạc', icon: '🔇', src: null },
    { id: 'piano', name: 'Piano dịu êm', icon: '🎹', src: null },
    { id: 'musicbox', name: 'Hộp nhạc', icon: '🎶', src: null },
    { id: 'acoustic', name: 'Guitar mộc', icon: '🎸', src: null },
    { id: 'night', name: 'Đêm tĩnh lặng', icon: '🌙', src: null },
    { id: 'custom', name: 'Nhạc ngoài (URL)', icon: '🔗', src: null }
  ];

  var LIMITS = {
    MAX_FLOWERS: 40,
    MAX_NAME_LEN: 60,
    MAX_MSG_LEN: 1000,
    MAX_QUESTION_LEN: 120,
    MAX_PASS_LEN: 60,
    MAX_AUDIO_URL_LEN: 500,
    DRAG_FX_MIN: -0.44,
    DRAG_FX_MAX: 0.44,
    DRAG_FY_MIN: -0.36,
    DRAG_FY_MAX: 0.24,
    SHARE_FX_ABS_MAX: 1.5,
    SHARE_FY_ABS_MAX: 1.5,
    SHRINK_MIN: 0.3,
    SHRINK_MAX: 1.5,
    SIZE_MIN: 0.5,
    SIZE_MAX: 2.0,
    ROT_ABS_MAX: 6.3,
    BEND_ABS_MAX: 3.0
  };

  var DEFAULT_LETTER = {
    to: 'bạn',
    from: 'Một người bạn luôn nghĩ đến bạn',
    msg: 'Chúc bạn mỗi ngày đều nhẹ nhàng như cánh hoa đầu mùa: bình yên khi mở mắt, vui khi bước đi và ấm áp khi trở về.\nMong những điều bạn đang cố gắng sẽ nở hoa đúng lúc. Và nếu có lúc thấy mệt, hãy nhớ rằng luôn có người đang mỉm cười khi nghĩ về bạn. 🌷'
  };

  var DEFAULT_BOUQUET = [
    ['rose', 0],
    ['tulip', 2],
    ['daisy', 4],
    ['lily', 3],
    ['rose', 1],
    ['sunflower', 5],
    ['daisy', 4],
    ['tulip', 0],
    ['rose', 2]
  ];

  var TYPE_MAP = Object.create(null);
  TYPES.forEach(function (t) {
    TYPE_MAP[t.id] = t;
  });

  var WRAP_MAP = Object.create(null);
  WRAPS.forEach(function (w) {
    WRAP_MAP[w.id] = w;
  });

  var RIBBON_MAP = Object.create(null);
  RIBBONS.forEach(function (r) {
    RIBBON_MAP[r.id] = r;
  });

  var ACCENT_MAP = Object.create(null);
  ACCENTS.forEach(function (a) {
    ACCENT_MAP[a.id] = a;
  });

  var TRACK_MAP = Object.create(null);
  TRACKS.forEach(function (tr) {
    TRACK_MAP[tr.id] = tr;
  });

  global.BQ_CONFIG = {
    PAL: PAL,
    PAL_NAMES: PAL_NAMES,
    TYPES: TYPES,
    TYPE_MAP: TYPE_MAP,
    WRAPS: WRAPS,
    WRAP_MAP: WRAP_MAP,
    RIBBONS: RIBBONS,
    RIBBON_MAP: RIBBON_MAP,
    ACCENTS: ACCENTS,
    ACCENT_MAP: ACCENT_MAP,
    TRACKS: TRACKS,
    TRACK_MAP: TRACK_MAP,
    LIMITS: LIMITS,
    DEFAULT_LETTER: DEFAULT_LETTER,
    DEFAULT_BOUQUET: DEFAULT_BOUQUET,
    STORAGE_KEY: 'bq_draft_v2',
    LEGACY_STORAGE_KEY: 'bq'
  };
})(window);