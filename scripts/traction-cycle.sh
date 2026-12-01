#!/bin/bash
# StockScout — Traction Loop (M5)
# Siklus: perbandingan live + brief riset + draf thread harian.
# Dijalankan 2x/hari (08:00 + 20:00 WIB) selama 1–5 Des 2026.
# TIDAK ada eksekusi swap, TIDAK ada posting X — hanya riset + draf.
# Penggunaan: ./scripts/traction-cycle.sh [pagi|sore]   (default: pagi)
set -euo pipefail
cd "$(dirname "$0")/.."

LABEL="${1:-pagi}"
DATE="$(TZ=Asia/Jakarta date +%Y-%m-%d)"
TIME="$(TZ=Asia/Jakarta date +%H:%M)"
LOG="traction-log.md"
DRAFT_DIR="traction-drafts"

mkdir -p "$DRAFT_DIR"

echo "=== StockScout traction cycle — $DATE $TIME WIB ($LABEL) ===" | tee -a "$LOG"
echo "" | tee -a "$LOG"

# 1. Perbandingan live (NAV vs DEX)
echo "--- compare -- all ---" | tee -a "$LOG"
npm run compare -- all 2>&1 | tee -a "$LOG" | tail -30
echo "" | tee -a "$LOG"

# 2. Brief riset (skor + rekomendasi + narasi)
echo "--- research -- all ---" | tee -a "$LOG"
npm run research -- all 2>&1 | tee -a "$LOG" | tail -20
echo "" | tee -a "$LOG"

# 3. Ringkasan skor dari brief JSON (untuk draf thread)
SUMMARY="$(python3 - "$DATE" <<'PYEOF'
import json, sys
date = sys.argv[1]
out = []
for t in ["TSLA", "NVDA", "AAPL"]:
    try:
        with open(f"briefs/{t}-{date}.json") as f:
            b = json.load(f)
        v = b["venues"][0]
        nav = b["nav"]["used"]
        score = v["score"]["total"]
        out.append(f"{t}: NAV ${nav:.2f} | DEX ${v['priceUsd']:.2f} ({v['premiumPct']:+.2f}%) | skor {score:.1f} | {v['recommendation']}")
    except Exception as e:
        out.append(f"{t}: (gagal baca brief: {e})")
print("\n".join(out))
PYEOF
)"
echo "--- ringkasan ---" | tee -a "$LOG"
echo "$SUMMARY" | tee -a "$LOG"
echo "" | tee -a "$LOG"

# 4. Draf thread harian (pengguna yang posting)
DRAFT="$DRAFT_DIR/$DATE-$LABEL.md"
cat > "$DRAFT" <<EOF
# Draf Thread Harian StockScout — $DATE $TIME WIB ($LABEL)

> Draf otomatis dari traction loop. Pengguna yang posting (jangan auto-post).
> Angka di bawah = data live saat siklus jalan. Cek ulang sebelum posting.

## Post 1
StockScout daily — $DATE $TIME WIB. NAV vs DEX, live dari Base:

$SUMMARY

## Post 2
Detail + brief 1 halaman: https://github.com/Maulidian14/stockscout
Dashboard: https://prompt-agate-o67mrhl.tmp.now

#BaseStocksMaxxing #BuildOnBase
EOF
echo "Draf thread: $DRAFT" | tee -a "$LOG"
echo "=== selesai $DATE $TIME WIB ($LABEL) ===" | tee -a "$LOG"
echo "" | tee -a "$LOG"
