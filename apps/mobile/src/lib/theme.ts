import { Platform } from 'react-native';

/**
 * Carelog design tokens. Calm, warm and readable: a deep teal "ink", a warm paper
 * background and a coral accent reserved for actions. Contrast for body text is
 * at least 7:1 against `paper` (WCAG AAA).
 */
export const color = {
  ink: '#0F3D3E',
  inkSoft: '#2C5859',
  muted: '#6B7F7E',
  line: '#E6DDD1',
  paper: '#F6F1EA',
  card: '#FFFDF9',
  white: '#FFFFFF',
  coral: '#F2694B',
  coralSoft: '#FDE6DF',
  sage: '#8FB9A0',
  sageSoft: '#E3EFE6',
  sky: '#7FA7D9',
  skySoft: '#E4EDF8',
  lilac: '#A894D6',
  lilacSoft: '#EEE9F8',
  sun: '#F3B94D',
  sunSoft: '#FCF1DA',
  danger: '#C2362B',
  dangerSoft: '#FBE3E0',
} as const;

export const gradient = {
  header: ['#0F3D3E', '#1E5B57', '#3E7A6C'] as const,
  coral: ['#F2694B', '#F48A5A'] as const,
  dawn: ['#FDE6DF', '#F6F1EA'] as const,
};

export const font = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_400Regular_Italic',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;
export const space = (n: number) => n * 4;

export const shadow = Platform.select({
  web: { boxShadow: '0 6px 24px rgba(15, 61, 62, 0.08)' },
  default: {
    shadowColor: '#0F3D3E',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
}) as object;

export const MAX_WIDTH = 560;
