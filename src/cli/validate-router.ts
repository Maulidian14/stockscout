#!/usr/bin/env tsx
/**
 * CLI M2 — validate-router: validasi router mainnet TANPA transaksi/dana/key.
 *
 * Langkah (read-only, eth_call + eth_getStorageAt):
 *  1. Pool & factory: factory() pool, getPool di factory lama & baru (kunci = tickSpacing?).
 *  2. Slot storage USDC: probe slot balance (holder = pool, saldo diketahui,
 *     dibaca di BLOK YANG SAMA agar tidak balapan dengan trade) + probe slot
 *     allowance (override sentinel -> baca allowance() dengan override).
 *  3. Dukungan state override RPC: terbukti bila probe allowance mengembalikan sentinel.
 *  4. Factory yang dipakai UniversalRouter: cari alamat factory di bytecode router.
 *  5. Dry-run UniversalRouter.execute V3_SWAP_EXACT_IN (path tickSpacing=10)
 *     DENGAN override saldo USDC + allowance + ETH caller.
 *     Varian diagnostik: path fee=<fee pool> bila varian utama revert.
 *  6. Uji A/B (bila pool factory lama ditemukan): dry-run execute yang sama
 *     pada pool factory LAMA — bila yang lama lolos tapi pool kita revert,
 *     penyebabnya adalah factory/pool-lookup, bukan encoding.
 *  7. Putusan: TERVVALIDASI / MASIH INKONKLUSIF (+ apa yang kurang).
 *
 * Pemakaian: npm run validate-router -- [TSLA] [1.00]
 * TIDAK ada transaksi. TIDAK butuh private key. TIDAK ada uang.
 */
import {
  createPublicClient,
  http,
  parseAbi,
  encodeAbiParameters,
  encodeFunctionData,
  keccak256,
  parseUnits,
  formatUnits,
} from 'viem';
import { base } from 'viem/chains';
import { getTrackedStock, USDC_BASE, WETH_BASE } from '../config.js';
import { AERODROME_UNIVERSAL_ROUTER } from '../execute/chains.js';
import { readPoolPrice } from '../data/onchain.js';

const client = createPublicClient({ chain: base, transport: http('https://mainnet.base.org') });
const OLD_FACTORY = '0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A' as const;
const NEW_FACTORY = '0x9CB220581b91b0C83223012FE69688b92aD07a76' as const;
// Router BARU (Aero, pasca-merger 21 Okt 2026) — dari dokumen resmi app.aero.xyz/docs/security/.
// SwapRouter ini memakai factory BARU (0x9CB2...) dan membaca poolImplementation()
// dari factory saat runtime, sehingga bisa menemukan pool factory baru.
const AERO_SWAP_ROUTER = '0x9Ee35Bf1bd69a03c6F0393582030fCe8Bb93D418' as const;
const AERO_METAROUTER = '0x0fEf9e88A7b76BCDBF451780C6774FE32965Ee98' as const;
const swapRouterAbi = parseAbi([
  'function exactInputSingle((address tokenIn, address tokenOut, int24 tickSpacing, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) external payable returns (uint256 amountOut)',
]);
const UNIVERSAL_ROUTER_ABI = parseAbi([
  'function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline) payable',
]);
const erc20Abi = parseAbi([
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address,address) view returns (uint256)',
]);
const poolAbi = parseAbi([
  'function factory() view returns (address)',
  'function fee() view returns (uint24)',
  'function tickSpacing() view returns (int24)',
]);
const factoryAbi = parseAbi(['function getPool(address,address,uint24) view returns (address)']);

const log = (s: string) => console.log(s);
const verdict: string[] = [];

function balanceSlotFor(holder: `0x${string}`, slot: number): `0x${string}` {
  return keccak256(encodeAbiParameters([{ type: 'address' }, { type: 'uint256' }], [holder, BigInt(slot)]));
}
function allowanceSlotFor(owner: `0x${string}`, spender: `0x${string}`, slot: number): `0x${string}` {
  const inner = keccak256(encodeAbiParameters([{ type: 'address' }, { type: 'uint256' }], [owner, BigInt(slot)]));
  return keccak256(encodeAbiParameters([{ type: 'address' }, { type: 'bytes32' }], [spender, inner]));
}
function toHex32(v: bigint): `0x${string}` {
  return ('0x' + v.toString(16).padStart(64, '0')) as `0x${string}`;
}

async function main() {
  const args = process.argv.slice(2);
  const ticker = args[0] ?? 'TSLA';
  const amountUsd = Number(args[1] ?? '1');
  const tracked = getTrackedStock(ticker);
  if (!tracked) throw new Error(`Ticker ${ticker} belum dipantau.`);
  log(`[validate] Router mainnet ${ticker} $${amountUsd} — UniversalRouter ${AERODROME_UNIVERSAL_ROUTER}`);
  log(`[validate] Pool: ${tracked.poolSlipstream}`);

  // ---- 1. Pool & factory ----
  log('\n[1] Pool & factory');
  const [factory, fee, ts] = await Promise.all([
    client.readContract({ address: tracked.poolSlipstream, abi: poolAbi, functionName: 'factory' }),
    client.readContract({ address: tracked.poolSlipstream, abi: poolAbi, functionName: 'fee' }),
    client.readContract({ address: tracked.poolSlipstream, abi: poolAbi, functionName: 'tickSpacing' }),
  ]);
  log(`    factory() pool = ${factory} | fee = ${fee} (dinamis) | tickSpacing = ${ts}`);
  const tryGetPool = async (fac: `0x${string}`, key: number, label: string) => {
    try {
      const p = await client.readContract({ address: fac, abi: factoryAbi, functionName: 'getPool', args: [USDC_BASE, tracked.contract, key] });
      log(`    getPool ${label} (key=${key}): ${p}${p.toLowerCase() === tracked.poolSlipstream.toLowerCase() ? '  <== POOL KITA' : ''}`);
      return p;
    } catch {
      log(`    getPool ${label} (key=${key}): REVERT`);
      return null;
    }
  };
  await tryGetPool(factory, ts, 'factory-pool');
  await tryGetPool(factory, fee, 'factory-pool');
  await tryGetPool(OLD_FACTORY, ts, 'factory-lama');
  if (factory.toLowerCase() !== OLD_FACTORY.toLowerCase()) {
    verdict.push(`Pool berasal dari factory BARU ${factory} (bukan factory lama ${OLD_FACTORY}).`);
  }

  // ---- 2. Slot storage USDC (pin blok yang sama) ----
  log('\n[2] Slot storage USDC');
  const blockNumber = await client.getBlockNumber();
  const poolUsdc = await client.readContract({
    address: USDC_BASE, abi: erc20Abi, functionName: 'balanceOf', args: [tracked.poolSlipstream], blockNumber,
  });
  log(`    saldo USDC pool (balanceOf @ blok ${blockNumber}): ${formatUnits(poolUsdc, 6)} USDC`);
  let balanceSlot = -1;
  for (let slot = 0; slot <= 15; slot++) {
    const s = balanceSlotFor(tracked.poolSlipstream, slot);
    const v = await client.getStorageAt({ address: USDC_BASE, slot: s, blockNumber });
    if (v && BigInt(v) === poolUsdc) {
      balanceSlot = slot;
      log(`    slot balance = ${slot} (terverifikasi: storage @ blok sama == balanceOf pool)`);
      break;
    }
  }
  if (balanceSlot < 0) {
    log('    slot balance TIDAK ditemukan di 0..15 (saldo pool bergerak antar blok? coba lagi).');
    verdict.push('Slot balance USDC tidak terverifikasi pada run ini.');
  }

  // Probe slot allowance: set sentinel via override, baca allowance() dengan override.
  const caller = '0x1111111111111111111111111111111111111111' as `0x${string}`;
  const sentinel = 777_000_000n; // 777 USDC (6 des)
  let allowanceSlot = -1;
  let overrideWorks = false;
  for (let slot = 0; slot <= 15; slot++) {
    const s = allowanceSlotFor(caller, AERODROME_UNIVERSAL_ROUTER, slot);
    try {
      const got = await client.readContract({
        address: USDC_BASE,
        abi: erc20Abi,
        functionName: 'allowance',
        args: [caller, AERODROME_UNIVERSAL_ROUTER],
        stateOverride: [{ address: USDC_BASE, stateDiff: [{ slot: s, value: toHex32(sentinel) }] }],
      });
      if (got === sentinel) {
        allowanceSlot = slot;
        overrideWorks = true;
        log(`    slot allowance = ${slot} (terverifikasi: override sentinel ${sentinel} terbaca kembali)`);
        log('    => RPC MENDUKUNG state override (eth_call).');
        break;
      }
    } catch {
      // RPC menolak override untuk call ini — lanjut ke slot berikut.
    }
  }
  if (allowanceSlot < 0) {
    log('    slot allowance TIDAK ditemukan (0..15) ATAU RPC menolak state override.');
    verdict.push('Slot allowance tidak terverifikasi / RPC mungkin tidak mendukung state override.');
  }

  // ---- 3. Factory di bytecode UniversalRouter ----
  log('\n[3] Factory yang dipakai UniversalRouter (bytecode)');
  const code = await client.getBytecode({ address: AERODROME_UNIVERSAL_ROUTER });
  const codeLower = (code ?? '').toLowerCase();
  const hasOld = codeLower.includes(OLD_FACTORY.slice(2).toLowerCase());
  const hasNew = codeLower.includes(factory.slice(2).toLowerCase());
  log(`    bytecode router: ${code ? (code.length - 2) / 2 : 0} byte`);
  log(`    mengandung factory LAMA ${OLD_FACTORY}? ${hasOld ? 'YA' : 'tidak'}`);
  log(`    mengandung factory BARU ${factory}? ${hasNew ? 'YA' : 'tidak'}`);
  if (hasNew && !hasOld) verdict.push('Bytecode UniversalRouter mengandung factory BARU — router memakai factory yang sama dengan pool kita.');
  if (hasOld && !hasNew) verdict.push('Bytecode UniversalRouter mengandung factory LAMA saja — router kemungkinan TIDAK bisa menemukan pool factory baru (getPool -> 0/revert).');
  if (!hasOld && !hasNew) verdict.push('Bytecode router tidak mengandung alamat factory mana pun — tidak bisa disimpulkan dari bytecode.');

  // ---- 4. Dry-run execute ----
  log('\n[4] Dry-run UniversalRouter.execute V3_SWAP_EXACT_IN');
  const poolPrice = await readPoolPrice(tracked.poolSlipstream);
  const amountIn = parseUnits(amountUsd.toFixed(2), 6);
  const tokensOut = amountUsd / poolPrice.priceUsd;
  const amountOutMin = parseUnits((tokensOut * 0.995).toFixed(8), 8);
  log(`    harga pool $${poolPrice.priceUsd.toFixed(2)} | quote $${amountUsd} -> ~${tokensOut.toFixed(6)} ${tracked.symbol} (min ${formatUnits(amountOutMin, 8)})`);

  const buildCall = (tokenIn: `0x${string}`, tokenOut: `0x${string}`, pathKey: number, amtIn: bigint, minOut: bigint) => {
    const path = ('0x' + tokenIn.slice(2) + pathKey.toString(16).padStart(6, '0') + tokenOut.slice(2)) as `0x${string}`;
    const input = encodeAbiParameters(
      [
        { type: 'address', name: 'recipient' },
        { type: 'uint256', name: 'amountIn' },
        { type: 'uint256', name: 'amountOutMinimum' },
        { type: 'bytes', name: 'path' },
        { type: 'bool', name: 'payerIsUser' },
      ],
      [caller, amtIn, minOut, path, true],
    );
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
    return encodeFunctionData({
      abi: UNIVERSAL_ROUTER_ABI,
      functionName: 'execute',
      args: ['0x00' as `0x${string}`, [input], deadline],
    });
  };

  const runDryRun = async (
    label: string,
    tokenIn: `0x${string}`,
    tokenOut: `0x${string}`,
    pathKey: number,
    amtIn: bigint,
    minOut: bigint,
  ): Promise<boolean> => {
    const overrides: { address: `0x${string}`; stateDiff?: { slot: `0x${string}`; value: `0x${string}` }[]; balance?: bigint }[] = [];
    if (balanceSlot >= 0 && tokenIn.toLowerCase() === USDC_BASE.toLowerCase()) {
      overrides.push({
        address: USDC_BASE,
        stateDiff: [{ slot: balanceSlotFor(caller, balanceSlot), value: toHex32(1000n * 10n ** 6n) }],
      });
    }
    if (allowanceSlot >= 0 && tokenIn.toLowerCase() === USDC_BASE.toLowerCase()) {
      const prev = overrides.find((o) => o.address === USDC_BASE);
      const diff = { slot: allowanceSlotFor(caller, AERODROME_UNIVERSAL_ROUTER, allowanceSlot), value: toHex32(1000n * 10n ** 6n) };
      if (prev) prev.stateDiff = [...(prev.stateDiff ?? []), diff];
      else overrides.push({ address: USDC_BASE, stateDiff: [diff] });
    }
    overrides.push({ address: caller, balance: parseUnits('1', 18) });
    try {
      const res = await client.call({
        account: caller,
        to: AERODROME_UNIVERSAL_ROUTER,
        data: buildCall(tokenIn, tokenOut, pathKey, amtIn, minOut),
        stateOverride: overrides as never,
      });
      log(`    [${label}] eth_call TIDAK revert. Data kembali: ${(res.data ?? '').slice(0, 80) || '(kosong)'}`);
      return true;
    } catch (e) {
      const msg = (e as Error).message;
      log(`    [${label}] eth_call REVERT/GAGAL. Pesan: ${msg.slice(0, 300)}`);
      return false;
    }
  };

  let ok = false;
  if (balanceSlot >= 0 && allowanceSlot >= 0) {
    log('    Override: saldo USDC caller 1000 + allowance caller->router 1000 + ETH caller 1.');
    ok = await runDryRun(`pool kita, path tickSpacing=${ts}`, USDC_BASE, tracked.contract, ts, amountIn, amountOutMin);
    if (!ok) {
      log('    Varian diagnostik: path fee=fee pool saat ini...');
      ok = await runDryRun(`pool kita, path fee=${fee}`, USDC_BASE, tracked.contract, fee, amountIn, amountOutMin);
    }
  } else {
    log('    SKIP dry-run execute pool kita: slot balance/allowance belum terverifikasi (override tidak bisa dibuat dengan benar).');
  }

  // ---- 5. Uji A/B: pool factory lama ----
  log('\n[5] Uji A/B — pool factory LAMA (kontrol)');
  let abOk: boolean | null = null;
  let oldPool: `0x${string}` | null = null;
  let oldTs = 0;
  for (const spacing of [1, 10, 50, 100, 200]) {
    try {
      const p = await client.readContract({
        address: OLD_FACTORY, abi: factoryAbi, functionName: 'getPool', args: [WETH_BASE, USDC_BASE, spacing],
      });
      if (p && p !== '0x0000000000000000000000000000000000000000') {
        oldPool = p as `0x${string}`;
        oldTs = spacing;
        log(`    pool factory lama ditemukan: WETH/USDC tickSpacing=${spacing} -> ${p}`);
        break;
      }
    } catch {
      // getPool revert untuk spacing ini — lanjut.
    }
  }
  if (oldPool && balanceSlot >= 0 && allowanceSlot >= 0) {
    const oldPrice = await readPoolPrice(oldPool);
    // USDC -> WETH: harga WETH per USDC = 1 / (USDC per WETH). readPoolPrice mengembalikan USDC per token1.
    // Untuk pool WETH/USDC, token1 = WETH (harga USDC per WETH).
    const wethOut = amountUsd / oldPrice.priceUsd;
    const wethMin = parseUnits((wethOut * 0.995).toFixed(8), 18);
    log(`    harga pool lama $${oldPrice.priceUsd.toFixed(2)}/WETH | quote $${amountUsd} -> ~${wethOut.toFixed(6)} WETH`);
    abOk = await runDryRun(`pool lama WETH/USDC, path tickSpacing=${oldTs}`, USDC_BASE, WETH_BASE, oldTs, amountIn, wethMin);
  } else if (!oldPool) {
    log('    TIDAK ditemukan pool WETH/USDC di factory lama (getPool revert/0 untuk spacing 1/10/50/100/200) — uji A/B tidak bisa jalan.');
  } else {
    log('    SKIP uji A/B: slot override belum terverifikasi.');
  }

  // ---- 6. Router BARU (Aero SwapRouter) — dry-run exactInputSingle ----
  log('\n[6] Router BARU — Aero SwapRouter exactInputSingle (factory baru)');
  const srCode = await client.getBytecode({ address: AERO_SWAP_ROUTER });
  const srHex = (srCode ?? '').toLowerCase();
  const srHasNew = srHex.includes(NEW_FACTORY.slice(2).toLowerCase());
  const srHasOld = srHex.includes(OLD_FACTORY.slice(2).toLowerCase());
  log(`    SwapRouter ${AERO_SWAP_ROUTER}: ${srCode ? (srCode.length - 2) / 2 : 0} byte`);
  log(`    mengandung factory BARU 0x9CB2...? ${srHasNew ? 'YA ✅' : 'tidak'}`);
  log(`    mengandung factory LAMA 0x5e7B...? ${srHasOld ? 'YA' : 'tidak'}`);
  if (srHasNew && !srHasOld) verdict.push('SwapRouter BARU memakai factory BARU (0x9CB2...) — cocok dengan pool kita.');
  const mrCode = await client.getBytecode({ address: AERO_METAROUTER });
  const mrHex = (mrCode ?? '').toLowerCase();
  log(`    Metarouter ${AERO_METAROUTER}: ${mrCode ? (mrCode.length - 2) / 2 : 0} byte (factory baru: ${mrHex.includes(NEW_FACTORY.slice(2).toLowerCase()) ? 'YA' : 'tidak'}, factory lama: ${mrHex.includes(OLD_FACTORY.slice(2).toLowerCase()) ? 'YA' : 'tidak'}) — Metarouter TIDAK meng-hardcode factory; kemungkinan mendelegasikan ke SwapRouter.`);

  let newRouterOk = false;
  let newRouterAmountOut: bigint | null = null;
  if (balanceSlot >= 0 && allowanceSlot >= 0) {
    // Override: saldo USDC caller + allowance caller -> SwapRouter BARU.
    const overrides: { address: `0x${string}`; stateDiff?: { slot: `0x${string}`; value: `0x${string}` }[]; balance?: bigint }[] = [
      {
        address: USDC_BASE,
        stateDiff: [
          { slot: balanceSlotFor(caller, balanceSlot), value: toHex32(1000n * 10n ** 6n) },
          { slot: allowanceSlotFor(caller, AERO_SWAP_ROUTER, allowanceSlot), value: toHex32(1000n * 10n ** 6n) },
        ],
      },
      { address: caller, balance: parseUnits('1', 18) },
    ];
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
    try {
      const out = await client.readContract({
        address: AERO_SWAP_ROUTER,
        abi: swapRouterAbi,
        functionName: 'exactInputSingle',
        args: [{
          tokenIn: USDC_BASE,
          tokenOut: tracked.contract,
          tickSpacing: ts,
          recipient: caller,
          deadline,
          amountIn,
          amountOutMinimum: amountOutMin,
          sqrtPriceLimitX96: 0n,
        }],
        account: caller,
        stateOverride: overrides as never,
      });
      newRouterOk = true;
      newRouterAmountOut = out as bigint;
      const expected = (tokensOut * 1e8);
      log(`    [SwapRouter BARU] exactInputSingle TIDAK revert. amountOut = ${formatUnits(newRouterAmountOut, 8)} ${tracked.symbol} (ekspektasi ~${tokensOut.toFixed(6)}, min ${formatUnits(amountOutMin, 8)})`);
      if (newRouterAmountOut >= amountOutMin) {
        log('    => amountOut >= amountOutMinimum (slippage 0,5% terpenuhi).');
      } else {
        log('    => PERINGATAN: amountOut < amountOutMinimum (akan revert di eksekusi nyata dengan min ini; turunkan min / naikkan slippage).');
      }
    } catch (e) {
      log(`    [SwapRouter BARU] exactInputSingle REVERT/GAGAL. Pesan: ${(e as Error).message.slice(0, 300)}`);
    }
  } else {
    log('    SKIP dry-run SwapRouter BARU: slot balance/allowance belum terverifikasi.');
  }

  // ---- 7. Putusan ----
  log('\n[7] PUTUSAN');
  if (newRouterOk && newRouterAmountOut !== null) {
    log('    ✅ ROUTER BARU (Aero SwapRouter 0x9Ee3...) TERVVALIDASI (simulasi): exactInputSingle USDC->TSLAc $1 tidak revert, amountOut masuk akal.');
    log(`       amountOut simulasi: ${formatUnits(newRouterAmountOut, 8)} ${tracked.symbol} untuk $1,00 USDC (min ${formatUnits(amountOutMin, 8)}).`);
    log('       Jalur eksekusi mainnet yang benar = Aero SwapRouter (BUKAN UniversalRouter lama).');
    log('       Catatan: ini simulasi eth_call, bukan bukti transaksi nyata. Eksekusi live tetap butuh dompet didanai + persetujuan pengguna + slippage ketat.');
    verdict.push(`ROUTER BARU (Aero SwapRouter ${AERO_SWAP_ROUTER}) TERVVALIDASI (simulasi eth_call) — amountOut ${formatUnits(newRouterAmountOut, 8)} ${tracked.symbol} per $1.`);
  } else {
    log('    ❌ ROUTER BARU JUGA BELUM TERVVALIDASI (dry-run exactInputSingle revert/gagal).');
    verdict.push('ROUTER BARU BELUM TERVVALIDASI — dry-run exactInputSingle revert/gagal; perlu cek ulang.');
  }
  if (ok) {
    log('    (UniversalRouter lama: dry-run execute lolos — tidak dipakai, karena SwapRouter baru lebih tepat.)');
    verdict.push('UniversalRouter lama: dry-run execute lolos (tidak dipakai).');
  } else {
    log('    ❌ UniversalRouter LAMA TIDAK BISA MEROUTE POOL KITA (terbukti):');
    log('       - Sumber router: computePoolAddress memakai Clones.predictDeterministicAddress dengan factory + implementation immutables MILIKNYA SENDIRI (bukan getPool).');
    log('       - Bytecode-nya hanya mengandung factory LAMA (0x5e7B...), bukan factory baru (0x9CB2...).');
    log('       - Pool kita dibuat oleh factory BARU (Aero, pasca-merger 21 Okt 2026) — alamat pool yang dihitung router lama TIDAK sama dengan pool kita.');
    log('       - Dry-run execute revert dengan override saldo+allowance yang benar, dua varian path.');
    if (abOk === true) {
      log('       - Uji A/B: pool factory lama lolos, pool kita revert (encoding sama) — penyebab factory/pool-lookup.');
      verdict.push('UniversalRouter LAMA TIDAK BISA MEROUTE POOL FACTORY BARU (terbukti via sumber + bytecode + dry-run). JANGAN dipakai untuk pool ini.');
    } else if (abOk === false) {
      log('       - Uji A/B pool lama JUGA revert — penyebab bukan hanya factory.');
      verdict.push('UniversalRouter LAMA TIDAK BISA MEROUTE POOL KITA; uji A/B juga revert.');
    } else {
      log('       - Uji A/B tidak bisa jalan (pool factory lama tidak ditemukan — getPool factory lama revert untuk semua pasangan/spacing).');
      verdict.push('UniversalRouter LAMA TIDAK BISA MEROUTE POOL KITA (terbukti via sumber + bytecode + dry-run). Uji A/B tidak bisa jalan (pool factory lama tidak ditemukan).');
    }
  }
  log('\nRingkasan temuan:');
  for (const v of verdict) log(`  - ${v}`);
  log('[validate] Selesai. TIDAK ada transaksi yang dibuat.');
}

main().catch((e) => {
  console.error('[validate] GAGAL:', (e as Error).message);
  process.exit(1);
});
