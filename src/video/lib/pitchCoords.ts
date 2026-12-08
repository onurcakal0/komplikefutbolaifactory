/** Dikey saha SVG boyutu (68x105 m x 10). Hücum yönü yukarı. */
export const PITCH_W = 680;
export const PITCH_H = 1050;

/** Yatay veri koordinatı (x: uzunluk 0-100 hücuma doğru, y: genişlik 0-100) → dikey SVG. */
export const dataToSvg = (x: number, y: number) => ({
  px: (y / 100) * PITCH_W,
  py: ((100 - x) / 100) * PITCH_H,
});

/** Yüzde (0-100) → SVG. Diziliş için doğrudan ekran yüzdesi kullanılır. */
export const pctToSvg = (xp: number, yp: number) => ({
  px: (xp / 100) * PITCH_W,
  py: (yp / 100) * PITCH_H,
});
