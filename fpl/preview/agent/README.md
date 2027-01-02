# Private FPL agent

The agent reads the verified Mission Control feeds and writes a private snapshot of Classic and Draft. It cannot submit moves. The GW19 planner preserves earlier gameweek scores before optimising the next. Subsequent weeks use the latest verified model and a single-deadline optimiser with no hits, the five-point individual loss limit and five free transfers entering GW24.

Use Node, Python, NumPy and SciPy with the regular owner feed configuration. Set FPL_AGENT_DIR to a dedicated absolute private directory outside the checkout with permissions 0700. Run `node preview/agent/monitor.cjs` from the FPL directory. The scheduled task lives separately. Serialize runs and keep the output outside Git, web roots and logs. The solver receives data via standard input.

The agent writes current.json and FPL-Agent.html. Treat warnings as missing verification. Exit 2 means neither squad could be verified. The last verified file is historical. Refresh the season model after every deadline. Check fresh club news and any unreported account changes before making a move. Confirmed Draft transactions require separate verification.
