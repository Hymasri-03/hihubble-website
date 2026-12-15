export const LIGHT_TOKENS = {
  primary: '#7C3AED',
  primaryLight: '#8B5CF6',
  gradientStart: '#8B5CF6',
  gradientEnd: '#7C3AED',
  brandDeep: '#6535EA',
  accentPink: '#FF3B8A',
  bgGradientStart: '#F0EBFE',
  bgGradientMid: '#F8F6FF',
  bgGradientEnd: '#EDE7FA',
  blobTopLeft: '#DDD3F9',
  blobTopRight: '#E6DCFB',
  blobBottomRight: '#D4C8FA',
  bubbleMainStart: '#D8CDFB',
  bubbleMainEnd: '#BFAEF8',
  bubbleAccentStart: '#E5DCFC',
  bubbleAccentEnd: '#CBBDF9',
  purpleBg: '#F3EFFE',
  purpleSoft: '#EDE9FE',
  purpleBorder: '#DDD3F9',
  inputBg: '#FBFAFF',
  surface: '#FFFFFF',
  textPrimary: '#4C1D95',
  textBody: '#4B5563',
  textMuted: '#8B7FB8',
  placeholder: '#A99FC9',
  error: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
};

export const COSMIC_DARK_TOKENS = {
  bg: '#140C2C',
  bgAlt: '#1A112A',
  surface: '#241538',
  surfaceAlt: '#1C1238',
  elevated: '#2C1B58',
  border: '#3D2A70',
  muted: '#A99BD1',
  accent: '#C4A8FF',
  textPrimary: '#F5F1FF',
  textBody: '#D8CCFF',
};

export const TYPOGRAPHY = {
  fontDisplay: "'Fredoka', sans-serif",
  fontBody: "'Inter', system-ui, -apple-system, sans-serif",
};

export const DESIGN_TOKENS = {
  light: LIGHT_TOKENS,
  dark: COSMIC_DARK_TOKENS,
  typography: TYPOGRAPHY,
  layout: {
    centerMaxWidthPx: 640,
    leftSidebarWidthPx: 256,
    tabletSidebarWidthPx: 80,
    rightPanelWidthPx: 320,
    mobileBreakpointPx: 768,
    desktopBreakpointPx: 1024,
  },
};
