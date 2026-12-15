/**
 * Vite Configuration for Bolly Ink Fresh Project
 * Configurazione semplificata e pulita
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    plugins: [react()],
    base: '/',
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: true,
        target: 'esnext',
        minify: 'esbuild',
    },
    server: {
        port: 5173,
        open: true,
        host: true,
        strictPort: false,
    },
    resolve: {
        alias: {
            '@': path.resolve(rootDir, 'src'),
            '@components': path.resolve(rootDir, 'src/components'),
            '@config': path.resolve(rootDir, 'src/config'),
            '@hooks': path.resolve(rootDir, 'src/hooks'),
            '@context': path.resolve(rootDir, 'src/context'),
        },
    },
    optimizeDeps: {
        include: [
            'three',
            '@react-three/fiber',
            '@react-three/drei',
        ],
    },
    envPrefix: ['VITE_'],
    define: {
        // Mai esporre il process.env reale nel bundle client (segreti di build/Netlify).
        'process.env': {},
    },
});
