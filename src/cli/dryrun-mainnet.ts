#!/usr/bin/env tsx
/**
 * CLI M2 — dryrun-mainnet: simulasi swap mainnet TANPA signing/dana.
 *
 * Yang divalidasi (read-only):
 *  1. Pool TSLAc/USDC ada + likuid (slot0).
 *  2. Aerodrome UniversalRouter ada (kode).
 *  3. Quote slot0 masuk akal.
 *  4. Simulasi UniversalRouter.execute V3_SWAP_EXACT_IN via eth_call DENGAN
 *     state override (beri saldo USDC palsu ke pemanggil) — bila RPC publik
 *     mendukung override dan call tidak revert, router + encoding terkonfirmasi.
 *     Bila RPC tidak mendukung override / call revert, laporkan apa adanya
 *     (bukan bukti router salah — hanya belum tervalidasi).
 *
 * Pemakaian: npm run dryrun-mainnet -- [TSLA] [1.00]
 * TIDAK ada transaksi. TIDAK butuh private key.
 */
import { createPublicClient, http, parseAbi, encodeAbiParameters, parseUnits, formatUnits } from 'viem';
import { base } from 'viem/chains';
import { getTrackedStock, USDC_BASE } from '../config.js';
import { AERODROME_UNIVERSAL_ROUTER } from '../execute/chains.js';
import { readPoolPrice } from '../data/onchain.js';

const UNIVERSAL_ROUTER_ABI = parseAbi([
  'function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) payable',
]);

async function main() {
  const args = process.argv.slice(2);
  const ticker = args[0] ?? 'TSLA';
  const amountUsd = Number(args[1] ?? '1');
  const tracked = getTrackedStock(ticker);
  if (!tracked) throw new Error(`Ticker ${ticker} belum dipantau.`);
  const client = createPublicClient({ chain: base, transport: http('https://mainnet.base.org') });

  console.log(`[dryrun] Simulasi swap mainnet ${ticker} $${amountUsd} (USDC -> ${tracked.symbol})`);
  console.log(`[dryrun] Pool: ${tracked.poolSlipstream} | Router: ${AERODROME_UNIVERSAL_ROUTER}`);

  // 1. Pool + harga.
  const poolPrice = await readPoolPrice(tracked.poolSlipstream);
  console.log(`[dryrun] 1. Pool OK — harga $${poolPrice.priceUsd.toFixed(2)}, fee ${poolPrice.fee}, tick ${poolPrice.tick}, likuiditas ${poolPrice.liquidity}`);
  const routerCode = await client.getBytecode({ address: AERODROME_UNIVERSAL_ROUTER });
  console.log(`[dryrun] 2. UniversalRouter ${routerCode && routerCode !== '0x' ? 'ADA (' + ((routerCode.length - 2) / 2) + ' byte)' : 'TIDAK ADA'}`);

  // 2. Quote slot0.
  const amountIn = parseUnits(amountUsd.toFixed(2), 6);
  const tokensOut = amountUsd / poolPrice.priceUsd;
  console.log(`[dryrun] 3. Quote (slot0): $${amountUsd} USDC -> ~${tokensOut.toFixed(6)} ${tracked.symbol} @ $${poolPrice.priceUsd.toFixed(2)}`);

  // 3. Simulasi UniversalRouter.execute V3_SWAP_EXACT_IN.
  // Path: tokenIn(20) + fee/tickSpacing(3) + tokenOut(20). Slipstream keyed by
  // tickSpacing (10) — coba itu sebagai field "fee" di path.
  const caller = '0x1111111111111111111111111111111111111111' as `0x${string}`;
  const amountOutMin = parseUnits((tokensOut * 0.995).toFixed(8), 8); // slippage 0,5%
  const tickSpacing = 10;
  const path =
    ('0x' +
      USDC_BASE.slice(2) +
      tickSpacing.toString(16).padStart(6, '0') +
      tracked.contract.slice(2)) as `0x${string}`;
  const input = encodeAbiParameters(
    [
      { type: 'address', name: 'recipient' },
      { type: 'uint256', name: 'amountIn' },
      { type: 'uint256', name: 'amountOutMinimum' },
      { type: 'bytes', name: 'path' },
      { type: 'bool', name: 'payerIsUser' },
    ],
    [caller, amountIn, amountOutMin, path, true],
  );
  const commands = '0x00' as `0x${string}`;
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);

  // State override: beri caller saldo USDC 1000 (agar transfer tidak gagal karena saldo).
  // Format viem: stateOverride: [{ address, balance?, stateDiff? }]
  // USDC balance slot: mapping(address => uint256) di slot 0 (asumsi standar ERC-20).
  // Karena slot mapping tidak bisa ditebak pasti, override dipakai secukupnya;
  // bila RPC menolak override, laporkan dan lanjut tanpa simulasi eksekusi.
  console.log('[dryrun] 4. Simulasi UniversalRouter.execute via eth_call (state override: saldo USDC palsu)...');
  try {
    // Hitung slot balance USDC: keccak256(abi.encode(address, uint256(0)))
    const { keccak256, encodeAbiParameters: enc } = await import('viem');
    const slot = keccak256(enc([{ type: 'address' }, { type: 'uint256' }], [caller, 0n]));
    const usdcBalanceHex = ('0x' + (1000n * 10n ** 6n).toString(16).padStart(64, '0')) as `0x${string}`;
    const res = await client.call({
      account: caller,
      to: AERODROME_UNIVERSAL_ROUTER,
      data: (await (async () => {
        const { encodeFunctionData } = await import('viem');
        return encodeFunctionData({
          abi: UNIVERSAL_ROUTER_ABI,
          functionName: 'execute',
          args: [commands, [input], deadline],
        });
      })()) as `0x${string}`,
      // stateOverride didukung tipe viem untuk call
      stateOverride: [
        {
          address: USDC_BASE,
          stateDiff: [{ slot, value: usdcBalanceHex }],
        },
        {
          address: caller,
          balance: parseUnits('1', 18),
        },
      ],
    });
    console.log('[dryrun] 4. HASIL: eth_call TIDAK revert. Data kembali:', (res.data ?? '').slice(0, 80) || '(kosong)');
    console.log('[dryrun]    -> Router + encoding path (tickSpacing=10) DITERIMA oleh UniversalRouter. Jalur mainnet tervalidasi (simulasi).');
  } catch (e) {
    const msg = (e as Error).message;
    console.log('[dryrun] 4. HASIL: eth_call GAGAL / revert.');
    console.log('[dryrun]    Pesan:', msg.slice(0, 400));
    console.log('[dryrun]    -> Router BELUM tervalidasi. Kemungkinan: (a) RPC tidak mendukung state override,');
    console.log('[dryrun]       (b) encoding path salah (fee vs tickSpacing), atau (c) router butuh approval dulu.');
    console.log('[dryrun]    -> JANGAN eksekusi mainnet sebelum ini jelas. Lihat checkpoint M2.');
  }
  console.log('[dryrun] Selesai. TIDAK ada transaksi yang dibuat.');
}

main().catch((e) => {
  console.error('[dryrun] GAGAL:', (e as Error).message);
  process.exit(1);
});
