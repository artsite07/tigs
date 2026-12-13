// Layar pembuka iOS (public/splash). Daftar ukuran harus sama dengan scripts/buat-ikon.py.
const LAYAR = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [393, 852, 3],
  [402, 874, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3], [420, 912, 3], [744, 1133, 2], [768, 1024, 2], [810, 1080, 2],
  [820, 1180, 2], [834, 1112, 2], [834, 1194, 2], [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2],
];

export const SPLASH = LAYAR.map(([w, h, r]) => ({
  url: `/splash/${w}x${h}@${r}.png`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
}));
