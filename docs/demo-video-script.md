# StockScout — Naskah Video Demo (durasi target 60–90 detik)

> Tujuan: buktikan StockScout BENAR-BENAR jalan (proof-of-work) — data live,
> skor deterministik, router tervalidasi, UI jalan. Bukan slide presentasi.
> Rekam layar (screen recording) + narasi singkat Bahasa Indonesia.
> Format: 16:9, 1080p. Alat: perekam layar apa pun (OBS / perekam bawaan).

---

## Shot 1 — Hook (0–8 dtk)

**Visual:** UI StockScout terbuka (dashboard), kursor menyorot kartu TSLA.
**Narasi:** "Saham yang sama, harga beda di tiap token. StockScout cari yang termurah — di Base, secara on-chain."

## Shot 2 — Perbandingan live (8–30 dtk)

**Visual:** Terminal: `npm run compare -- all` jalan; output TSLA/NVDA/AAPL muncul.
Lalu kembali ke UI, sorot angka NAV vs DEX + premium/diskon.
**Narasi:** "NAV Chainlink lawan harga DEX Aerodrome Slipstream. TSLA NAV $412,91, DEX $413,28 — premium 0,089 persen. NVDA dan AAPL ikut dibandingkan. Semua dibaca langsung dari chain, bukan dari screenshot."

## Shot 3 — Skor + rekomendasi (30–48 dtk)

**Visual:** UI: sorot badge "BELI 96,4/100" di kartu TSLA + bar skor. Lalu `briefs/TSLA-2026-12-01.md` terbuka (skor per komponen).
**Narasi:** "Skornya deterministik — 40 poin gap harga, 20 likuiditas, 15 multiplier, 15 kesegaran NAV, 10 status paused. TSLA 96,4 dari 100: BELI. Bukan tebakan LLM."

## Shot 4 — Router tervalidasi (48–68 dtk)

**Visual:** Terminal: `npm run validate-router -- TSLA 1.00` — sorot baris "Aero SwapRouter … TERVVALIDASI" dan "amountOut = 0,0024193 TSLAc". Lalu diagram arsitektur (kotak hijau router).
**Narasi:** "Ini yang paling penting. Router lama terbukti tidak bisa meroute pool ini — kami baca sumber kontraknya. Router barunya, Aero SwapRouter, tervalidasi lewat simulasi: satu dolar jadi 0,0024193 TSLAc. Tanpa keluar uang sepeser pun."

## Shot 5 — Batas keamanan + penutup (68–85 dtk)

**Visual:** UI bagian "Status eksekusi": sorot batas (maks $1/swap, $5 total, slippage 1%) + status "MENUNGGU PENDANAAN". Lalu tampilkan repo GitHub + URL UI.
**Narasi:** "Swap mikro, maks satu dolar, dan tidak ada eksekusi tanpa persetujuan saya. StockScout — bandingkan dulu, beli yang termurah. Repo dan demo ada di deskripsi."

---

## Checklist sebelum rekam

- [ ] UI jalan di `http://localhost:3000` (atau URL Vercel) + data live termuat (bukan loading).
- [ ] Terminal siap: `npm run compare -- all` dan `npm run validate-router -- TSLA 1.00` sudah pernah jalan sekali (cache hangat).
- [ ] Brief `briefs/TSLA-2026-12-01.md` (atau tanggal terbaru) ada.
- [ ] Diagram `docs/stockscout-architecture.svg` terbuka di tab browser.
- [ ] Rekam 1080p, suara jelas, tanpa musik latar yang menutupi narasi.
- [ ] Setelah render: tonton ulang + cek STT audio (narasi harus cocok dengan naskah) sebelum posting.

## Shot list (file sumber)

| Shot | Sumber | Durasi |
|------|--------|--------|
| 1 Hook | UI dashboard | 8 dtk |
| 2 Perbandingan live | Terminal `compare -- all` + UI | 22 dtk |
| 3 Skor + rekomendasi | UI kartu TSLA + brief Markdown | 18 dtk |
| 4 Router tervalidasi | Terminal `validate-router` + diagram SVG | 20 dtk |
| 5 Batas + penutup | UI status eksekusi + repo GitHub | 17 dtk |
