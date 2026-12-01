/**
 * M2 — Quote swap (QuoterV2, read-only, tanpa signing).
 * Dipakai untuk menghitung amountOutMinimum dari harga live + slippage,
 * supaya eksekusi tidak jalan tanpa perlindungan slippage.
 */
import { createPublicClient, http, parseAbi } from 'viem';
import type { ChainExecutionConfig } from './chains.js';

const quoterAbi = parseAbi([
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96)) view returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
]);

export interface Quote {
  amountIn: bigint;
  amountOut: bigint;
  amountOutMinimum: bigint;
  fee: number;
  slippageBps: number;
}

export async function quoteExactInputSingle(
  cfg: ChainExecutionConfig,
  tokenIn: `0x${string}`,
  tokenOut: `0x${string}`,
  amountIn: bigint,
  fee: number,
  slippageBps: number,
): Promise<Quote> {
  const client = createPublicClient({ chain: cfg.chain, transport: http() });
  const res = await client.readContract({
    address: cfg.quoter,
    abi: quoterAbi,
    functionName: 'quoteExactInputSingle',
    args: [{ tokenIn, tokenOut, amountIn, fee, sqrtPriceLimitX96: 0n }],
  });
  const amountOut = res[0];
  const amountOutMinimum = (amountOut * BigInt(10_000 - slippageBps)) / 10_000n;
  return { amountIn, amountOut, amountOutMinimum, fee, slippageBps };
}

const slipstreamSlot0Abi = parseAbi([
  'function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, bool unlocked)',
]);

/**
 * Quote dari slot0 pool (untuk pool Aerodrome Slipstream yang Quoter-nya
 * tidak cocok dengan factory pool). Perkiraan: harga slot0 × (1 - fee),
 * TANPA dampak harga (price impact ~0 untuk micro-trade $1 di pool $360rb).
 * Dipakai untuk proposal mainnet; eksekusi nyata tetap memakai amountOutMinimum
 * dari quote ini + slippage. Jujur dicatat sebagai "perkiraan slot0".
 */
export async function quoteFromSlot0(
  chain: { id: number; rpcUrls?: { default: { http: string[] } } } | import('viem').Chain,
  pool: `0x${string}`,
  tokenIn: `0x${string}`,
  tokenOut: `0x${string}`,
  amountIn: bigint,
  fee: number,
  slippageBps: number,
  decIn: number,
  decOut: number,
): Promise<Quote & { method: 'slot0-estimate' }> {
  const client = createPublicClient({ chain: chain as import('viem').Chain, transport: http() });
  const [s0] = await client.readContract({
    address: pool,
    abi: slipstreamSlot0Abi,
    functionName: 'slot0',
  });
  const Q96 = 2n ** 96n;
  const sp = BigInt(s0);
  // raw = tokenOut per tokenIn (unit mentah), arah tergantung urutan token.
  // tokenIn/tokenOut diurutkan berdasarkan alamat (token0 < token1).
  const inIsToken0 = tokenIn.toLowerCase() < tokenOut.toLowerCase();
  const rawScaled = (sp * sp * 10n ** 18n) / (Q96 * Q96); // token1 per token0, skala 1e18
  const raw = Number(rawScaled) / 1e18;
  // Harga tokenOut per tokenIn (unit utuh):
  //  bila in=token0, out=token1: out/in = raw * 10^(decIn-decOut)
  //  bila in=token1, out=token0: out/in = (1/raw) * 10^(decIn-decOut)
  const priceOutPerIn = inIsToken0
    ? raw * 10 ** (decIn - decOut)
    : (1 / raw) * 10 ** (decIn - decOut);
  // amountOut (unit terkecil tokenOut) = amountIn (unit terkecil) dikonversi:
  //  amountIn utuh = amountIn / 10^decIn; out utuh = in utuh * price; out kecil = out utuh * 10^decOut
  const amountOut =
    (amountIn * BigInt(Math.floor(priceOutPerIn * 1e12)) * BigInt(10 ** decOut)) /
    (BigInt(10 ** decIn) * 1_000_000_000_000n);
  // Potong fee pool (fee dalam satuan 1e-6, mis. 219 = 0,0219%).
  const feeBps = Math.round((fee / 1_000_000) * 10_000);
  const afterFee = (amountOut * BigInt(10_000 - Math.min(feeBps, 10_000))) / 10_000n;
  const amountOutMinimum = (afterFee * BigInt(10_000 - slippageBps)) / 10_000n;
  return { amountIn, amountOut: afterFee, amountOutMinimum, fee, slippageBps, method: 'slot0-estimate' };
}
