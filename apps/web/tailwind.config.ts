import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        charcoal: '#181818',
        limestone: '#F6F5F2',
        walnut: '#B8956A',
        hairline: '#E8E6E1'
      }
    }
  },
  plugins: []
};

export default config;
