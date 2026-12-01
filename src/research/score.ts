/**
 * M1 — Skor deterministik (angka 100% dari data, BUKAN dari LLM).
 *
 * Komponen (total 100):
 *  1. Harga vs NAV .......... 40 poin — beli di bawah/sama NAV = terbaik.
 *  2. Likuiditas pool (TVL) .. 20 poin — cukup untuk micro-trade $0,50–$1,00.
 *  3. Multiplier ............. 15 poin — makin dekat 1,0000 makin baik.
 *  4. Kesegaran NAV .......... 15 poin — NAV basi = skor turun.
 *  5. Status paused .......... 10 poin — ada fitur paused = 0.
 *
 * Semua ambang di bawah ini eksplisit dan bisa diaudit dari angka mentahnya.
 * LLM (M1 narasi) HANYA menulis prosa dari skor ini — tidak boleh mengubah angka.
 */
import type { TokenComparison } from '../data/compare.js';

export interface ScoreBreakdown {
  navGap: number; // /40
  liquidity: number; // /20
  multiplier: number; // /15
  navFreshness: number; // /15
  paused: number; // /10
  total: number; // /100
}

export interface ScoredVenue {
  venue: string;
  pool: `0x${string}`;
  priceUsd: number;
  premiumPct: number;
  fee: number;
  /** tickSpacing pool (kunci path Slipstream untuk SwapRouter). */
  tickSpacing: number;
  tvlUsd: number;
  score: ScoreBreakdown;
  recommendation: 'BELI' | 'PERTIMBANGKAN' | 'TUNGGU';
  reason: string;
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/** 1. Harga vs NAV (40). Premium <= 0 (diskon/NAV) = 40 penuh. */
export function scoreNavGap(premiumPct: number): number {
  if (premiumPct <= 0) return 40;
  if (premiumPct <= 0.5) return 40 - (premiumPct / 0.5) * 20; // 40 -> 20
  if (premiumPct <= 2) return 20 - ((premiumPct - 0.5) / 1.5) * 20; // 20 -> 0
  return 0;
}

/** 2. Likuiditas (20). Micro-trade butuh sedikit kedalaman — ambang longgar. */
export function scoreLiquidity(tvlUsd: number): number {
  if (tvlUsd >= 100_000) return 20;
  if (tvlUsd >= 10_000) return 10 + ((tvlUsd - 10_000) / 90_000) * 10; // 10 -> 20
  if (tvlUsd >= 1_000) return 5 + ((tvlUsd - 1_000) / 9_000) * 5; // 5 -> 10
  return clamp((tvlUsd / 1_000) * 5, 0, 5);
}

/** 3. Multiplier (15). 1 token = 1 saham ideal; deviasi dihukum perlahan. */
export function scoreMultiplier(multiplier: number): number {
  const dev = Math.abs(multiplier - 1);
  return 15 * clamp(1 - dev * 20, 0, 1);
}

/** 4. Kesegaran NAV (15). NAV harian (tutup bursa) itu normal — ambang longgar. */
export function scoreNavFreshness(ageHours: number): number {
  if (ageHours <= 12) return 15;
  if (ageHours <= 24) return 15 - ((ageHours - 12) / 12) * 3; // 15 -> 12
  if (ageHours <= 48) return 12 - ((ageHours - 24) / 24) * 4; // 12 -> 8
  if (ageHours <= 72) return 8 - ((ageHours - 48) / 24) * 4; // 8 -> 4
  return clamp(4 - (ageHours - 72) / 24, 0, 4);
}

/** 5. Status paused (10). */
export function scorePaused(pausedFeatures: string[]): number {
  return pausedFeatures.length === 0 ? 10 : 0;
}

export function scoreVenue(
  c: TokenComparison,
  venuePriceUsd: number,
  premiumPct: number,
  tvlUsd: number,
): ScoreBreakdown {
  const navGap = scoreNavGap(premiumPct);
  const liquidity = scoreLiquidity(tvlUsd);
  const multiplier = scoreMultiplier(c.multiplierOnChain);
  const navFreshness = scoreNavFreshness(c.navAgeHours);
  const paused = scorePaused(c.pausedFeatures);
  const total = navGap + liquidity + multiplier + navFreshness + paused;
  return { navGap, liquidity, multiplier, navFreshness, paused, total };
}

export function recommend(score: ScoreBreakdown, premiumPct: number): {
  recommendation: ScoredVenue['recommendation'];
  reason: string;
} {
  if (score.paused === 0) {
    return { recommendation: 'TUNGGU', reason: 'Ada fitur token yang di-pause — jangan eksekusi sampai status jelas.' };
  }
  if (score.total >= 75 && premiumPct <= 0.5) {
    return {
      recommendation: 'BELI',
      reason:
        premiumPct <= 0
          ? 'Harga di bawah/sama NAV — beli lebih murah dari nilai sahamnya.'
          : 'Premium kecil (≤0,5%) di atas NAV — biaya ekstra untuk micro-trade bisa diabaikan.',
    };
  }
  if (score.total >= 60) {
    return {
      recommendation: 'PERTIMBANGKAN',
      reason:
        premiumPct > 0.5
          ? `Premium ${premiumPct.toFixed(2)}% di atas NAV — masih bisa dibeli, tapi tunggu harga mendekati NAV bila tidak buru-buru.`
          : 'Skor menengah — cek umur NAV / likuiditas sebelum eksekusi.',
    };
  }
  return {
    recommendation: 'TUNGGU',
    reason:
      premiumPct > 2
        ? `Premium ${premiumPct.toFixed(2)}% terlalu tinggi — jangan beli di atas NAV segini.`
        : 'Skor rendah — data basi, likuiditas tipis, atau multiplier menyimpang.',
  };
}
