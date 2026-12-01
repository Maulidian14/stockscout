#!/usr/bin/env tsx
/**
 * CLI M1 — brief riset 1 halaman.
 * Pemakaian: npm run research -- TSLA [NVDA] [AAPL]
 *             npm run research -- all
 * Output: Markdown ke stdout + disimpan ke briefs/<TICKER>-YYYY-MM-DD.md (+ .json).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildBrief, renderBriefMarkdown } from '../research/brief.js';
import { TRACKED_STOCKS } from '../config.js';

function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

async function main() {
  const args = process.argv.slice(2);
  const tickers = args.includes('all') || args.length === 0
    ? TRACKED_STOCKS.map((s) => s.ticker)
    : args;
  const outDir = join(process.cwd(), 'briefs');
  await mkdir(outDir, { recursive: true });
  let failed = 0;
  for (const t of tickers) {
    try {
      const brief = await buildBrief(t);
      const md = renderBriefMarkdown(brief);
      console.log(md);
      const base = join(outDir, `${t}-${todayYmd()}`);
      await writeFile(`${base}.md`, md);
      await writeFile(`${base}.json`, JSON.stringify(brief, null, 2));
      console.log(`[disimpan] ${base}.md + .json\n`);
    } catch (e) {
      failed += 1;
      console.error(`[research] ${t} GAGAL: ${(e as Error).message}`);
    }
  }
  if (failed) process.exit(1);
}

main();
