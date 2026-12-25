#!/usr/bin/env bash
# بیلد daemon رونویسی tinyasr (GPL-3.0) — پروسهٔ جدا از کلاب‌وب (مرز لایسنس: aggregation)
# پیشنیاز: rustup (cargo ≥ 1.85 برای edition 2024 آپستریم)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
source "$HOME/.cargo/env" 2>/dev/null || true
cd "$HERE"
cargo build --release
echo "binary → $HERE/target/release/tinyasr-cli"
echo "اجرا: tinyasr-cli --daemon  (با envهای TINYASR_CLI / TINYASR_MODEL / TINYASR_VAD در stt_service.py)"
