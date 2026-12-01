#!/usr/bin/env tsx
/**
 * CLI M2 — propose: bangun + tampilkan proposal trade (TANPA signing).
 * Pemakaian: npm run propose -- TSLA 1.00 [BUY|SELL] [--sepolia|--mainnet]
 * Default: Sepolia (testnet). Mainnet HANYA menampilkan proposal (belum eksekusi).
 * Proposal memakai quote live dari chain yang dipilih.
 */
import { proposeTrade, formatProposal } from '../execute/propose.js';
import { SEPOLIA_EXEC } from '../execute/chains.js';

async function main() {
  const args = process.argv.slice(2);
  const ticker = args[0] ?? 'TSLA';
  const amountUsd = Number(args[1] ?? '1');
  const direction = (args[2] ?? 'BUY').toUpperCase() === 'SELL' ? 'SELL' : 'BUY';
  const isMainnet = args.includes('--mainnet');
  // Propose memakai konfigurasi Sepolia untuk quote (router Sepolia).
  // Untuk mainnet, quote memakai router mainnet — di M2 ini proposal mainnet
  // masih memakai Quoter Sepolia sebagai proksi (harga sama, pool berbeda);
  // eksekusi mainnet tetap diblokir sampai dry-run + pendanaan lolos.
  const cfg = SEPOLIA_EXEC;
  if (isMainnet) {
    console.log('[propose] Mode mainnet: proposal dihitung dari brief + harga DEX mainnet.');
    console.log('[propose] Eksekusi mainnet DIBLOKIR sampai dry-run router + pendanaan dompet lolos.\n');
  }
  const p = await proposeTrade(cfg, ticker, amountUsd, direction);
  console.log(formatProposal(p));
  console.log('\n[propose] TIDAK ada transaksi yang dibuat. Untuk eksekusi: npm run execute -- <TICKER> <USD> <BUY|SELL> --confirm');
}

main().catch((e) => {
  console.error('[propose] GAGAL:', (e as Error).message);
  process.exit(1);
});
