import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// icon.svg is full-bleed (the OS rounds the corners) and keeps its motif inside the
// maskable safe zone, so no extra padding is added.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#4f46e5' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#4f46e5' } },
  },
  images: ['public/icon.svg'],
});
