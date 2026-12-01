/**
 * M1 — Perakit brief riset 1 halaman.
 * Alur: bandingkanToken (M0) -> skor deterministik per venue (score.ts)
 * -> TVL pool on-chain -> rekomendasi -> narasi LLM (narrate.ts).
 * Output: objek Brief + render Markdown (disimpan ke briefs/).
 */
import { bandingkanToken, type TokenComparison } from '../data/compare.js';
import { readPoolBalances } from '../data/onchain.js';
import { getTrackedStock } from '../config.js';
import { scoreVenue, recommend, type ScoredVenue } from './score.js';
import { narrateBrief } from './narrate.js';

export interface ResearchBrief {
  ticker: string;
  symbol: string;
  name: string;
  generatedAt: string; // ISO UTC
  generatedAtWib: string;
  nav: { used: number; source: string; ageHours: number; api?: number; onChain?: number };
  multiplier: number;
  totalSupply: number;
  pausedFeatures: string[];
  venues: ScoredVenue[];
  best: ScoredVenue;
  narration: string;
  narrationSource: string;
  /** Biaya ekstra premium untuk trade $1 (USD). */
  premiumCostPer1Usd: number;
}

function toWib(d: Date): string {
  return d.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function buildBrief(ticker: string): Promise<ResearchBrief> {
  const tracked = getTrackedStock(ticker);
  if (!tracked) throw new Error(`Ticker ${ticker} belum dipantau.`);
  const c: TokenComparison = await bandingkanToken(ticker);

  const venues: ScoredVenue[] = [];
  for (const v of c.venues) {
    const bal = await readPoolBalances(v.pool, tracked.contract, v.priceUsd);
    const score = scoreVenue(c, v.priceUsd, v.premiumPct, bal.tvlUsd);
    const rec = recommend(score, v.premiumPct);
    venues.push({
      venue: v.venue,
      pool: v.pool,
      priceUsd: v.priceUsd,
      premiumPct: v.premiumPct,
      fee: v.fee,
      tickSpacing: v.tickSpacing,
      tvlUsd: bal.tvlUsd,
      score,
      recommendation: rec.recommendation,
      reason: rec.reason,
    });
  }
  if (!venues.length) throw new Error(`Tidak ada venue DEX yang bisa dibaca untuk ${ticker}.`);
  venues.sort((a, b) => b.score.total - a.score.total);
  const best = venues[0];

  const narration = await narrateBrief({
    ticker: c.ticker,
    name: c.name,
    symbol: c.symbol,
    recommendation: best.recommendation,
    scoreTotal: best.score.total,
    navUsd: c.navUsed,
    navAgeHours: c.navAgeHours,
    dexPriceUsd: best.priceUsd,
    premiumPct: best.premiumPct,
    venue: best.venue,
    multiplier: c.multiplierOnChain,
    tvlUsd: best.tvlUsd,
    reason: best.reason,
  });

  return {
    ticker: c.ticker,
    symbol: c.symbol,
    name: c.name,
    generatedAt: c.fetchedAt.toISOString(),
    generatedAtWib: toWib(c.fetchedAt),
    nav: {
      used: c.navUsed,
      source: c.navUsedSource,
      ageHours: c.navAgeHours,
      api: c.navApi,
      onChain: c.navOnChain,
    },
    multiplier: c.multiplierOnChain,
    totalSupply: c.totalSupply,
    pausedFeatures: c.pausedFeatures,
    venues,
    best,
    narration: narration.text,
    narrationSource: narration.source,
    premiumCostPer1Usd: Math.max(0, best.premiumPct / 100) * 1,
  };
}

export function renderBriefMarkdown(b: ResearchBrief): string {
  const l: string[] = [];
  l.push(`# StockScout Research Brief — ${b.ticker} (${b.name})`);
  l.push('');
  l.push(`**Tanggal:** ${b.generatedAtWib} WIB (${b.generatedAt}) | **Token:** ${b.symbol} | **Sumber:** Tokenized Stocks API + Base RPC + Aerodrome (semua live)`);
  l.push('');
  l.push(`## Rekomendasi: ${b.best.recommendation} — skor ${b.best.score.total.toFixed(1)}/100`);
  l.push('');
  l.push(`**Venue rekomendasi (skor tertinggi):** ${b.best.venue} — $${b.best.priceUsd.toFixed(2)} (${b.best.premiumPct >= 0 ? '+' : ''}${b.best.premiumPct.toFixed(3)}% vs NAV)`);
  l.push(`**Alasan:** ${b.best.reason}`);
  l.push(`**Biaya premium untuk trade $1,00:** $${b.premiumCostPer1Usd.toFixed(4)} (tambahan di atas NAV)`);
  l.push('');
  l.push('## Skor (deterministik — semua angka dari data live)');
  l.push('');
  l.push('| Komponen | Skor | Penjelasan |');
  l.push('|---|---|---|');
  l.push(`| Harga vs NAV | ${b.best.score.navGap.toFixed(1)}/40 | premium ${b.best.premiumPct >= 0 ? '+' : ''}${b.best.premiumPct.toFixed(3)}% |`);
  l.push(`| Likuiditas pool | ${b.best.score.liquidity.toFixed(1)}/20 | TVL $${Math.round(b.best.tvlUsd).toLocaleString('en-US')} |`);
  l.push(`| Multiplier | ${b.best.score.multiplier.toFixed(1)}/15 | ${b.multiplier.toFixed(4)} (1 token = ${b.multiplier.toFixed(4)} saham) |`);
  l.push(`| Kesegaran NAV | ${b.best.score.navFreshness.toFixed(1)}/15 | umur NAV ${b.nav.ageHours.toFixed(1)} jam |`);
  l.push(`| Status paused | ${b.best.score.paused.toFixed(0)}/10 | ${b.pausedFeatures.length ? 'PAUSED: ' + b.pausedFeatures.join(', ') : 'tidak ada fitur paused'} |`);
  l.push(`| **Total** | **${b.best.score.total.toFixed(1)}/100** | |`);
  l.push('');
  l.push('## Angka kunci');
  l.push('');
  l.push(`- **NAV (Chainlink):** $${b.nav.used.toFixed(2)} (sumber: ${b.nav.source}; API $${b.nav.api?.toFixed(2) ?? '?'} / feed on-chain $${b.nav.onChain?.toFixed(2) ?? '?'})`);
  l.push(`- **Total supply:** ${b.totalSupply.toLocaleString('en-US')} token`);
  for (const v of b.venues) {
    l.push(`- **${v.venue}:** $${v.priceUsd.toFixed(2)} (${v.premiumPct >= 0 ? '+' : ''}${v.premiumPct.toFixed(3)}%) | fee ${v.fee} | TVL $${Math.round(v.tvlUsd).toLocaleString('en-US')} | skor ${v.score.total.toFixed(1)}`);
  }
  l.push('');
  l.push('## Narasi');
  l.push('');
  l.push(b.narration);
  l.push('');
  l.push(`_Narasi oleh ${b.narrationSource}. Angka di atas deterministik dari data live — narasi tidak mengubah angka._`);
  l.push('');
  l.push('## Risiko');
  l.push('');
  l.push('- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — cek umur NAV sebelum eksekusi.');
  l.push('- Harga DEX bergerak cepat; premium saat brief dibuat belum tentu sama saat eksekusi.');
  l.push('- Ini alat riset, bukan nasihat investasi. Tidak mengklaim hak atas saham underlying.');
  l.push('');
  return l.join('\n');
}
