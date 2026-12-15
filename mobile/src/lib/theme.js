// Light theme in the style of Pakistani utility apps (M-Tag / One Network): white cards on a light
// grey background, EV green as the primary colour and a red accent for icons.
export const colors = {
  bg: '#f3f6f4',
  bgSoft: '#ffffff', // header, tab bar, sheets
  card: '#ffffff',
  cardSolid: '#ffffff',
  surfaceAlt: '#f5f8f6', // inset panels inside cards
  border: '#e3e9e5',
  borderStrong: '#cbd6cf',
  text: '#17261f',
  textSoft: '#3b4a42',
  muted: '#65736b',
  faint: '#98a59d',

  // Primary = green
  brand: '#078a55',
  brandLight: '#078a55', // links, active chips, highlighted text
  brandSoft: '#e2f4eb',
  onBrand: '#ffffff',

  // Accent = red (icons, logo)
  accent: '#e1251b',
  accentSoft: '#fdecea',

  // Status colours
  success: '#16a34a',
  successText: '#15803d',
  successSoft: '#e7f6ec',
  cyan: '#078a55',
  cyanSoft: '#e2f4eb',
  amber: '#f59e0b',
  amberLight: '#b45309',
  amberSoft: '#fef3c7',
  red: '#dc2626',
  redLight: '#b91c1c',
  redSoft: '#fdecea',
  sky: '#078a55',
  skySoft: '#e2f4eb',
  slateSoft: '#edf1ee',
};

/** Primary buttons: green (kept as a gradient pair so LinearGradient can be used). */
export const gradient = ['#0a9b60', '#067a4a'];

export const shadow = {
  shadowColor: '#17261f',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22 };

export const space = (n) => n * 4;
