import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function collectDistAssetUrls(distDir: string): string[] {
  const urls: string[] = [];
  const assetsDir = path.join(distDir, 'assets');
  if (!fs.existsSync(assetsDir)) return urls;

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const rel = path.relative(distDir, fullPath).split(path.sep).join('/');
        urls.push(`/${rel}`);
      }
    }
  };

  walk(assetsDir);
  return urls;
}

export default defineConfig(() => {
  return {
    base: '/',
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Inject built hashed JS/CSS/font assets and cache version into dist/sw.js
          const distSwPath = path.join(distDir, 'sw.js');
          if (fs.existsSync(distSwPath)) {
            const builtAssets = collectDistAssetUrls(distDir);
            const hash = crypto
              .createHash('sha1')
              .update(builtAssets.join('|') + '|' + Date.now().toString())
              .digest('hex')
              .slice(0, 10);
            let swContent = fs.readFileSync(distSwPath, 'utf-8');
            swContent = swContent.replace('__SW_CACHE_VERSION__', hash);
            swContent = swContent.replace(
              'const BUILD_ASSETS = [];',
              `const BUILD_ASSETS = ${JSON.stringify(builtAssets, null, 2)};`
            );
            fs.writeFileSync(distSwPath, swContent, 'utf-8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
