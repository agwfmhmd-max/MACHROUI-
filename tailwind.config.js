module.exports = {
  content: ['./index.html', './{auth,engine,extras,hypdb,study,methods,stats}.js', './atelier/ui.js'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          gold: '#D4AF37',
          emerald: '#059669',
          dark: '#0F172A',
          card: '#1E293B',
          accent: '#2563EB',
          amber: '#F59E0B',
        },
      },
    },
  },
};
