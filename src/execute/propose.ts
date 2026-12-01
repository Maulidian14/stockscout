/**
 * M2 — Propose: bangun rencana trade dari brief riset (TANPA signing).
 *
 * Alur: brief (M1, data mainnet) -> pilih venue terbaik -> quote dari slot0
 * pool (perkiraan, karena Quoter Aerodrome tidak cocok dengan factory pool
 * baru) -> proposal: tokenIn/tokenOut, amountIn, expectedOut, minOut
 * (slippage), router, pool. Proposal ini yang ditampilkan ke pengguna untuk
 * disetujui sebelum eksekusi. TIDAK ada transaksi yang dibuat di sini.
 *
 * Router produksi (mainnet): Aero SwapRouter (0x9Ee3...) — TERVVALIDASI
 * via dry-run eth_call 1 Des 2026 (exactInputSingle $1 tidak revert,
 * amountOut 0,0024193 TSLAc). UniversalRouter LAMA TIDAK BISA dipakai
 * (terbukti: dry-run REVERT + sumbernya memakai factory lama).
 */
import { parseUnits, formatUnits } from 'viem';
import { base } from 'viem/chains';
import { getTrackedStock, USDC_BASE } from '../config.js';
import { buildBrief } from '../research/brief.js';
import { quoteFromSlot0 } from './quote.js';
import {
  EXECUTION_LIMITS,
  AERO_SWAP_ROUTER,
  type ChainExecutionConfig,
} from './chains.js';
import type { SwapParams } from './swap.js';

export interface TradeProposal {
  ticker: string;
  symbol: string;
  /** Arah: 'BUY' = USDC -> token saham; 'SELL' = token saham -> USDC. */
  direction: 'BUY' | 'SELL';
  venue: string;
  pool: `0x${string}`;
  router: `0x${string}`;
  routerNote: string;
  tokenIn: `0x${string}`;
  tokenOut: `0x${string}`;
  tokenInSymbol: string;
  tokenOutSymbol: string;
  amountIn: bigint;
  amountInUsd: number;
  amountInDisplay: string;
  expectedOut: bigint;
  expectedOutDisplay: string;
  amountOutMinimum: bigint;
  amountOutMinimumDisplay: string;
  fee: number;
  /** tickSpacing pool (kunci path Slipstream untuk SwapRouter). */
  tickSpacing: number;
  slippageBps: number;
  quoteMethod: string;
  navUsd: number;
  dexPriceUsd: number;
  premiumPct: number;
  recommendation: string;
  scoreTotal: number;
  deadlineSeconds: number;
  /** Peringatan bila proposal melanggar batas keamanan. */
  violations: string[];
}

export async function proposeTrade(
  _cfg: ChainExecutionConfig,
  ticker: string,
  amountUsd: number,
  direction: 'BUY' | 'SELL' = 'BUY',
  slippageBps = 50, // 0,5%
): Promise<TradeProposal> {
  const violations: string[] = [];
  if (amountUsd > EXECUTION_LIMITS.maxUsdPerSwap) {
    violations.push(`Jumlah $${amountUsd} melebihi batas per swap $${EXECUTION_LIMITS.maxUsdPerSwap}.`);
  }
  if (slippageBps > EXECUTION_LIMITS.maxSlippageBps) {
    violations.push(`Slippage ${slippageBps} bps melebihi batas ${EXECUTION_LIMITS.maxSlippageBps} bps.`);
  }
  const tracked = getTrackedStock(ticker);
  if (!tracked) throw new Error(`Ticker ${ticker} belum dipantau.`);
  const brief = await buildBrief(ticker);
  const best = brief.best;
  if (best.recommendation === 'TUNGGU') {
    violations.push(`Rekomendasi brief adalah TUNGGU (skor ${best.score.total.toFixed(1)}) — eksekusi tidak disarankan.`);
  }

  const tokenIn = direction === 'BUY' ? (USDC_BASE as `0x${string}`) : (tracked.contract as `0x${string}`);
  const tokenOut = direction === 'BUY' ? (tracked.contract as `0x${string}`) : (USDC_BASE as `0x${string}`);
  const tokenInSymbol = direction === 'BUY' ? 'USDC' : tracked.symbol;
  const tokenOutSymbol = direction === 'BUY' ? tracked.symbol : 'USDC';
  const decIn = direction === 'BUY' ? 6 : 8;
  const decOut = direction === 'BUY' ? 8 : 6;
  let amountIn: bigint;
  let amountInDisplay: string;
  if (direction === 'BUY') {
    amountIn = parseUnits(amountUsd.toFixed(2), 6);
    amountInDisplay = `${amountUsd.toFixed(2)} USDC`;
  } else {
    const tokens = amountUsd / best.priceUsd;
    amountIn = parseUnits(tokens.toFixed(8), 8);
    amountInDisplay = `${tokens.toFixed(6)} ${tracked.symbol} (~$${amountUsd.toFixed(2)})`;
  }

  // Quote dari slot0 pool (mainnet). Router = Aero SwapRouter (tervalidasi
  // 1 Des 2026). Path memakai tickSpacing pool (10), BUKAN fee.
  const fee = best.fee;
  const tickSpacing = best.tickSpacing;
  const quote = await quoteFromSlot0(
    base,
    best.pool,
    tokenIn,
    tokenOut,
    amountIn,
    fee,
    slippageBps,
    decIn,
    decOut,
  );
  const expectedOutDisplay = `${formatUnits(quote.amountOut, decOut)} ${tokenOutSymbol}`;
  const minOutDisplay = `${formatUnits(quote.amountOutMinimum, decOut)} ${tokenOutSymbol}`;

  return {
    ticker,
    symbol: tracked.symbol,
    direction,
    venue: best.venue,
    pool: best.pool,
    router: AERO_SWAP_ROUTER,
    routerNote:
      'Aero SwapRouter (0x9Ee3...) — TERVVALIDASI via dry-run eth_call 1 Des 2026 (exactInputSingle $1 -> 0,0024193 TSLAc). UniversalRouter lama TIDAK BISA dipakai untuk pool ini.',
    tokenIn,
    tokenOut,
    tokenInSymbol,
    tokenOutSymbol,
    amountIn,
    amountInUsd: amountUsd,
    amountInDisplay,
    expectedOut: quote.amountOut,
    expectedOutDisplay,
    amountOutMinimum: quote.amountOutMinimum,
    amountOutMinimumDisplay: minOutDisplay,
    fee,
    tickSpacing,
    slippageBps,
    quoteMethod: quote.method,
    navUsd: brief.nav.used,
    dexPriceUsd: best.priceUsd,
    premiumPct: best.premiumPct,
    recommendation: best.recommendation,
    scoreTotal: best.score.total,
    deadlineSeconds: EXECUTION_LIMITS.deadlineSeconds,
    violations,
  };
}

/** Konversi proposal -> parameter eksekusi (untuk swap.ts). */
export function toSwapParams(p: TradeProposal): SwapParams {
  return {
    router: p.router,
    tokenIn: p.tokenIn,
    tokenOut: p.tokenOut,
    tokenInSymbol: p.tokenInSymbol,
    tokenOutSymbol: p.tokenOutSymbol,
    tokenInDecimals: p.direction === 'BUY' ? 6 : 8,
    tokenOutDecimals: p.direction === 'BUY' ? 8 : 6,
    fee: p.fee,
    tickSpacing: p.tickSpacing,
    amountIn: p.amountIn,
    amountOutMinimum: p.amountOutMinimum,
    violations: p.violations,
    description: `${p.direction} ${p.ticker} $${p.amountInUsd} via ${p.venue}`,
  };
}

export function formatProposal(p: TradeProposal): string {
  const l: string[] = [];
  l.push(`StockScout — Proposal Trade ${p.direction} ${p.ticker} (${p.symbol})`);
  l.push(`Rekomendasi brief: ${p.recommendation} (skor ${p.scoreTotal.toFixed(1)}/100) | NAV $${p.navUsd.toFixed(2)} | DEX $${p.dexPriceUsd.toFixed(2)} (${p.premiumPct >= 0 ? '+' : ''}${p.premiumPct.toFixed(3)}%)`);
  l.push(`Venue: ${p.venue} | Pool: ${p.pool}`);
  l.push(`Router: ${p.router} (${p.routerNote})`);
  l.push(`Jual: ${p.amountInDisplay} (${p.tokenInSymbol}) -> Beli: ${p.expectedOutDisplay} (min. ${p.amountOutMinimumDisplay} setelah slippage ${p.slippageBps / 100}%)`);
  l.push(`Fee pool: ${p.fee} (dinamis) | tickSpacing: ${p.tickSpacing} | Quote: ${p.quoteMethod} | Deadline: ${p.deadlineSeconds} detik`);
  if (p.violations.length) {
    l.push('PERINGATAN:');
    for (const v of p.violations) l.push(`  - ${v}`);
  } else {
    l.push('Batas keamanan: OK (jumlah + slippage dalam batas; rekomendasi bukan TUNGGU).');
  }
  return l.join('\n');
}
