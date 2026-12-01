/**
 * M0 — Klien Tokenized Stocks API (Coinbase, publik, tanpa API key).
 * Dokumen: https://docs.base.org/sdks/tokenized-stocks/overview
 * Endpoint: GET https://api.coinbase.com/v1/tokenized-stocks (paginasi via page_token)
 */
import { TOKENIZED_STOCKS_API } from '../config.js';

export interface B20Token {
  contract_address: string;
  symbol: string;
  name: string;
  decimals: number;
  total_supply?: number;
  isin: string;
  adgm_isin?: string;
  multiplier?: number;
  /** NAV/reference value berbasis Chainlink (per token), bila tersedia. */
  nav_price?: number;
  nav_price_updated_at?: string;
  paused_features?: string[];
  first_mint_date?: string;
  icon_url?: string;
}

interface ListResponse {
  tokens: B20Token[];
  next_page_token?: string;
}

async function fetchJson<T>(url: string): Promise<T> {
  // Node fetch (undici) kadang putus di tengah via egress proxy
  // (UND_ERR_SOCKET) — retry sampai 3x dengan backoff. Header
  // 'Connection: close' menghindari reuse koneksi keep-alive yang mati.
  let lastErr: Error | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { accept: 'application/json', connection: 'close' },
      });
      if (!res.ok) throw new Error(`Tokenized Stocks API ${res.status} untuk ${url}`);
      return (await res.json()) as T;
    } catch (e) {
      lastErr = e as Error;
      const cause = (e as Error).cause as { code?: string } | undefined;
      const isNetwork = /fetch failed|UND_ERR|socket|ECONNRESET|ETIMEDOUT/i.test((e as Error).message) ||
        /UND_ERR|ECONNRESET|ETIMEDOUT/.test(String(cause?.code ?? ''));
      if (!isNetwork || attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  throw lastErr ?? new Error(`fetchJson gagal untuk ${url}`);
}

/** Ambil SEMUA token (paginasi penuh, 435 token per 1 Des 2026). */
export async function listAllTokens(): Promise<B20Token[]> {
  const all: B20Token[] = [];
  let pageToken: string | undefined;
  let guard = 0;
  do {
    const url = pageToken
      ? `${TOKENIZED_STOCKS_API}?page_token=${encodeURIComponent(pageToken)}`
      : TOKENIZED_STOCKS_API;
    const page = await fetchJson<ListResponse>(url);
    all.push(...page.tokens);
    pageToken = page.next_page_token;
    guard += 1;
  } while (pageToken && guard < 20);
  return all;
}

/** Cari token berdasarkan ticker saham (mis. "TSLA" -> TSLAc). Berhenti begitu ketemu (hemat halaman). */
export async function getTokenByTicker(ticker: string): Promise<B20Token | undefined> {
  const t = ticker.toUpperCase();
  let pageToken: string | undefined;
  let guard = 0;
  do {
    const url = pageToken
      ? `${TOKENIZED_STOCKS_API}?page_token=${encodeURIComponent(pageToken)}`
      : TOKENIZED_STOCKS_API;
    const page = await fetchJson<ListResponse>(url);
    const found = page.tokens.find(
      (tok) => tok.symbol.toUpperCase() === `${t}C` || tok.symbol.toUpperCase() === t,
    );
    if (found) return found;
    pageToken = page.next_page_token;
    guard += 1;
  } while (pageToken && guard < 20);
  return undefined;
}

/** Peta contract_address -> alamat feed Chainlink NAV (endpoint /nav-feeds). */
export async function listNavFeeds(): Promise<Map<string, string>> {
  const res = await fetchJson<{ nav_feeds: { contract_address: string; nav_feed_address: string }[] }>(
    `${TOKENIZED_STOCKS_API}/nav-feeds`,
  );
  const map = new Map<string, string>();
  for (const f of res.nav_feeds) map.set(f.contract_address.toLowerCase(), f.nav_feed_address);
  return map;
}
