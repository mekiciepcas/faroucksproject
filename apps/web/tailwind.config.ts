import type { Config } from 'tailwindcss';

import preset from '@alumni/ui/tailwind-preset';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}', '../../packages/ui/src/**/*.{ts,tsx,js,jsx}'],
  presets: [preset],
};

export default config;
