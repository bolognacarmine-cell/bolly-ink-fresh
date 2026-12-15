/**
 * Vite Configuration for Bolly Ink Fresh Project
 * Configurazione semplificata e pulita
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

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
            '@': path.resolve(__dirname, 'src'),
            '@components': path.resolve(__dirname, 'src/components'),
            '@config': path.resolve(__dirname, 'src/config'),
            '@hooks': path.resolve(__dirname, 'src/hooks'),
            '@context': path.resolve(__dirname, 'src/context'),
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
        'process.env': process.env,
    },
});