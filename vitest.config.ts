import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  plugins:[react()],
  test:{
    environment:'jsdom',
    setupFiles:['src/test/setup.ts'],
    // libsodium-wrappers 0.7.16 ships a broken ESM entry; tests use the CommonJS build that Electron loads too.
    alias:{'libsodium-wrappers':fileURLToPath(new URL('./node_modules/libsodium-wrappers/dist/modules/libsodium-wrappers.js',import.meta.url))},
    clearMocks:true,
    exclude:['node_modules/**','dist/**','dist-web/**','dist-electron/**','release/**','work/**','tests/smoke/**']
  }
});
