# StockScout

**Agen AI yang membandingkan saham yang ditokenisasi di Base (NAV vs harga DEX) lalu mengeksekusi micro-trade atas persetujuan pengguna.**

Dibangun untuk **Base Stocks Maxxing — track Agentic Stock Finance** (pool track $21.000; total $100.000+).
Proposal lengkap (rubrik, arsitektur, kelayakan): lihat dokumen proposal di repo goal (tidak dipublikasikan di sini).

- **Nama produk:** StockScout · **Ticker pertama:** TSLA (NVDA/AAPL menyusul)
- **Jaringan:** Base mainnet untuk bukti real usage (target), Base Sepolia untuk test.
- **Prinsip:** human-in-the-loop — agen HANYA mengusulkan; eksekusi butuh persetujuan eksplisit pengguna per transaksi. Dana mainnet maks $2–$5 total, swap mikro $0,50–$1,00. Bukan nasihat investasi; tidak mengklaim hak atas saham underlying.

## Cara kerja (modul)

| Modul | Isi | Status |
|-------|-----|--------|
| M0 Data | Tokenized Stocks API (Coinbase, tanpa key) + baca on-chain Base (viem): NAV Chainlink, `uiMultiplier`, harga pool Aerodrome Slipstream (slot0). `bandingkanToken(ticker)` → NAV vs harga DEX per venue + premium/diskon. | ✅ Selesai 1 Des 2026 |
| M1 Research | Skor deterministik (gap NAV-harga, likuiditas, multiplier, status paused) + narasi LLM free-tier (narasi saja; angka tetap deterministik). Output: brief riset + rekomendasi. | ✅ Selesai 1 Des 2026 |
| M2 Execution | Propose → user approve → swap via router Aerodrome (EOA, tanpa smart contract custom). Testnet Base Sepolia dulu; mainnet hanya setelah pengguna mendanai/menyetujui. | 🔜 Setelah M1 |
| M3 UI | Next.js/TS + wagmi/RainbowKit, deploy Vercel. | 🔜 |
| M4 Proof-of-work | Diagram arsitektur orisinal + video demo + thread X harian. | 🔜 |
| M5 Traction loop | Agen jalan 2×/hari (riset + rekomendasi; eksekusi bila disetujui). | 🔜 |

## Menjalankan (M0)

```bash
npm install
npm run compare -- TSLA        # satu ticker
npm run compare -- all         # TSLA + NVDA + AAPL
npm run research -- TSLA       # brief riset 1 halaman (skor + rekomendasi + narasi)
npm run research -- all        # brief ketiga ticker, tersimpan di briefs/
```

Contoh output (live, 1 Des 2026):

```
StockScout — TSLA (Tesla Inc.) — TSLAc
NAV dipakai: $412.91 (sumber: api, umur 5.3 jam)
  NAV API: $412.91 @ 2026-11-30T21:02:00.000Z
  NAV feed on-chain: $412.91 @ 2026-11-30T21:02:00.000Z
Multiplier: API 1 | on-chain 1
Total supply: 6,385.548 token
Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (alt, fee 500): $412.91 (+0.001%)
  - Aerodrome Slipstream (utama): $412.98 (+0.018%)
Termurah: Aerodrome Slipstream (alt, fee 500) — $412.91 (+0.001% vs NAV)
```

## Fakta yang terverifikasi on-chain (1 Des 2026)

- **USDC Base = `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`** (symbol USDC, 6 des, supply ~4,23 miliar). Alamat "…029029" yang beredar di ingatan SALAH — tidak ada kontrak di sana.
- **slot0() Slipstream mengembalikan 6 nilai** (tanpa `feeProtocol`); ABI Uniswap V3 standar (7 nilai) gagal decode di pool ini.
- **Harga slot0 cocok dengan DexScreener dalam 0,02%** (TSLA $412.89 vs $412.97; NVDA $152.53 vs $152.56; AAPL $354.24 vs $354.23).
- **NAV API = NAV feed on-chain** (persis sama untuk TSLA/NVDA/AAPL, termasuk stempel waktunya). Multiplier API = on-chain (NVDA 1.0005379395763694; AAPL 1.0005003893019802).
- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — umur NAV selalu ditampilkan dan dipakai M1 sebagai penalti.

## Keamanan

- Tidak ada private key di repo (`.env` di-gitignore; lihat `.env.example`).
- Tidak ada smart contract custom, tidak ada token sendiri, tidak ada kustodi (non-custodial).
- Batas belanja + slippage di-hardcode kecil di M2; eksekusi mainnet hanya atas persetujuan eksplisit pengguna.
