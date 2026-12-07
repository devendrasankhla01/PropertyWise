/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        midnight: {
          950: '#070D19',
          900: '#0B1324',
          800: '#13203B',
          700: '#1E2D4D',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 19, 36, 0.04), 0 8px 24px -6px rgba(11, 19, 36, 0.06)',
        'card-hover': '0 4px 10px rgba(11, 19, 36, 0.05), 0 16px 32px -8px rgba(11, 19, 36, 0.1)',
      },
    },
  },
  plugins: [],
};
