#!/usr/bin/env bash
# Runs inside android-emulator-runner once the emulator has booted (FC-29, ADR-042): installs the
# E2E build, then runs the Maestro flows, keeping the report and screenshots for upload.
set -euo pipefail

APK="apps/mobile/android/app/build/outputs/apk/release/app-release.apk"
OUT="${MAESTRO_OUT:-maestro-out}"
mkdir -p "$OUT"

adb install -r "$APK"
maestro test apps/mobile/e2e/checkout.yaml \
  --format junit --output "$OUT/report.xml" \
  --debug-output "$OUT/debug"
