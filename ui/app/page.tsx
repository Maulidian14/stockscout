'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';

interface Venue {
  venue: string;
  pool: string;
  priceUsd: number;
  premiumPct: number;
  fee: number;
  tickSpacing: number;
  tvlUsd: number;
  scoreTotal: number;
  recommendation: string;
  reason: string;
}

interface TickerData {
  ticker: string;
  symbol: string;
  name: string;
  contract: string;
  fetchedAt: string;
  navUsd: number;
  navSource: string;
  navAgeHours: number;
  multiplier: number;
  pausedFeatures: string[];
  venues: Venue[];
  best: Venue;
  recommendation: string;
  scoreTotal: number;
}

interface CompareData {
  generatedAt: string;
  tickers: TickerData[];
  execution: {
    sepoliaWallet: string;
    sepoliaEth: string;
    sepoliaStatus: string;
    mainnetRouter: string;
    mainnetRouterName: string;
    mainnetRouterStatus: string;
    mainnetStatus: string;
    limits: { maxUsdPerSwap: number; maxTotalUsd: number; maxSlippageBps: number };
  };
  cached?: boolean;
  cacheAgeSec?: number;
  note?: string;
}

function recColor(rec: string) {
  if (rec === 'BELI') return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  if (rec === 'PERTIMBANGKAN') return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
  return 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-300 border-zinc-500/30';
}

function fmtUsd(n: number, d = 2) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

function shortAddr(a: string) {
  return a.slice(0, 6) + '…' + a.slice(-4);
}

function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  if (isConnected && address) {
    return (
      <button
        onClick={() => disconnect()}
        className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        title={address}
      >
        {shortAddr(address)} · Putuskan
      </button>
    );
  }
  const injected = connectors.find((c) => c.id === 'injected') ?? connectors[0];
  return (
    <button
      onClick={() => injected && connect({ connector: injected })}
      disabled={!injected || isPending}
      className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
    >
      {isPending ? 'Menghubungkan…' : 'Hubungkan Dompet'}
    </button>
  );
}

export default function Home() {
  const [data, setData] = useState<CompareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/compare', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || json.error || `HTTP ${res.status}`);
      setData(json as CompareData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <div className="text-xl font-bold tracking-tight">StockScout</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Agen AI pencari saham tokenisasi termurah · Base Stocks Maxxing
            </div>
          </div>
          <ConnectButton />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h1 className="text-2xl font-bold leading-snug">
            Bandingkan semua token saham yang sama — beli yang termurah.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            StockScout membandingkan NAV Chainlink dengan harga DEX (Aerodrome Slipstream, Base) untuk
            TSLA, NVDA, dan AAPL, lalu memberi skor deterministik 0–100 + rekomendasi. Swap mikro
            maks $1,00/transaksi, total maks $5,00 — hanya dengan persetujuan eksplisit.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
            <button
              onClick={onRefresh}
              disabled={refreshing}
              className="rounded-full bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {refreshing ? 'Memuat…' : 'Segarkan data live'}
            </button>
            {data && (
              <span className="text-zinc-500 dark:text-zinc-400">
                Data: {new Date(data.generatedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB
                {data.cached ? ` · cache ${data.cacheAgeSec ?? 0} dtk` : ' · live'}
              </span>
            )}
            {loading && <span className="text-zinc-500">Memuat data live…</span>}
          </div>
          {error && (
            <div className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
              Gagal memuat data live: {error}. Coba segarkan lagi.
            </div>
          )}
        </div>

        {loading && !data && (
          <div className="grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
            ))}
          </div>
        )}

        {data && (
          <div className="grid gap-4 md:grid-cols-3">
            {data.tickers.map((t) => {
              const b = t.best;
              const premium = b.premiumPct;
              const isDiscount = premium < 0;
              return (
                <article
                  key={t.ticker}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-lg font-bold">{t.ticker}</div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t.name} · {t.symbol}
                      </div>
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${recColor(t.recommendation)}`}>
                      {t.recommendation} · {t.scoreTotal.toFixed(1)}/100
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400">NAV Chainlink</span>
                      <span className="font-medium">{fmtUsd(t.navUsd)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400">Harga DEX (terbaik)</span>
                      <span className="font-medium">{fmtUsd(b.priceUsd)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400">Premium / diskon</span>
                      <span className={`font-semibold ${isDiscount ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        {premium >= 0 ? '+' : ''}
                        {premium.toFixed(3)}% {isDiscount ? '(DISKON)' : '(premium)'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400">Umur NAV</span>
                      <span className="font-medium">{t.navAgeHours.toFixed(1)} jam</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400">Venue</span>
                      <span className="font-medium">{b.venue}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400">TVL pool</span>
                      <span className="font-medium">${Math.round(b.tvlUsd).toLocaleString('en-US')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500 dark:text-zinc-400">Fee pool (dinamis)</span>
                      <span className="font-medium">{b.fee} · tickSpacing {b.tickSpacing}</span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
                      <span>Skor deterministik M1</span>
                      <span>{t.scoreTotal.toFixed(1)}/100</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${Math.min(100, t.scoreTotal)}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{b.reason}</p>
                  {t.pausedFeatures.length > 0 && (
                    <p className="mt-2 rounded-lg bg-red-50 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-950 dark:text-red-300">
                      PAUSED: {t.pausedFeatures.join(', ')}
                    </p>
                  )}
                  <a
                    href={`https://basescan.org/address/${b.pool}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Pool {shortAddr(b.pool)} · Basescan ↗
                  </a>
                </article>
              );
            })}
          </div>
        )}

        {data && (
          <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-bold">Status eksekusi</h2>
            <div className="mt-3 grid gap-4 text-sm md:grid-cols-2">
              <div>
                <div className="font-semibold">Mainnet (Base)</div>
                <dl className="mt-2 space-y-1.5">
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">Router</dt>
                    <dd className="font-medium">
                      {data.execution.mainnetRouterName}{' '}
                      <a
                        href={`https://basescan.org/address/${data.execution.mainnetRouter}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {shortAddr(data.execution.mainnetRouter)} ↗
                      </a>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">Validasi router</dt>
                    <dd className="font-medium text-emerald-600 dark:text-emerald-400">{data.execution.mainnetRouterStatus}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">Status</dt>
                    <dd className="font-medium">{data.execution.mainnetStatus}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">Batas</dt>
                    <dd className="font-medium">
                      maks ${data.execution.limits.maxUsdPerSwap.toFixed(2)}/swap · ${data.execution.limits.maxTotalUsd.toFixed(2)} total · slippage {data.execution.limits.maxSlippageBps / 100}%
                    </dd>
                  </div>
                </dl>
              </div>
              <div>
                <div className="font-semibold">Testnet (Base Sepolia)</div>
                <dl className="mt-2 space-y-1.5">
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">Dompet agen</dt>
                    <dd className="font-medium">
                      <a
                        href={`https://sepolia.basescan.org/address/${data.execution.sepoliaWallet}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {shortAddr(data.execution.sepoliaWallet)} ↗
                      </a>
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">Saldo Sepolia ETH</dt>
                    <dd className="font-medium">{data.execution.sepoliaEth} ETH</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500 dark:text-zinc-400">Status</dt>
                    <dd className="font-medium">{data.execution.sepoliaStatus}</dd>
                  </div>
                </dl>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {data.note ?? ''}
            </p>
          </section>
        )}

        <footer className="mt-6 text-center text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          <p>
            StockScout · Base Stocks Maxxing (Agentic Stock Finance) ·{' '}
            <a href="https://github.com/Maulidian14/stockscout" target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
              github.com/Maulidian14/stockscout ↗
            </a>{' '}
            ·{' '}
            <a href="https://www.base.org/stocksmaxxing/rules" target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
              Aturan resmi ↗
            </a>
          </p>
          <p className="mt-1">
            Bukan nasihat keuangan. Swap mikro hanya dengan persetujuan eksplisit pengguna. Target siap submit 5 Des 2026; cutoff 12 Des 23:59 UTC.
          </p>
        </footer>
      </main>
    </div>
  );
}
