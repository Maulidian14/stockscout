#!/usr/bin/env tsx
/**
 * CLI M2 — execute: jalankan trade TSLAc (MAINNET).
 * Pemakaian: npm run execute -- TSLA 1.00 BUY --confirm
 *
 * STATUS M2: MAINNET DIBLOKIR. Alasan:
 *  1. Dompet mainnet belum didanai (AGENT_PRIVATE_KEY_MAINNET belum ada di .env).
 *  2. Router produksi (Aerodrome UniversalRouter) belum divalidasi via dry-run
 *     untuk pool factory baru (0x9cb22058...).
 * CLI ini menampilkan proposal + alasan blokir, lalu berhenti. TIDAK ada transaksi.
 *
 * Untuk uji mesin eksekusi di testnet, pakai: npm run test-swap-sepolia [--confirm]
 * (WETH -> USDC di Base Sepolia — pola exactInputSingle yang sama).
 */
import { proposeTrade, formatProposal } from '../execute/propose.js';
import { SEPOLIA_EXEC } from '../execute/chains.js';

async function main() {
  const args = process.argv.slice(2);
  const ticker = args[0] ?? 'TSLA';
  const amountUsd = Number(args[1] ?? '1');
  const direction = (args[2] ?? 'BUY').toUpperCase() === 'SELL' ? 'SELL' : 'BUY';
  const confirmed = args.includes('--confirm');

  const proposal = await proposeTrade(SEPOLIA_EXEC, ticker, amountUsd, direction);
  console.log(formatProposal(proposal));
  console.log('');
  console.log('[execute] MAINNET DIBLOKIR di M2 (checkpoint — lihat build-progress.md):');
  console.log('[execute]  1. Dompet mainnet belum didanai — AGENT_PRIVATE_KEY_MAINNET belum ada di .env.');
  console.log('[execute]  2. Router produksi belum divalidasi via dry-run untuk pool factory baru.');
  console.log('[execute] TIDAK ada transaksi yang dibuat.' + (confirmed ? ' (flag --confirm diabaikan selama blokir aktif.)' : ''));
  process.exit(2);
}

main().catch((e) => {
  console.error('[execute] GAGAL:', (e as Error).message);
  process.exit(1);
});
