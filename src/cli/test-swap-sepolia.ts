#!/usr/bin/env tsx
/**
 * CLI M2 — test-swap-sepolia: uji mesin eksekusi di Base Sepolia.
 *
 * Menukar WETH -> USDC (testnet) via Uniswap V3 SwapRouter02 exactInputSingle
 * di pool fee-500. Ini menguji pola swap yang SAMA dengan jalur produksi
 * Slipstream (exactInputSingle), tapi dengan token testnet yang punya pool
 * likuid di Sepolia (TSLAc tidak ada di Sepolia).
 *
 * Pemakaian: npm run test-swap-sepolia [--confirm] [--amount-weth 0.0005]
 *  - Tanpa --confirm: hanya tampilkan rencana (quote + saldo), tanpa transaksi.
 *  - Dengan --confirm: jalankan swap nyata (butuh Sepolia ETH + WETH).
 *    Bila belum punya WETH, skrip akan wrap ETH -> WETH dulu (jumlah kecil).
 */
import { parseEther, formatEther, formatUnits, parseUnits } from 'viem';
import { createPublicClient, http, parseAbi } from 'viem';
import { SEPOLIA_EXEC } from '../execute/chains.js';
import { quoteExactInputSingle } from '../execute/quote.js';
import { executeSwap, type SwapParams } from '../execute/swap.js';
import { getAgentWallet, getAgentAddress } from '../execute/wallet.js';

const WETH_ABI = parseAbi([
  'function deposit() payable',
  'function balanceOf(address account) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
]);

async function main() {
  const args = process.argv.slice(2);
  const confirmed = args.includes('--confirm');
  const amountIdx = args.indexOf('--amount-weth');
  const amountWeth = amountIdx >= 0 ? Number(args[amountIdx + 1]) : 0.0005;
  const cfg = SEPOLIA_EXEC;
  const chainId = cfg.chain.id;
  const wallet = getAgentWallet(chainId);
  const address = getAgentAddress(chainId);
  const publicClient = createPublicClient({ chain: cfg.chain, transport: http() });

  console.log(`[test-swap] Dompet agen Sepolia: ${address}`);
  const ethBal = await publicClient.getBalance({ address });
  console.log(`[test-swap] Saldo Sepolia ETH: ${formatEther(ethBal)} ETH`);
  if (ethBal === 0n) {
    console.error('[test-swap] BLOKIR: saldo Sepolia ETH 0. Minta dari faucet dulu (lihat build-progress.md).');
    console.error('[test-swap] Faucet: https://faucet.quicknode.com/base/sepolia atau Coinbase faucet.');
    process.exit(2);
  }
  const wethBal = await publicClient.readContract({
    address: cfg.weth, abi: WETH_ABI, functionName: 'balanceOf', args: [address],
  });
  console.log(`[test-swap] Saldo WETH: ${formatEther(wethBal)} WETH`);
  const amountIn = parseEther(amountWeth.toFixed(6));

  // Wrap ETH -> WETH bila saldo WETH kurang.
  if (wethBal < amountIn) {
    const need = amountIn - wethBal;
    console.log(`[test-swap] WETH kurang, wrap ${formatEther(need)} ETH -> WETH...`);
    if (!confirmed) {
      console.log('[test-swap] (dry-run: wrap tidak dijalankan tanpa --confirm)');
    } else {
      const wrapHash = await wallet.writeContract({
        address: cfg.weth, abi: WETH_ABI, functionName: 'deposit', args: [],
        account: wallet.account, chain: cfg.chain, value: need,
      });
      const wrapReceipt = await publicClient.waitForTransactionReceipt({ hash: wrapHash });
      console.log(`[test-swap] Wrap ${wrapReceipt.status}: ${cfg.explorerTx(wrapHash)}`);
      if (wrapReceipt.status !== 'success') throw new Error('Wrap ETH->WETH gagal.');
    }
  }

  // Quote WETH -> USDC (fee 500 pool).
  const fee = 500;
  const quote = await quoteExactInputSingle(cfg, cfg.weth, cfg.usdc, amountIn, fee, 50);
  const expectedUsdc = formatUnits(quote.amountOut, 6);
  const minUsdc = formatUnits(quote.amountOutMinimum, 6);
  console.log(`[test-swap] Quote: ${amountWeth} WETH -> ~${expectedUsdc} USDC (min. ${minUsdc} setelah slippage 0,5%), fee ${fee}`);
  console.log(`[test-swap] Router: ${cfg.swapRouter} | Pool fee: ${fee}`);

  if (!confirmed) {
    console.log('[test-swap] Mode dry-run (tanpa --confirm): TIDAK ada transaksi. Tambah --confirm untuk swap nyata.');
    return;
  }
  const params: SwapParams = {
    router: cfg.swapRouter,
    tokenIn: cfg.weth,
    tokenOut: cfg.usdc,
    tokenInSymbol: 'WETH',
    tokenOutSymbol: 'USDC',
    tokenInDecimals: 18,
    tokenOutDecimals: 6,
    fee,
    tickSpacing: 10, // pool fee-500 Uniswap tickSpacing 10; tidak dipakai di jalur Uniswap (hanya fee), tapi wajib di SwapParams.
    amountIn,
    amountOutMinimum: quote.amountOutMinimum,
    violations: [],
    description: `TEST Sepolia: ${amountWeth} WETH -> USDC`,
  };
  console.log('[test-swap] --confirm diterima. Menjalankan swap...');
  const res = await executeSwap(cfg, params);
  console.log('[test-swap] SWAP SUKSES');
  console.log(`  tx: ${res.txHash}`);
  console.log(`  explorer: ${res.explorerUrl}`);
  console.log(`  block: ${res.blockNumber} | gas: ${res.gasUsed} | status: ${res.status}`);
  console.log(`  diterima: ${res.amountOut}`);
}

main().catch((e) => {
  console.error('[test-swap] GAGAL:', (e as Error).message);
  process.exit(1);
});
