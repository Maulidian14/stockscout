#!/usr/bin/env tsx
/**
 * CLI M0 — bandingkan token saham.
 * Pemakaian: npm run compare -- TSLA [NVDA] [AAPL]
 *             npm run compare -- all
 */
import { bandingkanToken, formatComparison } from '../data/compare.js';
import { TRACKED_STOCKS } from '../config.js';

async function main() {
  const args = process.argv.slice(2);
  const tickers = args.includes('all') || args.length === 0
    ? TRACKED_STOCKS.map((s) => s.ticker)
    : args;
  let failed = 0;
  for (const t of tickers) {
    try {
      const c = await bandingkanToken(t);
      console.log(formatComparison(c));
      console.log('');
    } catch (e) {
      failed += 1;
      console.error(`[compare] ${t} GAGAL: ${(e as Error).message}`);
    }
  }
  if (failed) process.exit(1);
}

main();
