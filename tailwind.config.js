/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F2F0E9',
        charcoal: '#1A1A1A',
        moss: '#2E4036',
        clay: '#CC5833',
        gold: '#8B7355',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
        '6xl': '3rem',
      },
      boxShadow: {
        soft: '0 24px 80px rgba(26, 26, 26, 0.08)',
        float: '0 26px 60px rgba(26, 26, 26, 0.16)',
        heavy: '0 34px 70px rgba(26, 26, 26, 0.24)',
      },
      transitionTimingFunction: {
        flourish: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      backgroundImage: {
        'hero-blend':
          'linear-gradient(118deg, #1A1A1A 0%, #1A1A1A 48%, #223128 58%, #2E4036 100%)',
        'section-glow':
          'radial-gradient(circle at top, rgba(204, 88, 51, 0.14), transparent 42%), radial-gradient(circle at bottom right, rgba(46, 64, 54, 0.1), transparent 40%)',
      },
    },
  },
  plugins: [],
}
