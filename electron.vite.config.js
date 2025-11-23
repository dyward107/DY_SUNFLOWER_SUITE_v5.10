import { defineConfig } from 'vite';
import path from 'path';
export default defineConfig({
    build: {
        outDir: 'dist-electron',
        emptyOutDir: false, // Don't auto-clean to avoid permission errors
        target: 'node18',
        lib: {
            entry: path.resolve(__dirname, 'src/main/main.ts'),
            formats: ['cjs'],
            fileName: function () { return 'main.cjs'; },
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
        ssr: true, // Enable SSR mode for Node.js environment
    },
});
