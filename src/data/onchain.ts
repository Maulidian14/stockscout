/**
 * M0 — Pembacaan on-chain Base via viem (read-only, tanpa private key).
 *
 * Yang dibaca:
 * - Token B20: symbol/decimals/totalSupply, uiMultiplier() (18 desimal),
 *   balanceOfUI(address) (saldo dalam unit setara saham).
 * - Feed Chainlink NAV: latestRoundData() (AggregatorV3, 8 desimal).
 * - Pool Aerodrome Slipstream (CL): slot0() -> harga USDC per token saham.
 *
 * CATATAN: slot0() Slipstream mengembalikan 6 nilai (tanpa feeProtocol) —
 * ABI Uniswap V3 standar (7 nilai) GAGAL decode di pool ini. Sudah diverifikasi
 * dengan raw eth_call pada 1 Des 2026.
 */
import { createPublicClient, http, parseAbi, formatUnits } from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { BASE_RPC_MAINNET, BASE_RPC_SEPOLIA, USDC_BASE } from '../config.js';

export const baseClient = createPublicClient({
  chain: base,
  transport: http(BASE_RPC_MAINNET),
});
export const sepoliaClient = createPublicClient({
  chain: baseSepolia,
  transport: http(BASE_RPC_SEPOLIA),
});

const b20Abi = parseAbi([
  'function symbol() view returns (string)',
  'function name() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function uiMultiplier() view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
  'function balanceOfUI(address account) view returns (uint256)',
]);

const chainlinkAbi = parseAbi([
  'function decimals() view returns (uint8)',
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
]);

/** slot0 Slipstream: 6 nilai (tanpa feeProtocol). */
const slipstreamAbi = parseAbi([
  'function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, bool unlocked)',
  'function liquidity() view returns (uint128)',
  'function token0() view returns (address)',
  'function token1() view returns (address)',
  'function fee() view returns (uint24)',
  'function tickSpacing() view returns (int24)',
]);

export interface B20OnChain {
  symbol: string;
  name: string;
  decimals: number;
  totalSupply: number; // dalam unit token
  /** Multiplier saat ini (1 token = multiplier saham). 1e18 = 1,0. */
  multiplier: number;
}

export async function readB20(contract: `0x${string}`): Promise<B20OnChain> {
  const [symbol, name, decimals, totalSupply, multRaw] = await Promise.all([
    baseClient.readContract({ address: contract, abi: b20Abi, functionName: 'symbol' }),
    baseClient.readContract({ address: contract, abi: b20Abi, functionName: 'name' }),
    baseClient.readContract({ address: contract, abi: b20Abi, functionName: 'decimals' }),
    baseClient.readContract({ address: contract, abi: b20Abi, functionName: 'totalSupply' }),
    baseClient.readContract({ address: contract, abi: b20Abi, functionName: 'uiMultiplier' }),
  ]);
  return {
    symbol,
    name,
    decimals,
    totalSupply: Number(formatUnits(totalSupply, decimals)),
    multiplier: Number(formatUnits(multRaw, 18)),
  };
}

/** Saldo token dalam unit setara saham (balanceOfUI). */
export async function readBalanceOfUI(
  contract: `0x${string}`,
  account: `0x${string}`,
): Promise<number> {
  const raw = await baseClient.readContract({
    address: contract,
    abi: b20Abi,
    functionName: 'balanceOfUI',
    args: [account],
  });
  const dec = await baseClient.readContract({
    address: contract,
    abi: b20Abi,
    functionName: 'decimals',
  });
  return Number(formatUnits(raw, dec));
}

export interface NavFeedOnChain {
  /** NAV per saham (USD), dari feed Chainlink. */
  navUsd: number;
  updatedAt: Date;
  roundId: bigint;
}

/** Baca NAV langsung dari feed Chainlink (bukan dari API) — verifikasi silang. */
export async function readNavFeed(feed: `0x${string}`): Promise<NavFeedOnChain> {
  const [dec, round] = await Promise.all([
    baseClient.readContract({ address: feed, abi: chainlinkAbi, functionName: 'decimals' }),
    baseClient.readContract({ address: feed, abi: chainlinkAbi, functionName: 'latestRoundData' }),
  ]);
  const [, answer, , updatedAt] = round;
  return {
    navUsd: Number(formatUnits(answer, dec)),
    updatedAt: new Date(Number(updatedAt) * 1000),
    roundId: round[0],
  };
}

export interface PoolPrice {
  pool: `0x${string}`;
  /** Harga USDC per 1 token saham, dibaca dari slot0 on-chain. */
  priceUsd: number;
  tick: number;
  /** Fee pool saat ini (Slipstream memakai dynamic fee; satuan 1e-6). */
  fee: number;
  tickSpacing: number;
  liquidity: string;
  token0: string;
  token1: string;
}

/**
 * Harga USDC per token saham dari pool Slipstream (slot0).
 * token0 = USDC (6 des), token1 = saham (8 des) di semua pool yang dipantau.
 * Rumus: raw = (sqrtPriceX96 / 2^96)^2 = token1 per token0 (raw);
 * USDC per saham = (1/raw) * 10^(decSaham - decUSDC).
 */
export async function readPoolPrice(pool: `0x${string}`): Promise<PoolPrice> {
  const [s0, liq, t0, t1, fee, ts] = await Promise.all([
    baseClient.readContract({ address: pool, abi: slipstreamAbi, functionName: 'slot0' }),
    baseClient.readContract({ address: pool, abi: slipstreamAbi, functionName: 'liquidity' }),
    baseClient.readContract({ address: pool, abi: slipstreamAbi, functionName: 'token0' }),
    baseClient.readContract({ address: pool, abi: slipstreamAbi, functionName: 'token1' }),
    baseClient.readContract({ address: pool, abi: slipstreamAbi, functionName: 'fee' }),
    baseClient.readContract({ address: pool, abi: slipstreamAbi, functionName: 'tickSpacing' }),
  ]);
  const Q96 = 2n ** 96n;
  const sp = BigInt(s0[0]);
  // raw (token1 per token0) dengan presisi BigInt, skala 1e18
  const rawScaled = (sp * sp * 10n ** 18n) / (Q96 * Q96);
  const raw = Number(rawScaled) / 1e18;
  const token0IsStock = t0.toLowerCase().startsWith('0xb2');
  // decUSDC=6, decSaham=8
  const priceUsd = token0IsStock
    ? raw * 10 ** (8 - 6)
    : (1 / raw) * 10 ** (8 - 6);
  return {
    pool,
    priceUsd,
    tick: s0[1],
    fee,
    tickSpacing: ts,
    liquidity: liq.toString(),
    token0: t0,
    token1: t1,
  };
}

export interface PoolBalances {
  pool: `0x${string}`;
  /** Saldo USDC di pool (unit USDC). */
  usdc: number;
  /** Saldo token saham di pool (unit token). */
  stock: number;
  /** Nilai total pool dalam USD (USDC + saham × harga). */
  tvlUsd: number;
}

const erc20Abi = parseAbi([
  'function balanceOf(address account) view returns (uint256)',
  'function decimals() view returns (uint8)',
]);

/**
 * TVL pool dari saldo ERC-20 yang dipegang kontrak pool (on-chain).
 * Untuk pool CL, ini mencakup likuiditas aktif + non-aktif — dipakai sebagai
 * proksi kedalaman (cukup untuk micro-trade $0,50–$1,00).
 */
export async function readPoolBalances(
  pool: `0x${string}`,
  stockContract: `0x${string}`,
  stockPriceUsd: number,
): Promise<PoolBalances> {
  const [usdcRaw, stockRaw] = await Promise.all([
    baseClient.readContract({
      address: USDC_BASE,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [pool],
    }),
    baseClient.readContract({
      address: stockContract,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [pool],
    }),
  ]);
  const usdc = Number(formatUnits(usdcRaw, 6));
  const stock = Number(formatUnits(stockRaw, 8));
  return { pool, usdc, stock, tvlUsd: usdc + stock * stockPriceUsd };
}

export { USDC_BASE };
