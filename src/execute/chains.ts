/**
 * M2 — Konfigurasi rantai + router eksekusi.
 *
 * Dua jalur:
 *  - TESTNET (Base Sepolia, 84532): Uniswap V3 SwapRouter02 + QuoterV2
 *    (alamat resmi dari developers.uniswap.org, terverifikasi ada kodenya).
 *    Dipakai untuk menguji mesin eksekusi dengan dana testnet.
 *  - MAINNET (Base, 8453): Aerodrome (Slipstream = pool CL gaya Uniswap V3).
 *    Router produksi masih harus divalidasi via dry-run (lihat swap.ts):
 *    pool TSLAc berasal dari factory "Aero" baru (0x9cb22058...) yang TIDAK
 *    cocok dengan factory router Slipstream lama — jadi eksekusi mainnet
 *    memakai UniversalRouter (routing berdasarkan alamat pool, bukan factory).
 *    JANGAN eksekusi mainnet sebelum dry-run lolos + pengguna mendanai.
 */
import { base, baseSepolia } from 'viem/chains';

export interface ChainExecutionConfig {
  chain: typeof base | typeof baseSepolia;
  /** Router V3-style (exactInputSingle). */
  swapRouter: `0x${string}`;
  quoter: `0x${string}`;
  usdc: `0x${string}`;
  weth: `0x${string}`;
  /** Alamat factory V3 (untuk lookup pool). */
  factory: `0x${string}`;
  explorerTx: (hash: string) => string;
}

export const SEPOLIA_EXEC: ChainExecutionConfig = {
  chain: baseSepolia,
  swapRouter: '0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4',
  quoter: '0xC5290058841028F1614F3A6F0F5816cAd0df5E27',
  usdc: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
  weth: '0x4200000000000000000000000000000000000006',
  factory: '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24',
  explorerTx: (h) => `https://sepolia.basescan.org/tx/${h}`,
};

/** Router Universal Aerodrome (mainnet) — untuk swap pool CL via alamat pool. */
export const AERODROME_UNIVERSAL_ROUTER = '0x6Cb442acF35158D5eDa88fe602221b67B400Be3E' as const;
/** Router V2 Aerodrome (mainnet) — hanya untuk pool sAMM (tidak ada pool V2 TSLAc). */
export const AERODROME_V2_ROUTER = '0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43' as const;
export const AERODROME_V2_FACTORY = '0x420DD381b31aEf6683db6B902084cB0FFECe40Da' as const;

/** Batas keamanan eksekusi (hardcode, tidak bisa diubah tanpa edit kode). */
export const EXECUTION_LIMITS = {
  /** Maksimal USD per swap. */
  maxUsdPerSwap: 1.0,
  /** Maksimal total USD (semua swap mainnet, kumulatif). */
  maxTotalUsd: 5.0,
  /** Slippage maksimum (basis poin): 100 = 1%. */
  maxSlippageBps: 100,
  /** Deadline swap (detik dari sekarang). */
  deadlineSeconds: 600,
} as const;
