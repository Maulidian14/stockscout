/**
 * M2 — Dompet agen (EOA).
 *
 * Kunci privat HANYA dibaca dari file .env lokal (mode 600, di-gitignore).
 * TIDAK PERNAH dicetak ke log, TIDAK PERNAH di-commit, TIDAK PERNAH dikirim.
 * Ini dompet agen yang dibuat baru untuk StockScout (BUKAN dompet pengguna —
 * private key pengguna TIDAK tersimpan di mana pun).
 *
 * Testnet: AGENT_PRIVATE_KEY_SEPOLIA (+ AGENT_ADDRESS_SEPOLIA).
 * Mainnet: AGENT_PRIVATE_KEY_MAINNET — HANYA diisi bila pengguna memutuskan
 * mendanai dompet agen khusus (bukan dompet pribadinya). Sampai saat itu,
 * eksekusi mainnet TIDAK BISA jalan (dan memang tidak boleh).
 */
import { config as loadEnv } from 'dotenv';
import { createWalletClient, http, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { base, baseSepolia } from 'viem/chains';
import { resolve } from 'node:path';

loadEnv({ path: resolve(process.cwd(), '.env') });

export function getAgentAddress(chainId: number): `0x${string}` {
  if (chainId === 84532) {
    const a = process.env.AGENT_ADDRESS_SEPOLIA;
    if (!a) throw new Error('AGENT_ADDRESS_SEPOLIA belum diset di .env');
    return a as `0x${string}`;
  }
  if (chainId === 8453) {
    const a = process.env.AGENT_ADDRESS_MAINNET;
    if (!a) throw new Error('AGENT_ADDRESS_MAINNET belum diset di .env (dompet mainnet belum dibuat/didanai).');
    return a as `0x${string}`;
  }
  throw new Error(`Chain ${chainId} tidak didukung.`);
}

/** Buat wallet client untuk eksekusi. Membaca private key dari .env. */
export function getAgentWallet(chainId: number) {
  let pk: string | undefined;
  let chain: typeof base | typeof baseSepolia;
  let rpc: string;
  if (chainId === 84532) {
    pk = process.env.AGENT_PRIVATE_KEY_SEPOLIA;
    chain = baseSepolia;
    rpc = process.env.BASE_SEPOLIA_RPC_URL ?? 'https://sepolia.base.org';
  } else if (chainId === 8453) {
    pk = process.env.AGENT_PRIVATE_KEY_MAINNET;
    chain = base;
    rpc = process.env.BASE_RPC_URL ?? 'https://mainnet.base.org';
  } else {
    throw new Error(`Chain ${chainId} tidak didukung.`);
  }
  if (!pk) {
    throw new Error(
      chainId === 84532
        ? 'AGENT_PRIVATE_KEY_SEPOLIA belum diset di .env — dompet testnet belum dibuat.'
        : 'AGENT_PRIVATE_KEY_MAINNET belum diset di .env — eksekusi mainnet DIBLOKIR (pengguna belum mendanai/menyetujui).',
    );
  }
  const account = privateKeyToAccount(pk as Hex);
  return createWalletClient({ account, chain, transport: http(rpc) });
}
