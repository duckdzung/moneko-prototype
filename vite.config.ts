import path from 'path';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Explicit prototype mode only. The default production build has no mock worker.
export default defineConfig(({mode})=>({
  plugins: [react(), tailwindcss(), ...(mode==='prototype'?[{
    name:'prototype-msw-worker',
    configureServer(server){
      server.middlewares.use('/mockServiceWorker.js',(_req,res)=>{
        res.setHeader('Content-Type','application/javascript');
        res.setHeader('Cache-Control','no-store');
        res.end(readFileSync(path.resolve(__dirname,'node_modules/msw/lib/mockServiceWorker.js')));
      });
    },
    generateBundle(){
      this.emitFile({type:'asset',fileName:'mockServiceWorker.js',source:readFileSync(path.resolve(__dirname,'node_modules/msw/lib/mockServiceWorker.js'))});
    }
  } satisfies Plugin]:[])],
  resolve:{alias:{'@':path.resolve(__dirname,'./src')}},
}));
