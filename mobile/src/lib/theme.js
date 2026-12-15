// Light theme in the style of Pakistani utility apps (M-Tag / One Network): white cards on a light
// grey background, deep navy as the primary colour and a red accent for icons.
export const colors = {
  bg: '#f3f4f8',
  bgSoft: '#ffffff', // header, tab bar, sheets
  card: '#ffffff',
  cardSolid: '#ffffff',
  surfaceAlt: '#f6f7fb', // inset panels inside cards
  border: '#e6e8f0',
  borderStrong: '#cfd3e0',
  text: '#1c1b3f',
  textSoft: '#3f4060',
  muted: '#6b6f86',
  faint: '#9a9db0',

  // Primary = navy
  brand: '#2e2a72',
  brandLight: '#2e2a72', // links, active chips, highlighted text
  brandSoft: '#ecebf7',
  onBrand: '#ffffff',

  // Accent = red (icons, logo)
  accent: '#e1251b',
  accentSoft: '#fdecea',

  // Status colours
  success: '#16a34a',
  successText: '#15803d',
  successSoft: '#e7f6ec',
  cyan: '#2e2a72',
  cyanSoft: '#ecebf7',
  amber: '#f59e0b',
  amberLight: '#b45309',
  amberSoft: '#fef3c7',
  red: '#dc2626',
  redLight: '#b91c1c',
  redSoft: '#fdecea',
  sky: '#0284c7',
  skySoft: '#e0f2fe',
  slateSoft: '#eef0f4',
};

/** Primary buttons: navy (kept as a gradient pair so LinearGradient can be used). */
export const gradient = ['#35308a', '#2e2a72'];

export const shadow = {
  shadowColor: '#1c1b3f',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22 };

export const space = (n) => n * 4;
