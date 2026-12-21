#!/usr/bin/env bash
# Full QA: syntax -> build -> 150+ functional checks in Chromium. WebKit acceptance: see CLAUDE.md.
set -euo pipefail
cd "$(dirname "$0")/.."
node --check src/app_full.js
python3 qa/test_calendar_refresh.py
python3 build.py
cp dist/ComebackBlueprint.html qa/ComebackBlueprint.html
cd qa && node qa_full.js | tail -3
