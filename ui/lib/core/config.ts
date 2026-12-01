/**
 * StockScout — konfigurasi & alamat yang terverifikasi on-chain.
 *
 * Semua alamat di bawah ini DIVERIFIKASI langsung via Base RPC pada 1 Des 2026:
 * - USDC: symbol "USDC", name "USD Coin", 6 desimal, totalSupply ~4,23 miliar
 *   (alamat yang beredar di memori "…029029" SALAH — tidak ada kontrak di sana).
 * - Pool Slipstream Aerodrome: slot0() dibaca langsung, harga cocok dengan
 *   DexScreener dalam 0,02%.
 * - B20 token: uiMultiplier() = 1e18 (multiplier 1,0), balanceOfUI() ada.
 */
export const BASE_RPC_MAINNET = process.env.BASE_RPC_URL ?? 'https://mainnet.base.org';
export const BASE_RPC_SEPOLIA = process.env.BASE_SEPOLIA_RPC_URL ?? 'https://sepolia.base.org';
export const BASE_CHAIN_ID = 8453;
export const BASE_SEPOLIA_CHAIN_ID = 84532;

/** USDC (native) di Base — terverifikasi on-chain 1 Des 2026. */
export const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as const;
/** WETH di Base. */
export const WETH_BASE = '0x4200000000000000000000000000000000000006' as const;

export const TOKENIZED_STOCKS_API = 'https://api.coinbase.com/v1/tokenized-stocks';

/** Token saham yang dipantau StockScout (B20, Coinbase). */
export interface TrackedStock {
  ticker: string;
  symbol: string;
  name: string;
  contract: `0x${string}`;
  /** Alamat feed Chainlink NAV (dari /nav-feeds API). */
  navFeed: `0x${string}`;
  /** Pool Slipstream Aerodrome utama (TSLAc/USDC dst.) — likuiditas terbesar. */
  poolSlipstream: `0x${string}`;
  /** Pool Aerodrome kedua (fee 500) — pembanding venue. */
  poolAlt?: `0x${string}`;
}

export const TRACKED_STOCKS: TrackedStock[] = [
  {
    ticker: 'TSLA',
    symbol: 'TSLAc',
    name: 'Tesla Inc.',
    contract: '0xb2000000000000000000001e800a7f5189430cD0',
    navFeed: '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4',
    poolSlipstream: '0x7A33000372f3F028f074182CCb9d16cBEEfBF920',
    poolAlt: '0x469337fDcc5E8f38e2E4B670B04F57865D13a7BB',
  },
  {
    ticker: 'NVDA',
    symbol: 'NVDAc',
    name: 'NVIDIA Corporation',
    contract: '0xb20000000000000000000078ee7ce2fE4908108C',
    navFeed: '0x04689a41629776563E6822F76f2e57D148d28513',
    poolSlipstream: '0xF668e21993f0ACd7ab00BB1cFbAeD0df28A3C8EC',
  },
  {
    ticker: 'AAPL',
    symbol: 'AAPLc',
    name: 'Apple Inc.',
    contract: '0xb200000000000000000000C2e324d24d7eEcd1fb',
    navFeed: '0x787f13dEa48Db0897CbCDD985de77809D837F988',
    poolSlipstream: '0xF5FCB9CDAFcE67d50AfEf298F88E709d2B946BA6',
  },
];

export function getTrackedStock(ticker: string): TrackedStock | undefined {
  return TRACKED_STOCKS.find((s) => s.ticker.toUpperCase() === ticker.toUpperCase());
}
