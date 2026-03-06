import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    server: {
        port: 3000,
        proxy: {
            '/api/proxy/design-mrp': {
                target: 'https://wms-prod.technoboost.in',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api\/proxy\/design-mrp/, '/api/product-item/get-design-mrp-detail'),
            },
            '/api/proxy/product-detail': {
                target: 'https://wms-prod.technoboost.in',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api\/proxy\/product-detail/, '/api/product-item/get-design-mrp-detail'),
            },
            '/api/proxy/barcode-csv': {
                target: 'https://docs.google.com/spreadsheets',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api\/proxy\/barcode-csv/, '/d/e/2PACX-1vTSISPe7kCDrMdtQCYjwDWn9sIqN8HzSgCBZTm36UQfQC3JZ8SMWlW9mPfTqB6P8WjXUHK8EZWlzy-X/pub?output=csv'),
            },
        },
    },
});
