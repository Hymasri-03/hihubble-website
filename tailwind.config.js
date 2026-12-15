/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        hubble: {
          primary: '#7C3AED',
          primaryLight: '#8B5CF6',
          brandDeep: '#6535EA',
          accentPink: '#FF3B8A',
          purpleBg: '#F3EFFE',
          purpleSoft: '#EDE9FE',
          purpleBorder: '#DDD3F9',
          inputBg: '#FBFAFF',
          lavenderStart: '#F0EBFE',
          lavenderMid: '#F8F6FF',
          lavenderEnd: '#EDE7FA',
          blobLight: '#E6DCFB',
          blobSoft: '#DDD3F9',
          blobDeep: '#D4C8FA',
          textPrimary: '#4C1D95',
          textBody: '#4B5563',
          textMuted: '#8B7FB8',
          placeholder: '#A99FC9',
          error: '#EF4444',
          success: '#10B981',
          warning: '#F59E0B',
        },
        cosmic: {
          bg: '#140C2C',
          bgAlt: '#1A112A',
          surface: '#241538',
          surfaceAlt: '#1C1238',
          elevated: '#2C1B58',
          border: '#3D2A70',
          muted: '#A99BD1',
          accent: '#C4A8FF',
        },
      },
      fontFamily: {
        display: ['Fredoka', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      backgroundImage: {
        'hubble-gradient': 'linear-gradient(90deg, #8B5CF6 0%, #7C3AED 100%)',
        'hubble-brand-gradient': 'linear-gradient(135deg, #6535EA 0%, #8B5CF6 50%, #FF3B8A 100%)',
        'hubble-atmosphere-light': 'linear-gradient(135deg, #F0EBFE 0%, #F8F6FF 50%, #EDE7FA 100%)',
        'hubble-atmosphere-dark': 'linear-gradient(180deg, #140C2C 0%, #1A112A 55%, #100824 100%)',
      },
      boxShadow: {
        hubble: '0 8px 18px rgba(124, 58, 237, 0.12)',
        'hubble-sm': '0 2px 8px rgba(124, 58, 237, 0.09)',
        cosmic: '0 10px 30px -8px rgba(10, 5, 24, 0.65)',
      },
      maxWidth: {
        feed: '640px',
      },
    },
  },
  plugins: [],
};
