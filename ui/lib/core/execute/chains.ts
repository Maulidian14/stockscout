/**
 * M2 — Konfigurasi rantai + router eksekusi.
 *
 * Dua jalur:
 *  - TESTNET (Base Sepolia, 84532): Uniswap V3 SwapRouter02 + QuoterV2
 *    (alamat resmi dari developers.uniswap.org, terverifikasi ada kodenya).
 *    Dipakai untuk menguji mesin eksekusi dengan dana testnet.
 *  - MAINNET (Base, 8453): Aero Slipstream (pool CL gaya Uniswap V3).
 *    Router produksi = **Aero SwapRouter** (0x9Ee3...) — TERVVALIDASI via
 *    dry-run eth_call 1 Des 2026 (exactInputSingle USDC->TSLAc $1 tidak
 *    revert, amountOut 0,0024193 TSLAc). SwapRouter ini memakai factory
 *    BARU (0x9cb22058...) dan membaca poolImplementation() dari factory
 *    saat runtime, sehingga menemukan pool factory baru.
 *    UniversalRouter LAMA (0x6Cb4...) TIDAK BISA dipakai: sumbernya
 *    membuktikan computePoolAddress memakai factory + implementation
 *    immutables MILIKNYA SENDIRI (factory lama 0x5e7B...), dan dry-run
 *    execute-nya REVERT untuk pool kita. JANGAN dipakai.
 *    JANGAN eksekusi mainnet sebelum dompet didanai + persetujuan pengguna.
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

/** Router Universal Aerodrome LAMA (mainnet) — TIDAK BISA DIPAKAI untuk pool factory baru (terbukti 1 Des 2026: dry-run execute REVERT; sumbernya memakai factory lama 0x5e7B... sebagai immutable). JANGAN dipakai. */
export const AERODROME_UNIVERSAL_ROUTER = '0x6Cb442acF35158D5eDa88fe602221b67B400Be3E' as const;
/** Router BARU (Aero, pasca-merger 21 Okt 2026) — TERVVALIDASI via dry-run 1 Des 2026. Sumber resmi: app.aero.xyz/docs/security/ (Aero Slipstream > SwapRouter). */
export const AERO_SWAP_ROUTER = '0x9Ee35Bf1bd69a03c6F0393582030fCe8Bb93D418' as const;
/** Metarouter Aero (mainnet) — router generasi baru (execute). Belum divalidasi; SwapRouter di atas sudah cukup untuk exactInputSingle. */
export const AERO_METAROUTER = '0x0fEf9e88A7b76BCDBF451780C6774FE32965Ee98' as const;
/** Factory CL BARU (Aero) — pool TSLAc/NVDAc/AAPLc berasal dari sini. */
export const AERO_CL_FACTORY = '0x9CB220581b91b0C83223012FE69688b92aD07a76' as const;
/** Router V2 Aerodrome (mainnet) — hanya untuk pool sAMM (tidak ada pool V2 TSLAc). */
export const AERODROME_V2_ROUTER = '0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43' as const;
export const AERODROME_V2_FACTORY = '0x420DD381b31aEf6683db6B902084cB0FFECe40Da' as const;

/** Konfigurasi eksekusi MAINNET (Base, 8453) — Aero SwapRouter (tervalidasi). Quoter: tidak ada Quoter resmi yang cocok dengan factory baru; quote memakai slot0 (lihat quote.ts). */
export const MAINNET_EXEC: ChainExecutionConfig = {
  chain: base,
  swapRouter: AERO_SWAP_ROUTER,
  quoter: '0x0000000000000000000000000000000000000000', // tidak dipakai (quote via slot0)
  usdc: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  weth: '0x4200000000000000000000000000000000000006',
  factory: AERO_CL_FACTORY,
  explorerTx: (h) => `https://basescan.org/tx/${h}`,
};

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
