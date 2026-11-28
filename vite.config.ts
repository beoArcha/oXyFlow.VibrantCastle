import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { defineConfig } from 'vite';
import type { Plugin, ViteDevServer } from 'vite';
import { createCharacterAssetMiddleware } from './scripts/lib/characterAssetMiddleware';

function characterAssetsPlugin(): Plugin {
  return {
    name: 'character-assets-serve',
    configureServer(server: ViteDevServer) {
      const baseDir = path.join(import.meta.dirname, 'src/assets/characters');
      server.middlewares.use(createCharacterAssetMiddleware(baseDir));
    },
  };
}

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || (process.env.NODE_ENV === 'production' ? './' : '/'),
    plugins: [react(), tailwindcss(), characterAssetsPlugin()],

    define: {
      // Build version (major.minor from package.json + patch from git; see scripts/lib/buildVersion.ts).
      __APP_VERSION__: JSON.stringify(
        process.env.VC_APP_VERSION ||
          JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf8')).version
      ),
    },

    resolve: {
      tsconfigPaths: true,
    },

    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify; file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
