import { defineConfig, normalizePath } from 'vite';
import {createRequire} from 'node:module';
import {dirname} from 'node:path';
import react from '@vitejs/plugin-react';
const monacoRoot=normalizePath(dirname(dirname(createRequire(import.meta.url).resolve('monaco-editor/editor/editor.api.js'))));
export default defineConfig({ plugins: [react()], resolve:{alias:[{find:/^monaco-editor\/(.*)$/,replacement:monacoRoot+'/$1'}]}, optimizeDeps:{exclude:['monaco-editor/editor/editor.worker.js?worker']}, server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' } }, build: { chunkSizeWarningLimit: 2200 } });
