/**
 * Shared Tailwind preset for the web app.
 * Mirrors the brand tokens in packages/config/src/brand.ts.
 */
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#F39200',
          'orange-dark': '#C77600',
          'orange-light': '#FFB54A',
          'orange-text': '#B85F00',
          green: '#008751',
          'green-dark': '#006740',
          'green-light': '#1FAA73',
        },
        ink: { DEFAULT: '#0F172A', muted: '#64748B', 2: '#334155' },
        surface: { DEFAULT: '#F8FAFC', card: '#FFFFFF', border: '#E2E8F0' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { pill: '9999px', xl: '16px', '2xl': '24px' },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        popover: '0 10px 25px rgba(15, 23, 42, 0.10)',
      },
      backgroundImage: {
        'ivoire-gradient': 'linear-gradient(135deg, #F39200 0%, #FFFFFF 50%, #008751 100%)',
        'ivoire-subtle': 'linear-gradient(180deg, #FFF4E0 0%, #FFFFFF 50%, #E6F4EE 100%)',
      },
    },
  },
  plugins: [],
};
