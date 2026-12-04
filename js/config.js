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
    { id: 'rose', name: 'Hồng', emoji: '🌹', defaultColor: 0 },
    { id: 'tulip', name: 'Tulip', emoji: '🌷', defaultColor: 2 },
    { id: 'daisy', name: 'Cúc', emoji: '🌼', defaultColor: 4 },
    { id: 'lily', name: 'Lily', emoji: '🪷', defaultColor: 3 },
    { id: 'sunflower', name: 'Hướng dương', emoji: '🌻', defaultColor: 5 },
    { id: 'peony', name: 'Mẫu đơn', emoji: null, defaultColor: 0 },
    { id: 'cherry_blossom', name: 'Anh đào', emoji: '🌸', defaultColor: 0 },
    { id: 'carnation', name: 'Cẩm chướng', emoji: null, defaultColor: 1 },
    { id: 'hydrangea', name: 'Cẩm tú cầu', emoji: null, defaultColor: 6 },
    { id: 'lavender', name: 'Oải hương', emoji: null, defaultColor: 3 },
    { id: 'babys_breath', name: 'Hoa bi', emoji: null, defaultColor: 4 }
  ];

  /* Music tracks: Web Audio API procedural synthesis by default; optional src for MP3 in assets/music/. */
  var TRACKS = [
    { id: 'none', name: 'Không nhạc', icon: '🔇', src: null },
    { id: 'piano', name: 'Piano dịu êm', icon: '🎹', src: null },
    { id: 'musicbox', name: 'Hộp nhạc', icon: '🎶', src: null },
    { id: 'acoustic', name: 'Guitar mộc', icon: '🎸', src: null },
    { id: 'night', name: 'Đêm tĩnh lặng', icon: '🌙', src: null }
  ];

  var LIMITS = {
    MAX_FLOWERS: 40,
    MAX_NAME_LEN: 60,
    MAX_MSG_LEN: 1000,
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

  var TRACK_MAP = Object.create(null);
  TRACKS.forEach(function (tr) {
    TRACK_MAP[tr.id] = tr;
  });

  global.BQ_CONFIG = {
    PAL: PAL,
    PAL_NAMES: PAL_NAMES,
    TYPES: TYPES,
    TYPE_MAP: TYPE_MAP,
    TRACKS: TRACKS,
    TRACK_MAP: TRACK_MAP,
    LIMITS: LIMITS,
    DEFAULT_LETTER: DEFAULT_LETTER,
    DEFAULT_BOUQUET: DEFAULT_BOUQUET,
    STORAGE_KEY: 'bq_draft_v2',
    LEGACY_STORAGE_KEY: 'bq'
  };
})(window);
