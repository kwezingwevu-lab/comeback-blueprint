#!/usr/bin/env node
/* Kept so that the command written in the records of 25 December 2026 still runs. Since that evening the check itself lives in
   pipeline/intel_limits.cjs, which is the chain's first stage (pipeline/fullchain.sh LIMITS) and what qa/bake.cjs A7 measures
   with (ERRORS.md E-278). Usage and exit codes are unchanged: node retests/gw16_rehearsal/intel_limits.cjs [fpl dir]. */
"use strict";
process.exit(require("../../pipeline/intel_limits.cjs").cli(process.argv[2]));
