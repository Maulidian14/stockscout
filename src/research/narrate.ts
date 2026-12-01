/**
 * M1 — Narasi LLM (Gemini free-tier, gemini-3-flash-preview).
 *
 * ATURAN KERAS: LLM HANYA menulis prosa. Semua angka (NAV, harga, premium,
 * skor, rekomendasi) berasal dari modul deterministik (score.ts / compare.ts)
 * dan disisipkan verbatim ke prompt. LLM dilarang mengubah, membulatkan ulang,
 * atau menambah angka baru. Bila LLM gagal (rate limit / error), pakai narasi
 * template deterministik — brief tetap selesai tanpa LLM.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { homedir } from 'node:os';
import { join } from 'node:path';

const execFileAsync = promisify(execFile);
const GEMINI_HELPER = join(homedir(), 'workspace/custom-connectors/custom.gemini/bin/gemini.py');

export interface NarrationInput {
  ticker: string;
  name: string;
  symbol: string;
  recommendation: string;
  scoreTotal: number;
  navUsd: number;
  navAgeHours: number;
  dexPriceUsd: number;
  premiumPct: number;
  venue: string;
  multiplier: number;
  tvlUsd: number;
  reason: string;
}

export function buildNarrationPrompt(d: NarrationInput): string {
  const premium =
    d.premiumPct >= 0
      ? `premium +${d.premiumPct.toFixed(3)}% di atas NAV`
      : `diskon ${Math.abs(d.premiumPct).toFixed(3)}% di bawah NAV`;
  return [
    'Kamu menulis narasi singkat (3-4 kalimat, Bahasa Indonesia, gaya santai tapi akurat) untuk brief riset saham tokenisasi.',
    'PAKAI ANGKA BERIKUT PERSIS SEPERTI TERTULIS — jangan ubah, jangan bulatkan ulang, jangan tambah angka lain:',
    `- Saham: ${d.ticker} (${d.name}), token ${d.symbol}`,
    `- Rekomendasi: ${d.recommendation} (skor ${d.scoreTotal.toFixed(1)}/100)`,
    `- NAV (Chainlink): $${d.navUsd.toFixed(2)} (umur ${d.navAgeHours.toFixed(1)} jam)`,
    `- Harga DEX termurah: $${d.dexPriceUsd.toFixed(2)} di ${d.venue} — ${premium}`,
    `- Multiplier: ${d.multiplier.toFixed(4)} (1 token = ${d.multiplier.toFixed(4)} saham)`,
    `- Likuiditas pool: $${Math.round(d.tvlUsd).toLocaleString('en-US')}`,
    `- Alasan rekomendasi: ${d.reason}`,
    'Jelaskan dalam 3-4 kalimat: kenapa rekomendasi ini masuk akal, apa artinya premium/diskon itu bagi pembeli, dan satu risiko yang perlu diwaspadai. Jangan memberi nasihat investasi ("beli sekarang", "pasti untung") — ini alat riset, bukan saran finansial.',
  ].join('\n');
}

export function templateNarration(d: NarrationInput): string {
  const premium =
    d.premiumPct >= 0
      ? `premium +${d.premiumPct.toFixed(3)}% di atas NAV`
      : `diskon ${Math.abs(d.premiumPct).toFixed(3)}% di bawah NAV`;
  return (
    `${d.ticker} (${d.name}) mendapat skor ${d.scoreTotal.toFixed(1)}/100 dengan rekomendasi ${d.recommendation}. ` +
    `Harga DEX termurah $${d.dexPriceUsd.toFixed(2)} di ${d.venue} berada pada ${premium} terhadap NAV $${d.navUsd.toFixed(2)} ` +
    `(umur NAV ${d.navAgeHours.toFixed(1)} jam). ${d.reason} ` +
    `Multiplier ${d.multiplier.toFixed(4)} berarti 1 token setara ${d.multiplier.toFixed(4)} saham. ` +
    `Risiko utama: NAV bisa basi di luar jam bursa dan harga DEX bergerak cepat — cek ulang angka sebelum eksekusi.`
  );
}

/** Minta narasi ke Gemini; bila gagal, kembalikan narasi template. */
export async function narrateBrief(d: NarrationInput): Promise<{ text: string; source: 'gemini-3-flash-preview' | 'template' }> {
  const prompt = buildNarrationPrompt(d);
  try {
    const { stdout } = await execFileAsync(
      'python3',
      [GEMINI_HELPER, 'generate', '--model', 'gemini-3-flash-preview', '--prompt', prompt, '--max-tokens', '3000'],
      { timeout: 90_000, maxBuffer: 1024 * 1024 },
    );
    const text = stdout.trim();
    if (!text || text.length < 40) throw new Error('Respons Gemini kosong/terlalu pendek');
    // Narasi harus selesai dengan tanda baca akhir — kalau terpotong di tengah kalimat, anggap gagal.
    if (!/[.!?]["')]?$/.test(text)) throw new Error('Respons Gemini terpotong (tanpa tanda baca akhir)');
    return { text, source: 'gemini-3-flash-preview' };
  } catch (e) {
    console.warn(`[narrate] Gemini gagal (${(e as Error).message.slice(0, 120)}), pakai narasi template.`);
    return { text: templateNarration(d), source: 'template' };
  }
}
