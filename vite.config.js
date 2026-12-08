import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* src/game/*.js 를 파일 이름 순서대로 이어 붙여 하나의 스코프(IIFE)로 실행해요.
   원래 한 파일이던 코드라 파일끼리 변수 · 함수를 그대로 공유해요 (import/export 없이). */
const GAME_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'src/game');
const ID = 'virtual:game', RID = '\0' + ID;

function gameParts() {
  return {
    name: 'mulgil-game-parts',
    resolveId(id) { if (id === ID) return RID; },
    load(id) {
      if (id !== RID) return;
      const files = fs.readdirSync(GAME_DIR).filter(f => f.endsWith('.js')).sort();
      for (const f of files) this.addWatchFile(path.join(GAME_DIR, f));
      const body = files.map(f => `/* ---- src/game/${f} ---- */\n` + fs.readFileSync(path.join(GAME_DIR, f), 'utf8')).join('\n');
      return `(() => {\n'use strict';\n${body}\n})();\n`;
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(GAME_DIR)) return;
      const mod = server.moduleGraph.getModuleById(RID);
      if (mod) server.moduleGraph.invalidateModule(mod);
      server.ws.send({ type: 'full-reload' });
      return [];
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [gameParts()],
  server: { host: true },
  build: { chunkSizeWarningLimit: 2000 }
});
