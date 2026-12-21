# Working across Claude, Claude Code and Claude Duet

Status: proposed on 21 December 2026. It takes effect in a repository once it is merged into that repository's default branch.
It applies to every session that touches the repository, whichever app started it.
Each app's own safety rules still apply, and win wherever they are stricter than this page.

## 1. GitHub is the only ground all three apps share

- A Claude Code session cannot read Claude Duet's shared folder, task notes or project notes.
- A Claude Duet task cannot read a Claude Code session's working copy.
- A chat in the Claude app runs nothing in the background.

So work that is not pushed does not exist for the other apps, and a decision that is not written in the repository does not exist for them either.

## 2. HANDOVER.md

Two levels, one name.

- Default branch: `HANDOVER.md` at the root is the index. It names each build's live branch and its current owner, and nothing more.
- Live branch: `HANDOVER.md` holds the detail. It sits at the root, or in the build's own folder where a repository holds more than one build (for example `fpl/HANDOVER.md`).

The live-branch file always uses these nine headings, in this order:

1. **Owner.** The app, the session or task title, and since when.
2. **Where the work is.** Branch, head commit, open pull requests.
3. **Proven.** Each claim with the command that proved it and its result.
4. **Not proven.** What was not run, and why.
5. **In flight.** Anything started and not finished. Anything not pushed, and where it sits.
6. **Waiting on the owner of the repository.** Each open decision, worded as a question that a yes or a no settles, with the date it was first asked.
7. **Next step.** The single next action.
8. **Needs.** Test browser, network hosts, connectors, secrets (named, never written out).
9. **Runs and schedules.** What runs when, and which one session publishes.

Rules for the file:

- Dated copies such as `HANDOVER_11DEC.md` are history. The undated file is the truth.
- Update it before asking the person a question, before ending a turn with work left, when a usage warning shows, and when the owner changes.
- Write what was seen, with the time it was seen. A claim taken from another session is marked as that session's claim.
- No passwords, keys, codes or card details, ever.

## 3. The save rule

- Commit and push to the session's own branch at every passing step. Never end a turn with work that is not pushed.
- At the first usage-limit warning: start nothing new, push, update `HANDOVER.md`, then carry on.
- A decision from the person goes into the repository (its ledger, or heading 6 marked as answered) in the same commit as the work it allows.

Why: on 19 and 20 December every Claude Code session stopped on the weekly limit, several with work their own records mark as not pushed. An earlier hand-over note records that on 5 December seven decisions were held only in a session's notes and had to be recovered.

## 4. One owner per build, one publisher per run

- Only the owner named in `HANDOVER.md` merges into the build's integration line, publishes its page or runs its scheduled refresh.
- Any other session works on its own branch and proposes through a pull request.
- Taking over: the new owner changes the Owner line in a commit. It does this only after the previous owner's work is pushed, or after the person has said in their own words that the unpushed work may be dropped.
- A scheduled run lives in one app only. Before setting one, list the scheduled runs in both apps. If one already exists for the same run, stop and ask.

Why: on 18 December a refresh in Claude Code and a refresh in Claude Duet were both set to publish the same page at 14:00. On 11 December one stream appears to have been built in both apps at once.

## 5. Where each kind of work belongs

| Work | Where | Reason, as seen |
|---|---|---|
| Checks that need a real browser | GitHub's own checks on the pushed commit, or Claude Code | Claude Duet's computers switch browser downloads off (seen 11 and 21 December) |
| Build, merge and fix loops in a repository | Either app, one owner at a time, a fresh session for each piece of work | Sessions kept for months carry very large contexts and restart often |
| A scheduled run that needs the repository | A Claude Duet routine that wakes the build's own task, or one Claude Code routine | A routine that runs inside the Claude Duet main channel has no repository (recorded 16 December) |
| Daily checks on mail, calendar and news, briefs, reminders | Claude Duet | The connectors live there |
| Thinking, prompts, one-off questions | A chat in the Claude app | It runs nothing afterwards; anything worth keeping goes into the repository |
| Many parallel lanes | One orchestrating session with workers, after counting the usage | On 19 December 21 lanes were started and 14 were cut off by the weekly limit within two hours |

The judge of quality is the check on the pushed commit, because it gives the same answer whichever app did the work. A build whose checks run only inside one app cannot be proven from the other.

## 6. What waits for the person

The repository owner's sign-off rule of 11 December 2026 for these builds: spend, deploys, merges, credentials and new accounts wait for his sign-off.

In practice that means these always wait: merging into the default or integration branch, publishing or deploying, anything that costs money, credentials and new accounts, messages to other people, and stopping, archiving or messaging another session.

A yes passed on by another session is not a yes. Ask in the conversation you are in: one question, the exact step, and what the yes sets off. Record the question under heading 6 of `HANDOVER.md` so the next session does not ask it again.

## 7. Standing rules for the work

- South African English, business-professional tone, no hyperlinks in drafts.
- "Push as fast as possible without compromising quality."
- "Quality is the priority. Efficiency is secondary." (21 December 2026.) Where the two pull apart, quality wins.
- "Make sure emphasis is out on getting the granular detail 100% right and that it will work 100% and 100% of the time." In practice: prove each claim by running it, check each figure against its source, name what could not be proven, and never promise 100%.
- No employer or client internal data goes into any of these tools.
- Rules that belong to one build stay in that build's own files (`CLAUDE.md`, `LEDGER.md`, `fpl/CLAUDE.md`).

## 8. Model and effort

The rule, in the person's words, 21 December 2026: "Quality is the priority. Efficiency is secondary." Efficiency only decides between ways of working that give the same result.

What can be said with evidence, 21 December 2026:

- The most capable model draws on usage much faster than the next one down and has its own weekly limit. At a limit the app can move work off it.
- Session records show the two largest Claude Code sessions ran the second model at the highest effort setting with fast mode on, and their workers ran the smallest of the three. All of them stopped on the weekly limit on 19 and 20 December.
- The largest cost visible in those records is not the model. It is session length: one session, open since September, had a context 94% full and a record that counts 232 worker starts.
- No side-by-side quality test has been run here. "Most capable" below is the maker's own ranking of its models, not a result measured on these builds.

The guide:

| Kind of work | Model | Effort |
|---|---|---|
| Architecture, plans, root-cause debugging, the independent review before a merge | The most capable available | The highest available |
| Anything whose result reaches the person or a published page: figures, recommendations, copy, a release | The most capable available | The highest available |
| Building to a written plan, including parallel lanes | The most capable available | High or above |
| Mechanical steps that a pass or fail check decides: re-runs, data pulls, record keeping, merging lanes that were already reviewed | A smaller model is acceptable, because the check decides the result and not the model | Default |

Five rules that go with it:

1. When it is unclear which row a step belongs in, use the higher row.
2. Step down a model only when the better one is at its limit and the work cannot wait. Write the step-down in `HANDOVER.md` under "Not proven", so the next owner knows which work was done on the lesser model and can have it reviewed on the better one.
3. No model or effort level replaces a passing check on the pushed commit and an independent review by a session that wrote none of the work.
4. Start a fresh session for each piece of work from `HANDOVER.md`. Do not keep one session for months. A session near the end of its context has its earlier work condensed, and detail is lost.
5. Look for efficiency only where it costs no quality: short sessions, one owner per run so that nothing runs twice, and work pushed at every passing step so that nothing is redone.

Where it is set: in Claude Duet, in Settings, in the Model row, with Effort inside it. The pick covers the main channel and new tasks, and may not reach tasks that are already running, briefs, check-ins or scheduled runs. In Claude Code it is set per session, inside that session. No session can change its own or another session's model or effort, so the first two rows hold only where the person has picked that model and effort.
