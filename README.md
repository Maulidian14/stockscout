# StockScout

**Agen AI yang membandingkan saham yang ditokenisasi di Base (NAV vs harga DEX) lalu mengeksekusi micro-trade atas persetujuan pengguna.**

Dibangun untuk **Base Stocks Maxxing — track Agentic Stock Finance** (pool track $21.000; total $100.000+).
Rubrik resmi: **50% Traction (real usage, verified onchain) / 25% Product / 25% Build in public**.
Proposal lengkap (rubrik, arsitektur, kelayakan): `Base-Stocks-Proposal-Rancangan.md` (dokumen goal).

- **Nama produk:** StockScout · **Ticker pertama:** TSLA (NVDA + AAPL sudah dipantau)
- **Jaringan:** Base mainnet untuk bukti real usage (target), Base Sepolia untuk test.
- **Prinsip:** human-in-the-loop — agen HANYA mengusulkan; eksekusi butuh persetujuan eksplisit pengguna per transaksi. Dana mainnet maks $2–$5 total, swap mikro $0,50–$1,00. Bukan nasihat investasi; tidak mengklaim hak atas saham underlying.

## Demo

- **UI dashboard (live):** https://prompt-agate-o67mrhl.tmp.now — perbandingan TSLA/NVDA/AAPL (NAV vs DEX + premium/diskon + skor + rekomendasi) + status eksekusi. URL permanen (proyek Vercel `prompt-agate-o67mrhl`, diklaim ke akun pengguna 1 Des 2026 10:22 WIB). Terverifikasi live 1 Des 2026 10:09–10:12 WIB: halaman termuat + API `/api/compare` mengembalikan data nyata (TSLA NAV $412,91 / DEX $414,73 / skor 82,3 BELI; NVDA 93,5 BELI; AAPL 99,8 BELI, DISKON −0,27%). Catatan: IP egress VM diblokir WAF Vercel (HTTP 403, `X-Vercel-Mitigated: deny`) — akses dari HP/IP residensial normal. **Deploy Vercel: Root Directory proyek HARUS `ui`** (aplikasi Next.js ada di `ui/`; Root Directory `./` bikin build gagal `[NEXT_NO_VERSION]` — diperbaiki 1 Des 2026 11:31 WIB).
- **Halaman signing swap mainnet:** https://prompt-agate-o67mrhl.tmp.now/sign.html — Approve + Swap $1 USDC → TSLAc via Aero SwapRouter, pengguna tanda tangan sendiri dari dompetnya (buka di browser MetaMask).
- **Diagram arsitektur:** [`docs/stockscout-architecture.svg`](docs/stockscout-architecture.svg) (orisinal, dibuat 1 Des 2026).
- **Video demo:** naskah di [`docs/demo-video-script.md`](docs/demo-video-script.md).

## Cara kerja (modul)

| Modul | Isi | Status |
|-------|-----|--------|
| M0 Data | Tokenized Stocks API (Coinbase, tanpa key) + baca on-chain Base (viem): NAV Chainlink, `uiMultiplier`, harga pool Aerodrome Slipstream (slot0). `bandingkanToken(ticker)` → NAV vs harga DEX per venue + premium/diskon. | ✅ Selesai 1 Des 2026 |
| M1 Research | Skor deterministik 0–100 (gap NAV-harga 40, likuiditas 20, multiplier 15, kesegaran NAV 15, paused 10) + narasi LLM free-tier (narasi saja; angka tetap deterministik). Output: brief riset + rekomendasi BELI/PERTIMBANGKAN/TUNGGU. | ✅ Selesai 1 Des 2026 |
| M2 Execution | Propose → user approve → swap via **Aero SwapRouter** (EOA, tanpa smart contract custom). Router **TERVVALIDASI** via dry-run eth_call 1 Des 2026 (lihat bawah). Testnet Base Sepolia dulu; mainnet hanya setelah pengguna mendanai/menyetujui. | ✅ Kode selesai; router ✅ |
| M3 UI | Next.js 16 + wagmi (injected wallet, Base) + API live `/api/compare`. Deploy Vercel. | ✅ Selesai 1 Des 2026 |
| M4 Proof-of-work | Diagram arsitektur orisinal + video demo + thread X harian. | 🔜 Berjalan |
| M5 Traction loop | Agen jalan 2×/hari (riset + rekomendasi; eksekusi bila disetujui). | 🔜 Berjalan |

## Menjalankan (< 15 menit)

```bash
git clone https://github.com/Maulidian14/stockscout.git
cd stockscout
npm install

# 1. Bandingkan NAV vs harga DEX (live, tanpa key)
npm run compare -- TSLA        # satu ticker
npm run compare -- all         # TSLA + NVDA + AAPL

# 2. Brief riset 1 halaman (skor + rekomendasi + narasi)
npm run research -- TSLA       # tersimpan di briefs/TSLA-YYYY-MM-DD.md
npm run research -- all

# 3. Proposal trade (dry-run, TANPA signing/transaksi)
npm run propose -- TSLA 1.00  # BUY $1.00 USDC -> TSLAc

# 4. Validasi router mainnet (dry-run eth_call, tanpa dana/key)
npm run validate-router -- TSLA 1.00

# 5. UI (butuh Node 20+)
cd ui && npm install && npm run dev   # http://localhost:3000
```

Untuk eksekusi (testnet/mainnet), lihat `.env.example` — butuh private key agen di `.env` (TIDAK PERNAH di-commit). Mainnet tetap HARD-BLOCKED sampai dompet didanai + persetujuan pengguna.

Contoh output (live, 1 Des 2026):

```
StockScout — TSLA (Tesla Inc.) — TSLAc
NAV dipakai: $412.91 (sumber: api, umur 5.3 jam)
  NAV API: $412.91 @ 2026-11-30T21:02:00.000Z
  NAV feed on-chain: $412.91 @ 2026-11-30T21:02:00.000Z
Multiplier: API 1 | on-chain 1
Total supply: 6,385.548 token
Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (utama): $412.98 (+0.018%)
Termurah: Aerodrome Slipstream (utama) — $412.98 (+0.018% vs NAV)

[propose] TSLA BUY $1.00 — BELI 96.4/100 | NAV $412.91 | DEX $413.28 (+0.089%)
  Router: 0x9Ee35Bf1bd69a03c6F0393582030fCe8Bb93D418 (Aero SwapRouter — TERVVALIDASI)
  $1.00 USDC -> 0.00241918 TSLAc (min. 0.00240708 setelah slippage 0,5%)
  Fee pool: 158 (dinamis) | tickSpacing: 10 | Batas keamanan: OK
```

## Validasi router mainnet (temuan utama, 1 Des 2026)

Pool TSLAc/USDC berasal dari **factory CL BARU Aero** (`0x9CB22058…`, pasca-merger Aerodrome + Velodrome → Aero, 21 Okt 2026). Router lama **TIDAK BISA** meroute pool ini — terbukti via sumber kontrak (Sourcify) + dry-run:

- **❌ UniversalRouter lama (`0x6Cb4…`) — TIDAK BISA.** Sumbernya (`V3SwapRouter.sol`) menghitung alamat pool via `Clones.predictDeterministicAddress` dengan factory + pool-implementation immutables MILIKNYA SENDIRI (factory lama `0x5e7B…`), bukan `factory.getPool()`. Pool kita dari factory baru → alamat yang dihitung ≠ pool kita → `swap()` ke alamat salah → REVERT (dry-run eth_call, 2 varian path, override saldo + allowance yang benar).
- **✅ Aero SwapRouter (`0x9Ee3…`) — TERVVALIDASI.** Sumbernya (`PoolAddress.sol`) membaca `poolImplementation()` DARI FACTORY saat runtime, jadi selalu cocok. Dry-run `exactInputSingle` $1 USDC → **0,0024193 TSLAc** (≥ min 0,00240759, slippage 0,5% terpenuhi). Daftar resmi: [app.aero.xyz/docs/security/](https://app.aero.xyz/docs/security/) (Base: CLFactory = `0x9CB2…`; Aero Slipstream: SwapRouter = `0x9Ee3…`).
- Encoding path Slipstream = `tokenA | tickSpacing | tokenB` (field 3-byte = tickSpacing int24, BUKAN fee) — terkonfirmasi via `getPool` factory baru (key = tickSpacing 10).
- Slot storage USDC: balance = slot **9**, allowance = slot **10** (terverifikasi via state override; RPC publik mendukung override).
- Detail lengkap: `npm run validate-router` + catatan di `docs/` (build-progress).

## Fakta yang terverifikasi on-chain (1 Des 2026)

- **USDC Base = `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`** (symbol USDC, 6 des, supply ~4,23 miliar). Alamat "…029029" yang beredar di ingatan SALAH — tidak ada kontrak di sana.
- **slot0() Slipstream mengembalikan 6 nilai** (tanpa `feeProtocol`); ABI Uniswap V3 standar (7 nilai) gagal decode di pool ini.
- **Harga slot0 cocok dengan DexScreener dalam 0,02%** (TSLA $412.89 vs $412.97; NVDA $152.53 vs $152.56; AAPL $354.24 vs $354.23).
- **NAV API = NAV feed on-chain** (persis sama untuk TSLA/NVDA/AAPL, termasuk stempel waktunya). Multiplier API = on-chain (NVDA 1.0005379395763694; AAPL 1.0005003893019802).
- **Fee pool Slipstream DINAMIS** (berubah dengan volatilitas: 158 → 188 → 219 → 312 dalam sehari); tickSpacing stabil 10. Pool di-key oleh tickSpacing, BUKAN fee.
- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — umur NAV selalu ditampilkan dan dipakai M1 sebagai penalti.

## Keamanan

- Tidak ada private key di repo (`.env` di-gitignore; lihat `.env.example`).
- Tidak ada smart contract custom, tidak ada token sendiri, tidak ada kustodi (non-custodial).
- Batas belanja + slippage di-hardcode kecil di M2 (maks $1,00/swap; maks $5,00 total mainnet; slippage maks 1%; deadline 600 dtk); proposal dengan violations DITOLAK; CLI `execute` mainnet HARD-BLOCKED sampai dompet didanai + persetujuan pengguna.
- Eksekusi mainnet memakai Aero SwapRouter yang sudah tervalidasi via simulasi — BUKAN UniversalRouter lama.
