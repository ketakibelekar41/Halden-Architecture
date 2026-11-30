export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { ink: '#f1ede6', night: '#0c0f14', bronze: '#c49a5a', blue: { cad: '#7fd6ff' } },
      fontFamily: { display: ['"Instrument Serif"', 'Georgia', 'serif'], sans: ['Manrope', 'system-ui', 'sans-serif'], mono: ['"JetBrains Mono"', 'monospace'] }
    }
  },
  plugins: []
}