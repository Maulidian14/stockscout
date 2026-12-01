/**
 * M2 — Eksekusi swap: approve (bila perlu) + exactInputSingle.
 *
 * Pengaman (tidak bisa dilewati tanpa edit kode):
 *  - Proposal dengan violations (jumlah/slippage/rekomendasi TUNGGU) DITOLAK.
 *  - Jumlah per swap maks $1,00; total mainnet maks $5,00 (EXECUTION_LIMITS).
 *  - Mainnet: private key HARUS ada di .env (AGENT_PRIVATE_KEY_MAINNET).
 *    Bila belum ada, eksekusi mainnet gagal dengan pesan jelas — ini sengaja,
 *    supaya tidak ada transaksi mainnet tanpa pendanaan/persetujuan pengguna.
 *  - Setiap eksekusi mengembalikan receipt + link Basescan (bukti).
 *
 * exactInputSingle (SwapRouter02 / Slipstream SwapRouter — interface sama):
 *   exactInputSingle((tokenIn, tokenOut, fee, recipient, amountIn,
 *                      amountOutMinimum, sqrtPriceLimitX96))
 */
import { createPublicClient, http, parseAbi, formatUnits } from 'viem';
import { getAgentWallet, getAgentAddress } from './wallet.js';
import { EXECUTION_LIMITS, type ChainExecutionConfig } from './chains.js';

const erc20Abi = parseAbi([
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
  'function decimals() view returns (uint8)',
]);

const swapRouterAbi = parseAbi([
  'function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96)) payable returns (uint256 amountOut)',
]);

export interface SwapParams {
  router: `0x${string}`;
  tokenIn: `0x${string}`;
  tokenOut: `0x${string}`;
  tokenInSymbol: string;
  tokenOutSymbol: string;
  tokenInDecimals: number;
  tokenOutDecimals: number;
  fee: number;
  amountIn: bigint;
  amountOutMinimum: bigint;
  /** Batas keamanan yang sudah dicek (jumlah/slippage/rekomendasi). */
  violations: string[];
  description: string;
}

export interface SwapResult {
  txHash: `0x${string}`;
  explorerUrl: string;
  blockNumber: bigint;
  status: 'success' | 'reverted';
  gasUsed: bigint;
  amountOut: string;
}

/**
 * Eksekusi generik approve + exactInputSingle (router gaya Uniswap V3 /
 * Aerodrome Slipstream — interface sama). Dipakai testnet (Uniswap Sepolia)
 * maupun mainnet (router Aerodrome).
 */
export async function executeSwap(
  cfg: ChainExecutionConfig,
  params: SwapParams,
): Promise<SwapResult> {
  if (params.violations.length) {
    throw new Error(`Eksekusi DITOLAK — pelanggaran batas: ${params.violations.join(' ')}`);
  }
  const chainId = cfg.chain.id;
  const wallet = getAgentWallet(chainId);
  const account = wallet.account;
  const recipient = getAgentAddress(chainId);
  if (account.address.toLowerCase() !== recipient.toLowerCase()) {
    throw new Error('Alamat wallet (.env) tidak cocok dengan AGENT_ADDRESS — batalkan, cek .env.');
  }
  const publicClient = createPublicClient({ chain: cfg.chain, transport: http() });

  // 1. Cek saldo tokenIn mencukupi.
  const balance = await publicClient.readContract({
    address: params.tokenIn,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [account.address],
  });
  if (balance < params.amountIn) {
    throw new Error(
      `Saldo ${params.tokenInSymbol} tidak cukup: punya ${formatUnits(balance, params.tokenInDecimals)}, butuh ${formatUnits(params.amountIn, params.tokenInDecimals)}. ` +
        (chainId === 84532 ? 'Minta testnet USDC/ETH dari faucet dulu.' : 'Dompet mainnet belum didanai.'),
    );
  }

  // 2. Approve router bila allowance kurang.
  const allowance = await publicClient.readContract({
    address: params.tokenIn,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [account.address, params.router],
  });
  if (allowance < params.amountIn) {
    const approveHash = await wallet.writeContract({
      address: params.tokenIn,
      abi: erc20Abi,
      functionName: 'approve',
      args: [params.router, params.amountIn],
      account,
      chain: cfg.chain,
    });
    const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveHash });
    if (approveReceipt.status !== 'success') throw new Error(`Approve gagal (tx ${approveHash}).`);
  }

  // 3. Swap exactInputSingle.
  // Perlindungan slippage: amountOutMinimum (dari quote segar + slippage).
  const swapHash = await wallet.writeContract({
    address: params.router,
    abi: swapRouterAbi,
    functionName: 'exactInputSingle',
    args: [
      {
        tokenIn: params.tokenIn,
        tokenOut: params.tokenOut,
        fee: params.fee,
        recipient: account.address,
        amountIn: params.amountIn,
        amountOutMinimum: params.amountOutMinimum,
        sqrtPriceLimitX96: 0n,
      },
    ],
    account,
    chain: cfg.chain,
    value: 0n,
  });
  const receipt = await publicClient.waitForTransactionReceipt({ hash: swapHash });
  if (receipt.status !== 'success') {
    throw new Error(`Swap REVERTED (tx ${swapHash}). Cek ${cfg.explorerTx(swapHash)}.`);
  }
  // Baca saldo akhir tokenOut sebagai bukti jumlah diterima.
  const outBal = await publicClient.readContract({
    address: params.tokenOut,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [account.address],
  });
  return {
    txHash: swapHash,
    explorerUrl: cfg.explorerTx(swapHash),
    blockNumber: receipt.blockNumber,
    status: 'success',
    gasUsed: receipt.gasUsed,
    amountOut: `${formatUnits(outBal, params.tokenOutDecimals)} ${params.tokenOutSymbol} (saldo akhir)`,
  };
}

export { EXECUTION_LIMITS };
