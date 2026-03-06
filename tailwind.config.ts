import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        editor: {
          bg: '#0d0c1a',
          panel: '#13122a',
          surface: '#1c1a35',
          border: '#2d2b5e',
          accent: '#f59e0b',
          'accent-dim': '#d97706',
          muted: '#6b64a8',
          subtle: '#3d3970',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
