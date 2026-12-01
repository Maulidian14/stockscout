=== StockScout traction cycle — 2026-12-01 10:12 WIB (sore) ===

--- compare -- all ---

> stockscout@0.1.0 compare
> tsx src/cli/compare.ts all

StockScout — TSLA (Tesla Inc.) — TSLAc
Kontrak: 0xb2000000000000000000001e800a7f5189430cD0 | Data: 2026-12-01 03:12:46 UTC
NAV dipakai: $412.91 (sumber: api, umur 6.2 jam)
  NAV API: $412.91 @ 2026-11-30T21:02:00.000Z
  NAV feed on-chain: $412.91 @ 2026-11-30T21:02:00.000Z
Multiplier: API 1 | on-chain 1
Total supply: 6,388.548 token

Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (utama): $414.71 (+0.437%) | fee 188 | tick -14225
  - Aerodrome Slipstream (alt, fee 500): $414.77 (+0.450%) | fee 500 | tick -14227

Termurah: Aerodrome Slipstream (utama) — $414.71 (+0.437% vs NAV)

StockScout — NVDA (NVIDIA Corporation) — NVDAc
Kontrak: 0xb20000000000000000000078ee7ce2fE4908108C | Data: 2026-12-01 03:12:48 UTC
NAV dipakai: $154.43 (sumber: api, umur 0.3 jam)
  NAV API: $154.43 @ 2026-12-01T02:53:54.000Z
  NAV feed on-chain: $154.43 @ 2026-12-01T02:53:54.000Z
Multiplier: API 1.0005379395763694 | on-chain 1.0005379395763694
Total supply: 73,222.711 token

Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (utama): $154.36 (-0.043%) | fee 640 | tick -4342

Termurah: Aerodrome Slipstream (utama) — $154.36 (-0.043% vs NAV)

StockScout — AAPL (Apple Inc.) — AAPLc
Kontrak: 0xb200000000000000000000C2e324d24d7eEcd1fb | Data: 2026-12-01 03:12:49 UTC
NAV dipakai: $354.90 (sumber: api, umur 9.3 jam)
  NAV API: $354.90 @ 2026-11-30T17:51:50.000Z
  NAV feed on-chain: $354.90 @ 2026-11-30T17:51:50.000Z
Multiplier: API 1.0005003893019802 | on-chain 1.0005003893019802
Total supply: 6,094.126 token

Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (utama): $354.18 (-0.203%) | fee 216 | tick -12647

Termurah: Aerodrome Slipstream (utama) — $354.18 (-0.203% vs NAV)


--- research -- all ---

> stockscout@0.1.0 research
> tsx src/cli/research.ts all

# StockScout Research Brief — TSLA (Tesla Inc.)

**Tanggal:** 01 Des 2026, 10.12 WIB (2026-12-01T03:12:53.520Z) | **Token:** TSLAc | **Sumber:** Tokenized Stocks API + Base RPC + Aerodrome (semua live)

## Rekomendasi: BELI — skor 82.5/100

**Venue rekomendasi (skor tertinggi):** Aerodrome Slipstream (utama) — $414.71 (+0.437% vs NAV)
**Alasan:** Premium kecil (≤0,5%) di atas NAV — biaya ekstra untuk micro-trade bisa diabaikan.
**Biaya premium untuk trade $1,00:** $0.0044 (tambahan di atas NAV)

## Skor (deterministik — semua angka dari data live)

| Komponen | Skor | Penjelasan |
|---|---|---|
| Harga vs NAV | 22.5/40 | premium +0.437% |
| Likuiditas pool | 20.0/20 | TVL $373,713 |
| Multiplier | 15.0/15 | 1.0000 (1 token = 1.0000 saham) |
| Kesegaran NAV | 15.0/15 | umur NAV 6.2 jam |
| Status paused | 10/10 | tidak ada fitur paused |
| **Total** | **82.5/100** | |

## Angka kunci

- **NAV (Chainlink):** $412.91 (sumber: api; API $412.91 / feed on-chain $412.91)
- **Total supply:** 6,388.548 token
- **Aerodrome Slipstream (utama):** $414.71 (+0.437%) | fee 188 | TVL $373,713 | skor 82.5
- **Aerodrome Slipstream (alt, fee 500):** $414.77 (+0.450%) | fee 500 | TVL $30,456 | skor 74.3

## Narasi

TSLA (token TSLAc) mendapatkan skor 82.5/100 dengan rekomendasi BELI karena harga $414.71 di Aerodrome Slipstream hanya memiliki premium +0.437% dari NAV Chainlink sebesar $412.91 (umur 6.2 jam). Dengan multiplier 1.0000, premium rendah ini artinya selisih harga token dibanding aset aslinya sangat tipis, sehingga biaya ekstra untuk micro-trade bisa diabaikan. Satu risiko yang perlu diwaspadai adalah likuiditas pool sebesar $373,713 yang mungkin kurang ideal untuk transaksi skala besar tanpa memicu perubahan harga yang signifikan.

_Narasi oleh gemini-3-flash-preview. Angka di atas deterministik dari data live — narasi tidak mengubah angka._

## Risiko

- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — cek umur NAV sebelum eksekusi.
- Harga DEX bergerak cepat; premium saat brief dibuat belum tentu sama saat eksekusi.
- Ini alat riset, bukan nasihat investasi. Tidak mengklaim hak atas saham underlying.

[disimpan] /home/hatch/workspace/stockscout/briefs/TSLA-2026-12-01.md + .json

# StockScout Research Brief — NVDA (NVIDIA Corporation)

**Tanggal:** 01 Des 2026, 10.13 WIB (2026-12-01T03:13:02.906Z) | **Token:** NVDAc | **Sumber:** Tokenized Stocks API + Base RPC + Aerodrome (semua live)

## Rekomendasi: BELI — skor 99.8/100

**Venue rekomendasi (skor tertinggi):** Aerodrome Slipstream (utama) — $154.36 (-0.043% vs NAV)
**Alasan:** Harga di bawah/sama NAV — beli lebih murah dari nilai sahamnya.
**Biaya premium untuk trade $1,00:** $0.0000 (tambahan di atas NAV)

## Skor (deterministik — semua angka dari data live)

| Komponen | Skor | Penjelasan |
|---|---|---|
| Harga vs NAV | 40.0/40 | premium -0.043% |
| Likuiditas pool | 20.0/20 | TVL $2,072,847 |
| Multiplier | 14.8/15 | 1.0005 (1 token = 1.0005 saham) |
| Kesegaran NAV | 15.0/15 | umur NAV 0.3 jam |
| Status paused | 10/10 | tidak ada fitur paused |
| **Total** | **99.8/100** | |

## Angka kunci

- **NAV (Chainlink):** $154.43 (sumber: api; API $154.43 / feed on-chain $154.43)
- **Total supply:** 73,222.711 token
- **Aerodrome Slipstream (utama):** $154.36 (-0.043%) | fee 459 | TVL $2,072,847 | skor 99.8

## Narasi

NVDAc mendapat rekomendasi BELI (skor 99.8/100) karena harga di Aerodrome Slipstream saat ini sebesar $154.36, lebih rendah dibandingkan NAV Chainlink yang berada di angka $154.43 (umur 0.3 jam). Diskon 0.043% di bawah NAV ini artinya pembeli bisa mendapatkan nilai aset sedikit lebih murah dari harga saham aslinya, apalagi satu token mencakup multiplier 1.0005 saham NVIDIA. Meskipun didukung likuiditas pool sebesar $2,072,847, risiko volatilitas harga pasar induk NVDA di bursa saham konvensional tetap menjadi faktor utama yang perlu diwaspadai.

_Narasi oleh gemini-3-flash-preview. Angka di atas deterministik dari data live — narasi tidak mengubah angka._

## Risiko

- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — cek umur NAV sebelum eksekusi.
- Harga DEX bergerak cepat; premium saat brief dibuat belum tentu sama saat eksekusi.
- Ini alat riset, bukan nasihat investasi. Tidak mengklaim hak atas saham underlying.

[disimpan] /home/hatch/workspace/stockscout/briefs/NVDA-2026-12-01.md + .json

# StockScout Research Brief — AAPL (Apple Inc.)

**Tanggal:** 01 Des 2026, 10.13 WIB (2026-12-01T03:13:12.918Z) | **Token:** AAPLc | **Sumber:** Tokenized Stocks API + Base RPC + Aerodrome (semua live)

## Rekomendasi: BELI — skor 99.8/100

**Venue rekomendasi (skor tertinggi):** Aerodrome Slipstream (utama) — $354.17 (-0.205% vs NAV)
**Alasan:** Harga di bawah/sama NAV — beli lebih murah dari nilai sahamnya.
**Biaya premium untuk trade $1,00:** $0.0000 (tambahan di atas NAV)

## Skor (deterministik — semua angka dari data live)

| Komponen | Skor | Penjelasan |
|---|---|---|
| Harga vs NAV | 40.0/40 | premium -0.205% |
| Likuiditas pool | 20.0/20 | TVL $427,540 |
| Multiplier | 14.8/15 | 1.0005 (1 token = 1.0005 saham) |
| Kesegaran NAV | 15.0/15 | umur NAV 9.4 jam |
| Status paused | 10/10 | tidak ada fitur paused |
| **Total** | **99.8/100** | |

## Angka kunci

- **NAV (Chainlink):** $354.90 (sumber: api; API $354.90 / feed on-chain $354.90)
- **Total supply:** 6,094.126 token
- **Aerodrome Slipstream (utama):** $354.17 (-0.205%) | fee 216 | TVL $427,540 | skor 99.8

## Narasi

Token AAPLc mendapatkan skor 99.8/100 dengan rekomendasi BELI karena harga di Aerodrome Slipstream sebesar $354.17 saat ini berada di bawah NAV Chainlink senilai $354.90. Diskon sebesar 0.205% ini memungkinkan pembeli mendapatkan eksposur Apple Inc. (AAPL) dengan harga lebih murah dari nilai underlying-nya, ditambah adanya multiplier 1.0005 per token. Meski menarik, perhatikan risiko terkait likuiditas pool sebesar $427,540 yang bisa memengaruhi eksekusi harga serta kondisi data NAV yang sudah berumur 9.4 jam.

_Narasi oleh gemini-3-flash-preview. Angka di atas deterministik dari data live — narasi tidak mengubah angka._

## Risiko

- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — cek umur NAV sebelum eksekusi.
- Harga DEX bergerak cepat; premium saat brief dibuat belum tentu sama saat eksekusi.
- Ini alat riset, bukan nasihat investasi. Tidak mengklaim hak atas saham underlying.

[disimpan] /home/hatch/workspace/stockscout/briefs/AAPL-2026-12-01.md + .json


--- ringkasan ---
TSLA: (gagal baca brief: 'navUsd')
NVDA: (gagal baca brief: 'navUsd')
AAPL: (gagal baca brief: 'navUsd')

Draf thread: traction-drafts/2026-12-01-sore.md
=== selesai 2026-12-01 10:12 WIB (sore) ===

=== StockScout traction cycle — 2026-12-01 10:13 WIB (sore) ===

--- compare -- all ---

> stockscout@0.1.0 compare
> tsx src/cli/compare.ts all

StockScout — TSLA (Tesla Inc.) — TSLAc
Kontrak: 0xb2000000000000000000001e800a7f5189430cD0 | Data: 2026-12-01 03:13:26 UTC
NAV dipakai: $412.91 (sumber: api, umur 6.2 jam)
  NAV API: $412.91 @ 2026-11-30T21:02:00.000Z
  NAV feed on-chain: $412.91 @ 2026-11-30T21:02:00.000Z
Multiplier: API 1 | on-chain 1
Total supply: 6,388.548 token

Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (utama): $414.73 (+0.441%) | fee 188 | tick -14226
  - Aerodrome Slipstream (alt, fee 500): $414.77 (+0.450%) | fee 500 | tick -14227

Termurah: Aerodrome Slipstream (utama) — $414.73 (+0.441% vs NAV)

StockScout — NVDA (NVIDIA Corporation) — NVDAc
Kontrak: 0xb20000000000000000000078ee7ce2fE4908108C | Data: 2026-12-01 03:13:29 UTC
NAV dipakai: $154.43 (sumber: api, umur 0.3 jam)
  NAV API: $154.43 @ 2026-12-01T02:53:54.000Z
  NAV feed on-chain: $154.43 @ 2026-12-01T02:53:54.000Z
Multiplier: API 1.0005379395763694 | on-chain 1.0005379395763694
Total supply: 73,222.711 token

Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (utama): $154.42 (-0.006%) | fee 218 | tick -4346

Termurah: Aerodrome Slipstream (utama) — $154.42 (-0.006% vs NAV)

StockScout — AAPL (Apple Inc.) — AAPLc
Kontrak: 0xb200000000000000000000C2e324d24d7eEcd1fb | Data: 2026-12-01 03:13:29 UTC
NAV dipakai: $354.90 (sumber: api, umur 9.4 jam)
  NAV API: $354.90 @ 2026-11-30T17:51:50.000Z
  NAV feed on-chain: $354.90 @ 2026-11-30T17:51:50.000Z
Multiplier: API 1.0005003893019802 | on-chain 1.0005003893019802
Total supply: 6,094.126 token

Venue (harga DEX on-chain) — premium (+) / diskon (-) vs NAV:
  - Aerodrome Slipstream (utama): $354.17 (-0.205%) | fee 216 | tick -12647

Termurah: Aerodrome Slipstream (utama) — $354.17 (-0.205% vs NAV)


--- research -- all ---

> stockscout@0.1.0 research
> tsx src/cli/research.ts all

# StockScout Research Brief — TSLA (Tesla Inc.)

**Tanggal:** 01 Des 2026, 10.13 WIB (2026-12-01T03:13:33.687Z) | **Token:** TSLAc | **Sumber:** Tokenized Stocks API + Base RPC + Aerodrome (semua live)

## Rekomendasi: BELI — skor 82.0/100

**Venue rekomendasi (skor tertinggi):** Aerodrome Slipstream (utama) — $414.77 (+0.449% vs NAV)
**Alasan:** Premium kecil (≤0,5%) di atas NAV — biaya ekstra untuk micro-trade bisa diabaikan.
**Biaya premium untuk trade $1,00:** $0.0045 (tambahan di atas NAV)

## Skor (deterministik — semua angka dari data live)

| Komponen | Skor | Penjelasan |
|---|---|---|
| Harga vs NAV | 22.0/40 | premium +0.449% |
| Likuiditas pool | 20.0/20 | TVL $368,740 |
| Multiplier | 15.0/15 | 1.0000 (1 token = 1.0000 saham) |
| Kesegaran NAV | 15.0/15 | umur NAV 6.2 jam |
| Status paused | 10/10 | tidak ada fitur paused |
| **Total** | **82.0/100** | |

## Angka kunci

- **NAV (Chainlink):** $412.91 (sumber: api; API $412.91 / feed on-chain $412.91)
- **Total supply:** 6,388.548 token
- **Aerodrome Slipstream (utama):** $414.77 (+0.449%) | fee 219 | TVL $368,740 | skor 82.0
- **Aerodrome Slipstream (alt, fee 500):** $414.77 (+0.450%) | fee 500 | TVL $30,456 | skor 74.3

## Narasi

Rekomendasi BELI (skor 82.0/100) untuk TSLAc ini masuk akal karena harga di Aerodrome Slipstream ($414.77) hanya memiliki premium +0.449% di atas NAV Chainlink sebesar $412.91. Premium tipis di bawah 0,5% ini artinya biaya ekstra yang kamu keluarkan untuk *micro-trade* relatif kecil, sehingga harga token tetap mencerminkan nilai asli aset dengan multiplier 1.0000. Namun, perlu diwaspadai risiko jeda waktu karena data NAV sudah berumur 6.2 jam dan likuiditas pool terbatas di angka $368,740 yang bisa memicu slippage jika bertransaksi dalam jumlah besar.

_Narasi oleh gemini-3-flash-preview. Angka di atas deterministik dari data live — narasi tidak mengubah angka._

## Risiko

- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — cek umur NAV sebelum eksekusi.
- Harga DEX bergerak cepat; premium saat brief dibuat belum tentu sama saat eksekusi.
- Ini alat riset, bukan nasihat investasi. Tidak mengklaim hak atas saham underlying.

[disimpan] /home/hatch/workspace/stockscout/briefs/TSLA-2026-12-01.md + .json

# StockScout Research Brief — NVDA (NVIDIA Corporation)

**Tanggal:** 01 Des 2026, 10.13 WIB (2026-12-01T03:13:41.753Z) | **Token:** NVDAc | **Sumber:** Tokenized Stocks API + Base RPC + Aerodrome (semua live)

## Rekomendasi: BELI — skor 99.8/100

**Venue rekomendasi (skor tertinggi):** Aerodrome Slipstream (utama) — $154.42 (-0.007% vs NAV)
**Alasan:** Harga di bawah/sama NAV — beli lebih murah dari nilai sahamnya.
**Biaya premium untuk trade $1,00:** $0.0000 (tambahan di atas NAV)

## Skor (deterministik — semua angka dari data live)

| Komponen | Skor | Penjelasan |
|---|---|---|
| Harga vs NAV | 40.0/40 | premium -0.007% |
| Likuiditas pool | 20.0/20 | TVL $2,074,340 |
| Multiplier | 14.8/15 | 1.0005 (1 token = 1.0005 saham) |
| Kesegaran NAV | 15.0/15 | umur NAV 0.3 jam |
| Status paused | 10/10 | tidak ada fitur paused |
| **Total** | **99.8/100** | |

## Angka kunci

- **NAV (Chainlink):** $154.43 (sumber: api; API $154.43 / feed on-chain $154.43)
- **Total supply:** 73,222.711 token
- **Aerodrome Slipstream (utama):** $154.42 (-0.007%) | fee 218 | TVL $2,074,340 | skor 99.8

## Narasi

Token NVDAc mendapat skor BELI (99.8/100) karena harga $154.42 di Aerodrome Slipstream saat ini berada di bawah NAV Chainlink sebesar $154.43, memberikan peluang diskon 0.007%. Diskon ini, ditambah multiplier 1.0005, memungkinkan pembeli mendapatkan nilai aset yang sedikit lebih tinggi daripada harga yang dibayarkan di pasar on-chain. Walaupun likuiditas pool cukup dalam di angka $2,074,340, risiko teknis terkait umur NAV yang sudah 0.3 jam harus tetap diwaspadai jika terjadi pergerakan harga saham NVIDIA yang tiba-tiba. Brief ini berfungsi sebagai alat riset data on-chain dan bukan merupakan saran finansial untuk mengambil keputusan investasi.

_Narasi oleh gemini-3-flash-preview. Angka di atas deterministik dari data live — narasi tidak mengubah angka._

## Risiko

- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — cek umur NAV sebelum eksekusi.
- Harga DEX bergerak cepat; premium saat brief dibuat belum tentu sama saat eksekusi.
- Ini alat riset, bukan nasihat investasi. Tidak mengklaim hak atas saham underlying.

[disimpan] /home/hatch/workspace/stockscout/briefs/NVDA-2026-12-01.md + .json

# StockScout Research Brief — AAPL (Apple Inc.)

**Tanggal:** 01 Des 2026, 10.13 WIB (2026-12-01T03:13:53.719Z) | **Token:** AAPLc | **Sumber:** Tokenized Stocks API + Base RPC + Aerodrome (semua live)

## Rekomendasi: BELI — skor 99.8/100

**Venue rekomendasi (skor tertinggi):** Aerodrome Slipstream (utama) — $354.15 (-0.210% vs NAV)
**Alasan:** Harga di bawah/sama NAV — beli lebih murah dari nilai sahamnya.
**Biaya premium untuk trade $1,00:** $0.0000 (tambahan di atas NAV)

## Skor (deterministik — semua angka dari data live)

| Komponen | Skor | Penjelasan |
|---|---|---|
| Harga vs NAV | 40.0/40 | premium -0.210% |
| Likuiditas pool | 20.0/20 | TVL $427,532 |
| Multiplier | 14.8/15 | 1.0005 (1 token = 1.0005 saham) |
| Kesegaran NAV | 15.0/15 | umur NAV 9.4 jam |
| Status paused | 10/10 | tidak ada fitur paused |
| **Total** | **99.8/100** | |

## Angka kunci

- **NAV (Chainlink):** $354.90 (sumber: api; API $354.90 / feed on-chain $354.90)
- **Total supply:** 6,094.126 token
- **Aerodrome Slipstream (utama):** $354.15 (-0.210%) | fee 216 | TVL $427,532 | skor 99.8

## Narasi

Rekomendasi BELI (skor 99.8/100) masuk akal karena harga AAPLc di Aerodrome Slipstream sebesar $354.15 mencerminkan diskon 0.210% di bawah NAV Chainlink senilai $354.90. Bagi pembeli, diskon ini berarti kamu bisa mendapatkan eksposur AAPL (Apple Inc.) lebih murah dari nilai underlying aslinya, apalagi setiap token memiliki multiplier 1.0005 saham. Namun, satu risiko yang perlu diwaspadai adalah umur data NAV yang sudah 9.4 jam serta batasan likuiditas pool sebesar $427,532 yang bisa memengaruhi harga saat transaksi dilakukan.

_Narasi oleh gemini-3-flash-preview. Angka di atas deterministik dari data live — narasi tidak mengubah angka._

## Risiko

- NAV bisa basi di luar jam bursa (feed menahan nilai terakhir) — cek umur NAV sebelum eksekusi.
- Harga DEX bergerak cepat; premium saat brief dibuat belum tentu sama saat eksekusi.
- Ini alat riset, bukan nasihat investasi. Tidak mengklaim hak atas saham underlying.

[disimpan] /home/hatch/workspace/stockscout/briefs/AAPL-2026-12-01.md + .json


--- ringkasan ---
TSLA: NAV $412.91 | DEX $414.77 (+0.45%) | skor 82.0 | BELI
NVDA: NAV $154.43 | DEX $154.42 (-0.01%) | skor 99.8 | BELI
AAPL: NAV $354.90 | DEX $354.15 (-0.21%) | skor 99.8 | BELI

Draf thread: traction-drafts/2026-12-01-sore.md
=== selesai 2026-12-01 10:13 WIB (sore) ===

