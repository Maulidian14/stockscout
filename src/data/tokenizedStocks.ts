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
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`Tokenized Stocks API ${res.status} untuk ${url}`);
  return (await res.json()) as T;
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

/** Cari token berdasarkan ticker saham (mis. "TSLA" -> TSLAc). */
export async function getTokenByTicker(ticker: string): Promise<B20Token | undefined> {
  const all = await listAllTokens();
  const t = ticker.toUpperCase();
  return all.find(
    (tok) => tok.symbol.toUpperCase() === `${t}C` || tok.symbol.toUpperCase() === t,
  );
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
