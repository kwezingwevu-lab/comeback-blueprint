#!/usr/bin/env bash
# Full QA: syntax -> build -> 220+ functional checks in Chromium -> PWA offline acceptance. Exits non-zero on any failure.
# WebKit (Safari engine) acceptance is separate: node qa/webkit.js (see CLAUDE.md).
set -eo pipefail
cd "$(dirname "$0")/.."
# The user lives in Johannesburg (UTC+2). Every date the app derives must be right in that zone, so the whole suite runs in it.
export TZ=Africa/Johannesburg
# The two helper self-tests take seconds, so they run first (K103): a data change that breaks one shows in the first minute.
# Calendar refresh helper: parser and diff self-test (the live sweep is run by hand: node tools/calendar-refresh.js --geocode).
node tools/calendar-refresh.js --selftest | tail -1
# Price drift helper: offline self-test against tools/prices/fixture (the live check is run by hand: node tools/price-refresh.js).
node tools/price-refresh.js --selftest | tail -1
node --check src/app_full.js
node --test qa/backup_recovery.cjs
python3 build.py
cp dist/ComebackBlueprint.html qa/ComebackBlueprint.html
# The whole suite takes about ten minutes. Run it as a background job and poll the output file: a foreground tool call with a ten-minute limit kills Chromium inside section AE ("Navigating frame was detached").
# Every FAIL prints on one line (a multi-line detail once pushed the failing check's name out of a tail -3).
cd qa && node qa_full.js | grep -E '^(FAIL|ALL PASS|RESULT|NOTE)'
# AI layer (LEDGER 36): the artifact build in a viewer-like frame with a mock "sample" capability; Stop, every error class, text never parsed as HTML,
# the read-only tools, absence, and layout at 390 and 375 px.
node ai.js | grep -E '^(FAIL|AI ALL PASS|AI RESULT)'
# Installable/offline acceptance: serves dist/ over local HTTP, installs the service worker, kills the server, reloads.
node pwa.js | tail -2
