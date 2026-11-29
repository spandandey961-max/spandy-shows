import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
process.env.VITE_FLAGSMITH_ENVIRONMENT_KEY='qa-fixture-only';
const server=await createServer({configFile:false,plugins:[react()],optimizeDeps:{exclude:['monaco-editor/editor/editor.worker.js?worker']},resolve:{alias:[{find:/^monaco-editor\/editor\/editor\.worker\.js(?=\?|$)/,replacement:require.resolve('monaco-editor/editor/editor.worker.js')},{find:/^@flagsmith\/flagsmith$/,replacement:fileURLToPath(new URL('./flagsmith-fixture.ts',import.meta.url))}]},server:{host:'127.0.0.1',port:8176,strictPort:true,proxy:{'/api':{target:'http://127.0.0.1:8175',headers:{origin:'http://127.0.0.1:8175'}}}}});
await server.listen();server.printUrls();
