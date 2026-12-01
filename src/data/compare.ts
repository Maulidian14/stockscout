/**
 * M0 — bandingkanToken(ticker): inti StockScout.
 *
 * Untuk satu saham, kumpulkan SEMUA sumber harga yang tersedia lalu bandingkan:
 *  1. NAV Chainlink (API Tokenized Stocks + verifikasi silang feed on-chain)
 *  2. Harga eksekusi DEX di pool Slipstream utama (slot0 on-chain)
 *  3. Harga di pool pembanding (bila ada)
 * Hitung premium/diskon tiap venue terhadap NAV, lalu tentukan venue termurah.
 *
 * NAV bisa basi (feed menahan nilai terakhir di luar jam bursa) — stempel waktu
 * NAV selalu dicantumkan dan selisih umur NAV dihitung, supaya skor M1 tidak
 * memakai NAV basi tanpa sadar.
 */
import { getTrackedStock } from '../config.js';
import { getTokenByTicker } from './tokenizedStocks.js';
import { readB20, readNavFeed, readPoolPrice, type PoolPrice } from './onchain.js';

export interface VenueComparison {
  venue: string;
  pool: `0x${string}`;
  priceUsd: number;
  /** (harga DEX - NAV) / NAV * 100. Negatif = diskon (lebih murah dari NAV). */
  premiumPct: number;
  fee: number;
  tick: number;
  /** tickSpacing pool (kunci path Slipstream — BUKAN fee). */
  tickSpacing: number;
}

export interface TokenComparison {
  ticker: string;
  symbol: string;
  name: string;
  contract: string;
  fetchedAt: Date;
  /** NAV dari API Tokenized Stocks (Chainlink). */
  navApi?: number;
  navApiUpdatedAt?: Date;
  /** NAV dari feed Chainlink on-chain (verifikasi silang). */
  navOnChain?: number;
  navOnChainUpdatedAt?: Date;
  /** NAV yang dipakai untuk perbandingan (utamakan API bila segar, else on-chain). */
  navUsed: number;
  navUsedSource: 'api' | 'chainlink-feed';
  /** Umur NAV yang dipakai, dalam jam. */
  navAgeHours: number;
  multiplierApi?: number;
  multiplierOnChain: number;
  totalSupply: number;
  pausedFeatures: string[];
  venues: VenueComparison[];
  /** Venue termurah (premium terendah). */
  cheapest?: VenueComparison;
}

function navAgeHours(updatedAt: Date, now: Date): number {
  return (now.getTime() - updatedAt.getTime()) / 3_600_000;
}

export async function bandingkanToken(ticker: string): Promise<TokenComparison> {
  const tracked = getTrackedStock(ticker);
  if (!tracked) throw new Error(`Ticker ${ticker} belum dipantau (baru: TSLA, NVDA, AAPL).`);
  const now = new Date();

  const [apiToken, onChain, navFeed] = await Promise.all([
    getTokenByTicker(ticker),
    readB20(tracked.contract),
    readNavFeed(tracked.navFeed),
  ]);

  // NAV: pakai API bila ada & tidak lebih basi dari feed; jika tidak, pakai feed.
  let navUsed: number;
  let navUsedSource: 'api' | 'chainlink-feed';
  let navAge: number;
  const apiNavAt = apiToken?.nav_price_updated_at
    ? new Date(apiToken.nav_price_updated_at)
    : undefined;
  if (apiToken?.nav_price !== undefined && apiNavAt) {
    const apiAge = navAgeHours(apiNavAt, now);
    const feedAge = navAgeHours(navFeed.updatedAt, now);
    if (apiAge <= feedAge) {
      navUsed = apiToken.nav_price;
      navUsedSource = 'api';
      navAge = apiAge;
    } else {
      navUsed = navFeed.navUsd;
      navUsedSource = 'chainlink-feed';
      navAge = feedAge;
    }
  } else {
    navUsed = navFeed.navUsd;
    navUsedSource = 'chainlink-feed';
    navAge = navAgeHours(navFeed.updatedAt, now);
  }

  // Harga DEX per venue (on-chain, slot0)
  const pools: { venue: string; pool: `0x${string}` }[] = [
    { venue: 'Aerodrome Slipstream (utama)', pool: tracked.poolSlipstream },
  ];
  if (tracked.poolAlt) pools.push({ venue: 'Aerodrome Slipstream (alt, fee 500)', pool: tracked.poolAlt });

  const prices: PoolPrice[] = [];
  for (const p of pools) {
    try {
      prices.push(await readPoolPrice(p.pool));
    } catch (e) {
      console.warn(`[bandingkan] gagal baca pool ${p.pool}: ${(e as Error).message.slice(0, 120)}`);
    }
  }

  const venues: VenueComparison[] = prices.map((p) => {
    const venueName = pools.find((x) => x.pool.toLowerCase() === p.pool.toLowerCase())?.venue ?? p.pool;
    return {
      venue: venueName,
      pool: p.pool,
      priceUsd: p.priceUsd,
      premiumPct: ((p.priceUsd - navUsed) / navUsed) * 100,
      fee: p.fee,
      tick: p.tick,
      tickSpacing: p.tickSpacing,
    };
  });
  venues.sort((a, b) => a.premiumPct - b.premiumPct);

  return {
    ticker: tracked.ticker,
    symbol: tracked.symbol,
    name: tracked.name,
    contract: tracked.contract,
    fetchedAt: now,
    navApi: apiToken?.nav_price,
    navApiUpdatedAt: apiNavAt,
    navOnChain: navFeed.navUsd,
    navOnChainUpdatedAt: navFeed.updatedAt,
    navUsed,
    navUsedSource,
    navAgeHours: navAge,
    multiplierApi: apiToken?.multiplier,
    multiplierOnChain: onChain.multiplier,
    totalSupply: onChain.totalSupply,
    pausedFeatures: apiToken?.paused_features ?? [],
    venues,
    cheapest: venues[0],
  };
}

/** Format ringkas untuk CLI/log. */
export function formatComparison(c: TokenComparison): string {
  const lines: string[] = [];
  const t = c.fetchedAt.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  lines.push(`StockScout — ${c.ticker} (${c.name}) — ${c.symbol}`);
  lines.push(`Kontrak: ${c.contract} | Data: ${t}`);
  lines.push(`NAV dipakai: $${c.navUsed.toFixed(2)} (sumber: ${c.navUsedSource}, umur ${c.navAgeHours.toFixed(1)} jam)`);
  if (c.navApi !== undefined) lines.push(`  NAV API: $${c.navApi.toFixed(2)} @ ${c.navApiUpdatedAt?.toISOString()}`);
  lines.push(`  NAV feed on-chain: $${c.navOnChain?.toFixed(2)} @ ${c.navOnChainUpdatedAt?.toISOString()}`);
  lines.push(`Multiplier: API ${c.multiplierApi ?? '?'} | on-chain ${c.multiplierOnChain}`);
  lines.push(`Total supply: ${c.totalSupply.toLocaleString('en-US')} token`);
  if (c.pausedFeatures.length) lines.push(`PAUSED: ${c.pausedFeatures.join(', ')}`);
  lines.push('');
  lines.push('Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:');
  for (const v of c.venues) {
    const sign = v.premiumPct >= 0 ? '+' : '';
    lines.push(
      `  - ${v.venue}: $${v.priceUsd.toFixed(2)} (${sign}${v.premiumPct.toFixed(3)}%) | fee ${v.fee} | tick ${v.tick}`,
    );
  }
  if (c.cheapest) {
    const s = c.cheapest.premiumPct >= 0 ? '+' : '';
    lines.push('');
    lines.push(
      `Termurah: ${c.cheapest.venue} — $${c.cheapest.priceUsd.toFixed(2)} (${s}${c.cheapest.premiumPct.toFixed(3)}% vs NAV)`,
    );
  }
  return lines.join('\n');
}
