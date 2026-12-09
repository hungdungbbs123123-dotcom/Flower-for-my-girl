/* Global configuration: Christmas tree styles, light modes, ornament types, slots, palettes, tracks, and limits. */
(function (global) {
  'use strict';

  /* 8 jewel-toned festive ornament palettes: [luminous mid-light, deep rich shadow]. */
  var PAL = [
    ['#d9384a', '#780f1e'],
    ['#f2cf78', '#9e6b14'],
    ['#eef2f7', '#7b889b'],
    ['#5b9be0', '#1a427d'],
    ['#e58aa9', '#9c345a'],
    ['#47a36d', '#175230'],
    ['#a77ce0', '#4d2682'],
    ['#fbf7ef', '#bfb3a3']
  ];

  var PAL_NAMES = [
    'Đỏ nhung',
    'Vàng ánh kim',
    'Bạc ánh trăng',
    'Xanh dương',
    'Hồng phấn',
    'Xanh thông',
    'Tím mộng',
    'Trắng ngọc'
  ];

  /* Tree visual themes (stored in payload as `tr`). */
  var TREES = [
    {
      id: 'pine',
      name: 'Thông xanh',
      icon: '🎄',
      tiers: ['#2b6b45', '#133b23'],
      core: '#091f12',
      tip: '#468c5e',
      frost: 0.14,
      trunk: ['#6c4329', '#382012'],
      glow: 'rgba(255, 206, 114, 0.26)'
    },
    {
      id: 'snowy',
      name: 'Phủ tuyết',
      icon: '❄️',
      tiers: ['#2d6b52', '#153b2d'],
      core: '#0a2119',
      tip: '#4b8f74',
      frost: 0.78,
      trunk: ['#66432e', '#362115'],
      glow: 'rgba(195, 232, 255, 0.28)'
    },
    {
      id: 'pastel',
      name: 'Trắng tuyết',
      icon: '🤍',
      tiers: ['#f2edf4', '#bfb2c8'],
      core: '#8b7d96',
      tip: '#ffffff',
      frost: 0.62,
      trunk: ['#87695c', '#543c33'],
      glow: 'rgba(255, 218, 234, 0.30)'
    }
  ];

  /* Fairy light modes (stored in payload as `lt`). */
  var LIGHTS = [
    { id: 'warm', name: 'Vàng ấm', icon: '✨', colors: ['#ffe28a', '#ffbe4f', '#fff3c4'] },
    { id: 'multi', name: 'Nhiều màu', icon: '🌈', colors: ['#ff6b7a', '#ffe074', '#6ee0a6', '#72c4ff', '#e49cff'] },
    { id: 'cool', name: 'Trắng lạnh', icon: '💎', colors: ['#ffffff', '#cce8ff', '#a8d5ff'] },
    { id: 'off', name: 'Tắt đèn', icon: '🌙', colors: [] }
  ];

  /* Ornament types (stored in payload `o` entries as [type, colorIndex, slotIndex, scale, note?]). */
  var ORNAMENTS = [
    { id: 'ball', name: 'Bóng tròn', defaultColor: 0, baseOnly: false },
    { id: 'photo', name: 'Khung ảnh', defaultColor: 7, baseOnly: false },
    { id: 'bell', name: 'Chuông vàng', defaultColor: 1, baseOnly: false },
    { id: 'candy', name: 'Kẹo gậy', defaultColor: 0, baseOnly: false },
    { id: 'heart', name: 'Trái tim', defaultColor: 4, baseOnly: false },
    { id: 'star_small', name: 'Sao nhỏ', defaultColor: 1, baseOnly: false },
    { id: 'gift', name: 'Hộp quà', defaultColor: 0, baseOnly: true }
  ];

  /*
   * Fixed anchor slots normalized to tree scale `S`, relative to tree center (cx, cy).
   * Tree star sits around (0, -0.49), canopy spans roughly y = -0.40 .. +0.26,
   * and base snow mound sits around y = +0.34 .. +0.41.
   * Indices 0..29: canopy slots (for hanging ornaments).
   * Indices 30..35: base slots under the tree (for gift boxes only).
   */
  var CANOPY_SLOTS = [
    /* Tier 1 (top) */
    { fx: -0.055, fy: -0.335 },
    { fx: 0.06, fy: -0.315 },
    { fx: 0.0, fy: -0.26 },
    /* Tier 2 */
    { fx: -0.11, fy: -0.22 },
    { fx: 0.115, fy: -0.205 },
    { fx: -0.045, fy: -0.165 },
    { fx: 0.055, fy: -0.155 },
    { fx: -0.155, fy: -0.13 },
    { fx: 0.16, fy: -0.12 },
    /* Tier 3 */
    { fx: -0.095, fy: -0.085 },
    { fx: 0.005, fy: -0.075 },
    { fx: 0.105, fy: -0.07 },
    { fx: -0.205, fy: -0.045 },
    { fx: 0.21, fy: -0.035 },
    { fx: -0.135, fy: 0.005 },
    { fx: -0.035, fy: 0.015 },
    { fx: 0.065, fy: 0.015 },
    { fx: 0.155, fy: 0.025 },
    /* Tier 4 */
    { fx: -0.255, fy: 0.055 },
    { fx: 0.255, fy: 0.065 },
    { fx: -0.175, fy: 0.095 },
    { fx: -0.075, fy: 0.105 },
    { fx: 0.025, fy: 0.105 },
    { fx: 0.125, fy: 0.11 },
    { fx: 0.215, fy: 0.12 },
    /* Tier 5 (lower skirt) */
    { fx: -0.285, fy: 0.175 },
    { fx: -0.155, fy: 0.19 },
    { fx: -0.03, fy: 0.20 },
    { fx: 0.10, fy: 0.195 },
    { fx: 0.245, fy: 0.185 }
  ];

  var BASE_SLOTS = [
    { fx: -0.245, fy: 0.365 },
    { fx: -0.145, fy: 0.39 },
    { fx: -0.055, fy: 0.375 },
    { fx: 0.06, fy: 0.38 },
    { fx: 0.155, fy: 0.392 },
    { fx: 0.25, fy: 0.368 }
  ];

  var CANOPY_COUNT = CANOPY_SLOTS.length; /* 30 */
  var TOTAL_SLOTS = CANOPY_SLOTS.length + BASE_SLOTS.length; /* 36 */

  function getSlotCoords(slotIdx) {
    if (slotIdx >= 0 && slotIdx < CANOPY_COUNT) {
      return CANOPY_SLOTS[slotIdx];
    }
    if (slotIdx >= CANOPY_COUNT && slotIdx < TOTAL_SLOTS) {
      return BASE_SLOTS[slotIdx - CANOPY_COUNT];
    }
    return null;
  }

  /* Music tracks: Web Audio API Christmas melodies + optional external URL. */
  var TRACKS = [
    { id: 'none', name: 'Không nhạc', icon: '🔇', src: null },
    { id: 'xmas_jingle', name: 'Jingle Bells', icon: '🔔', src: null },
    { id: 'xmas_silent', name: 'Đêm Thánh Vô Cùng', icon: '🕯️', src: null },
    { id: 'xmas_wish', name: 'Giáng Sinh An Lành', icon: '🎄', src: null },
    { id: 'xmas_bells', name: 'Chuông Ngân Vang', icon: '🎶', src: null },
    { id: 'custom', name: 'Nhạc ngoài (URL)', icon: '🔗', src: null }
  ];

  var LIMITS = {
    MAX_ORNAMENTS: 24,
    MAX_PHOTO_NOTES: 5,
    MAX_NOTE_LEN: 300,
    MAX_NOTE_IMG_LEN: 500,
    MAX_NAME_LEN: 60,
    MAX_MSG_LEN: 1000,
    MAX_QUESTION_LEN: 120,
    MAX_PASS_LEN: 60,
    MAX_AUDIO_URL_LEN: 500,
    SCALE_MIN: 0.7,
    SCALE_MAX: 1.4
  };

  var DEFAULT_LETTER = {
    to: 'bạn',
    from: 'Người luôn nhớ đến bạn mùa đông này',
    msg: 'Giáng sinh này, chúc bạn luôn ấm áp dù ngoài kia trời có trở gió.\nCảm ơn bạn vì đã là một phần dịu dàng của năm nay — mong mọi điều bình yên và những giấc mơ nhỏ nhất của bạn đều sáng lên như ánh đèn trên cây thông tối nay. 🎄✨'
  };

  /* Default starter tree: 10 ornaments (balls, bells, candy, heart, star, photo note, 2 gifts). */
  var DEFAULT_ORNAMENTS = [
    ['star_small', 1, 2, 1.0],
    ['ball', 0, 5, 1.05, { t: 'Chúc bạn một mùa Giáng sinh thật bình yên và ấm áp nhé! ❄️' }],
    ['bell', 1, 6, 1.0],
    ['photo', 7, 10, 1.08, { t: 'Khoảnh khắc đáng nhớ của tụi mình (bạn có thể gắn thêm ảnh riêng vào khung này).' }],
    ['candy', 0, 14, 1.0],
    ['heart', 4, 17, 1.0, { t: 'Cảm ơn vì đã luôn ở bên và lắng nghe mình thật nhiều. 💗' }],
    ['ball', 3, 21, 1.0],
    ['ball', 1, 23, 1.0],
    ['gift', 0, 31, 1.0, { t: 'Quà đặc biệt: 1 ly cacao nóng hoặc 1 bữa tối tự chọn bất kỳ lúc nào bạn muốn! 🎁' }],
    ['gift', 5, 34, 1.0]
  ];

  var TYPE_MAP = Object.create(null);
  ORNAMENTS.forEach(function (o) {
    TYPE_MAP[o.id] = o;
  });

  var TREE_MAP = Object.create(null);
  TREES.forEach(function (tr) {
    TREE_MAP[tr.id] = tr;
  });

  var LIGHT_MAP = Object.create(null);
  LIGHTS.forEach(function (lt) {
    LIGHT_MAP[lt.id] = lt;
  });

  var TRACK_MAP = Object.create(null);
  TRACKS.forEach(function (t) {
    TRACK_MAP[t.id] = t;
  });

  global.XT_CONFIG = {
    PAL: PAL,
    PAL_NAMES: PAL_NAMES,
    TREES: TREES,
    TREE_MAP: TREE_MAP,
    LIGHTS: LIGHTS,
    LIGHT_MAP: LIGHT_MAP,
    ORNAMENTS: ORNAMENTS,
    TYPE_MAP: TYPE_MAP,
    CANOPY_SLOTS: CANOPY_SLOTS,
    BASE_SLOTS: BASE_SLOTS,
    CANOPY_COUNT: CANOPY_COUNT,
    TOTAL_SLOTS: TOTAL_SLOTS,
    getSlotCoords: getSlotCoords,
    TRACKS: TRACKS,
    TRACK_MAP: TRACK_MAP,
    LIMITS: LIMITS,
    DEFAULT_LETTER: DEFAULT_LETTER,
    DEFAULT_ORNAMENTS: DEFAULT_ORNAMENTS,
    STORAGE_KEY: 'xt_tree_draft_v3'
  };
})(window);
