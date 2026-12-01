/**
 * API route — GET /api/compare
 * Mengembalikan perbandingan live TSLA/NVDA/AAPL (NAV vs DEX + premium/diskon
 * + skor deterministik M1 + rekomendasi) + status eksekusi (Sepolia + router
 * mainnet). Data dihitung LANGSUNG dari sumber (Tokenized Stocks API +
 * Base mainnet via viem) — TANPA narasi Gemini (butuh helper lokal, tidak
 * tersedia di serverless). Cache in-memory 5 menit agar refresh berulang
 * cepat; 3 ticker dihitung PARALEL agar di bawah batas 10 detik Vercel Hobby.
 *
 * Sumber logika: lib/core/ (M0 data + M1 skor) — disalin otomatis dari ../src
 * oleh scripts/sync-core.mjs (prebuild), supaya tidak ada duplikasi rumus.
 */
import { NextResponse } from 'next/server';
import { createPublicClient, http, formatEther } from 'viem';
import { baseSepolia } from 'viem/chains';
import { bandingkanToken } from '../../../lib/core/data/compare';
import { readPoolBalances } from '../../../lib/core/data/onchain';
import { scoreVenue, recommend } from '../../../lib/core/research/score';
import { getTrackedStock } from '../../../lib/core/config';
import { AERO_SWAP_ROUTER } from '../../../lib/core/execute/chains';

// Catatan Next.js 16: route handler GET sudah dinamis secara default.
// JANGAN pakai `export const dynamic` / `export const revalidate` di sini —
// keduanya tidak kompatibel dengan `cacheComponents: true` di next.config.ts.

const TICKERS = ['TSLA', 'NVDA', 'AAPL'] as const;
const SEPOLIA_WALLET = '0x5584913423C4C1a3440D1867fd016A40baF83B8e' as const;
const CACHE_TTL_MS = 5 * 60 * 1000;

let cache: { at: number; data: unknown } | null = null;

interface VenueOut {
  venue: string;
  pool: string;
  priceUsd: number;
  premiumPct: number;
  fee: number;
  tickSpacing: number;
  tvlUsd: number;
  scoreTotal: number;
  recommendation: string;
  reason: string;
}

async function buildOne(ticker: string) {
  const tracked = getTrackedStock(ticker);
  if (!tracked) throw new Error(`Ticker ${ticker} belum dipantau.`);
  const c = await bandingkanToken(ticker);
  const venues: VenueOut[] = [];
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
      scoreTotal: score.total,
      recommendation: rec.recommendation,
      reason: rec.reason,
    });
  }
  venues.sort((a, b) => b.scoreTotal - a.scoreTotal);
  const best = venues[0];
  return {
    ticker: c.ticker,
    symbol: c.symbol,
    name: c.name,
    contract: c.contract,
    fetchedAt: c.fetchedAt.toISOString(),
    navUsd: c.navUsed,
    navSource: c.navUsedSource,
    navAgeHours: c.navAgeHours,
    multiplier: c.multiplierOnChain,
    pausedFeatures: c.pausedFeatures,
    venues,
    best,
    recommendation: best?.recommendation ?? 'TUNGGU',
    scoreTotal: best?.scoreTotal ?? 0,
  };
}

async function buildExecution() {
  const sepolia = createPublicClient({ chain: baseSepolia, transport: http() });
  let sepoliaEth = '0';
  try {
    const bal = await sepolia.getBalance({ address: SEPOLIA_WALLET });
    sepoliaEth = formatEther(bal);
  } catch {
    sepoliaEth = '?(gagal baca)';
  }
  return {
    sepoliaWallet: SEPOLIA_WALLET,
    sepoliaEth,
    sepoliaStatus: sepoliaEth === '0' ? 'BELUM DIDANAI — butuh Sepolia ETH dari faucet' : 'TERDANAI',
    mainnetRouter: AERO_SWAP_ROUTER,
    mainnetRouterName: 'Aero SwapRouter',
    mainnetRouterStatus: 'TERVALIDASI (dry-run eth_call 1 Des 2026: $1 -> 0,0024193 TSLAc)',
    mainnetStatus: 'MENUNGGU PENDANAAN $2–$5 + PERSETUJUAN PENGGUNA',
    limits: { maxUsdPerSwap: 1.0, maxTotalUsd: 5.0, maxSlippageBps: 100 },
  };
}

export async function GET() {
  try {
    if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
      return NextResponse.json({ ...(cache.data as object), cached: true, cacheAgeSec: Math.round((Date.now() - cache.at) / 1000) });
    }
    const [tickers, execution] = await Promise.all([
      Promise.all(TICKERS.map((t) => buildOne(t))),
      buildExecution(),
    ]);
    const data = {
      generatedAt: new Date().toISOString(),
      tickers,
      execution,
      cached: false,
      note: 'NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — umur NAV selalu ditampilkan. Skor deterministik M1 (0–100). Narasi Gemini tidak ditampilkan di UI (butuh helper lokal).',
    };
    cache = { at: Date.now(), data };
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: 'Gagal menghitung perbandingan live.', detail: (e as Error).message.slice(0, 300) },
      { status: 500 },
    );
  }
}
