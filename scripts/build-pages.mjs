import { build } from 'vite';

process.env.VITE_BROWSER_DEMO = 'true';
process.env.VITE_BASE_PATH ||= '/Cafeteira/';
await build({build:{outDir:'dist-pages'}});
