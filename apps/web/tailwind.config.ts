import type { Config } from 'tailwindcss';

export default {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#080D16',
        panel: '#111B29',
        elevated: '#192638',
        border: '#26374B',
        cyan: '#39BDEB',
        electric: '#4779FF',
        mint: '#40D6AD',
        amber: '#E7AC53',
        muted: '#8FA3BC',
        'muted-dim': '#6B7D96',
        foreground: '#E8EDF4',
      },
      fontFamily: {
        heading: ['var(--font-space-grotesk)', 'sans-serif'],
        mono: ['var(--font-ibm-plex-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;
