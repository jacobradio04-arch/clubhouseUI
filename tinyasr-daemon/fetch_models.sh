#!/usr/bin/env bash
# دانلود پک مدل فارسی Shenava Rizeh v1.5 با SHA-256 پینشده (از ریلیز رسمی goftar — نه تلگرام).
# منبع: github.com/ampl0/goftar release models-v1 / model-catalog.json
set -euo pipefail
MODEL_SHA="e04254685527e8d8a708d0cfd2e0dc18d1a589a002e9beb898057c6904dfd78a"
MODEL_URL="https://github.com/ampl0/goftar/releases/download/models-v1/shenava-rizeh-v1.5.tzf"
VAD_URL="https://github.com/ampl0/goftar/releases/download/models-v1/silero_vad.onnx"
DIR="${1:-models}"
mkdir -p "$DIR"
if [ ! -f "$DIR/shenava-rizeh-v1.5.tzf" ]; then
  curl -sSL -o "$DIR/shenava-rizeh-v1.5.tzf" "$MODEL_URL"
fi
ACTUAL=$(sha256sum "$DIR/shenava-rizeh-v1.5.tzf" | cut -d' ' -f1)
if [ "$ACTUAL" != "$MODEL_SHA" ]; then
  echo "SHA mismatch! expected $MODEL_SHA got $ACTUAL" >&2
  rm -f "$DIR/shenava-rizeh-v1.5.tzf"
  exit 1
fi
echo "model OK: $DIR/shenava-rizeh-v1.5.tzf ($ACTUAL)"
[ -f "$DIR/silero_vad.onnx" ] || curl -sSL -o "$DIR/silero_vad.onnx" "$VAD_URL"
echo "vad → $DIR/silero_vad.onnx"
