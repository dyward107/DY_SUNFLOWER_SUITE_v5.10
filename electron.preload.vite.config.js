import { defineConfig } from 'vite';
import path from 'path';
export default defineConfig({
    build: {
        outDir: 'dist-electron/preload',
        emptyOutDir: false, // Don't auto-clean to avoid permission errors
        target: 'node18',
        lib: {
            entry: path.resolve(__dirname, 'src/preload/preload.ts'),
            formats: ['cjs'],
            fileName: function () { return 'preload.cjs'; },
        },
        rollupOptions: {
            external: ['electron'],
            output: {
                format: 'cjs',
            },
        },
        commonjsOptions: {
            transformMixedEsModules: true,
        },
        // Don't use SSR mode - preload runs in browser-like context
        // sql.js needs to be bundled, not externalized
        ssr: false,
    },
    optimizeDeps: {
        exclude: [], // Ensure sql.js is included
    },
});
