import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
// Resolve the worker before Vite adds ?worker; package export patterns otherwise
// treat the query as part of the filename in the development server.
export default defineConfig({ plugins: [react()], resolve:{alias:{'monaco-editor/editor/editor.worker.js':require.resolve('monaco-editor/editor/editor.worker.js')}}, server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' } }, build: { chunkSizeWarningLimit: 2200 } });
