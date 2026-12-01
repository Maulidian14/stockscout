#!/usr/bin/env node
/**
 * sync-core.mjs — Salin modul inti StockScout (M0 data + M1 skor + konstanta
 * router M2) dari ../src ke ui/lib/core/ dengan struktur direktori yang
 * dipertahankan, supaya impor relatif di dalamnya tetap jalan.
 *
 * Dijalankan otomatis sebelum build (script "prebuild" di package.json),
 * jadi Vercel selalu memakai kode inti TERBARU dari repo — tanpa duplikasi
 * rumus yang bisa drift. Jangan edit file di ui/lib/core/ langsung; edit
 * ../src lalu jalankan sync ini (atau `npm run build`).
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = join(root, '..', 'src');
const destRoot = join(root, 'lib', 'core');

// Bila ../src tidak ada (mis. deploy Vercel hanya mengunggah direktori ui/),
// lewati sync dan pakai lib/core/ yang sudah ter-commit di repo.
import { existsSync } from 'node:fs';
if (!existsSync(srcRoot)) {
  console.log('[sync-core] ../src tidak ditemukan — lewati sync, pakai lib/core/ yang ter-commit.');
  process.exit(0);
}

const FILES = [
  'config.ts',
  'data/tokenizedStocks.ts',
  'data/onchain.ts',
  'data/compare.ts',
  'research/score.ts',
  'execute/chains.ts',
];

for (const f of FILES) {
  const src = join(srcRoot, f);
  const dest = join(destRoot, f);
  mkdirSync(dirname(dest), { recursive: true });
  // Salin + hapus ekstensi `.js` dari impor relatif (gaya ESM Node/tsx).
  // Next.js/Turbopack tidak menyelesaikan `.js` -> `.ts`; tanpa ekstensi
  // bundler menyelesaikan ke file .ts dengan benar.
  let content = readFileSync(src, 'utf8');
  content = content.replace(/(from\s+['"])(\.{1,2}\/[^'"]*?)\.js(['"])/g, '$1$2$3');
  writeFileSync(dest, content);
  console.log(`[sync-core] ${f} -> lib/core/${f} (impor .js dilepas)`);
}
console.log('[sync-core] selesai.');
