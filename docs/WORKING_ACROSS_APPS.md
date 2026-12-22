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
- "Quality is the priority. Efficiency is secondary." (21 December 2026.)
- "Remember to always across Claude Claude Code and Claude Duet use the most efficient model and effort without compromising quality" (22 December 2026.) Read together: quality sets the floor, and among the ways of working that hold it, the most efficient one is used.
- "Make sure emphasis is out on getting the granular detail 100% right and that it will work 100% and 100% of the time." In practice: prove each claim by running it, check each figure against its source, name what could not be proven, and never promise 100%.
- No employer or client internal data goes into any of these tools.
- Rules that belong to one build stay in that build's own files (`CLAUDE.md`, `LEDGER.md`, `fpl/CLAUDE.md`).

## 8. Model and effort

The rule, in the person's words. 21 December 2026: "Quality is the priority. Efficiency is secondary." 22 December 2026: "use the most efficient model and effort without compromising quality". Read together: quality sets the floor. Among the models and effort levels that hold it for a step, use the most efficient one.

What "holds quality" means here. No side-by-side quality test of the models has been run on these builds, so a cheaper model is never assumed to be as good as a dearer one. It qualifies for a step only when something other than the model decides the result: a written plan it builds to, a check that passes or fails on the pushed commit, and a review or audit by a session that wrote none of the work and runs a higher tier. Where none of those exists, the cheaper choice does not qualify.

Tiers. The first tier is the most capable model the account offers on the day, by its maker's own ranking. The second, third and fourth are the next ones down. Model versions change: use the newest released version of a tier, and remember that a session keeps the model it was given until someone switches it.

| Kind of work | Model | Effort | Why quality holds |
|---|---|---|---|
| Plans, architecture, root-cause debugging | First tier | High. The highest only for a decision that is hard to undo | Nothing downstream catches a wrong plan, so capability is the only safeguard |
| The independent review or audit before a merge. Anything whose words or figures reach the person or a published page | First tier | High | This review is the quality gate for every row below it |
| Building to a written plan that has a gate | Second tier | High | The plan fixes what to build, the gate proves that it runs, and the first-tier review reads it |
| Worker sessions on narrow parallel lanes, each with a brief and its own checks | Third tier | Its default, raised to high after a failed check | Only where every lane is audited against its brief by a higher tier before it merges. Without that audit this row does not apply and the lane moves up a row |
| Checks, re-runs, data pulls, record keeping, merging lanes that were already reviewed | Third or fourth tier | Default | A pass or fail result does not depend on the model |
| Scheduled runs and timed wakes | The smallest tier that can do the run's own work | Default | A wake only starts another session. The work is done there, on that session's own row |

Rules that go with the table:

1. When it is unclear which row a step belongs in, use the higher row.
2. Step up as soon as a safeguard fails. A gate that fails twice on the same step, a review that sends the work back, or an audit that finds a stub or a deferred item moves that step up one row.
3. To see what a session runs, read its own session record and the co-author line on its newest commit, where the app writes one. In `HANDOVER.md`, under "Not proven", name any work that was done below its row, so that the next owner can have it reviewed.
4. No model or effort level replaces a passing check on the pushed commit and an independent review by a session that wrote none of the work.
5. Start a fresh session for each piece of work from `HANDOVER.md`. Do not keep one session for months. A session near the end of its context has its earlier work condensed, and detail is lost.
6. Take first the efficiency that costs no quality: short sessions, one owner per run so that nothing runs twice, work pushed at every passing step so that nothing is redone, and no more parallel sessions than the weekly allowance can carry to a merged, reviewed state.

What the records showed, by date. These are readings, not rules.

- 21 December 2026. The two largest Claude Code sessions ran the second tier at the highest effort setting with fast mode on, and their workers ran the third tier. All of them stopped on the weekly limit on 19 and 20 December. The largest cost visible was session length, not the model: one session, open since September, had a context 94% full and a record that counts 232 worker starts.
- 22 December 2026. One Claude Code orchestrator was switched to the first tier at the highest effort setting, with fast mode on; the workers it starts still run the third tier, one version behind the newest, on a choice recorded in that build's own files. One new Claude Code session signs its commits with the newest second-tier version, and its record shows no model. One Claude Duet task runs an older second-tier version although it was set up for the first tier. That orchestrator's own note says about 24 sessions took the account from the warning level to the weekly limit in about two hours on 19 December.

Where it is set: in Claude Duet, in Settings, in the Model row, with Effort inside it. One pick covers the main channel and new tasks, so the rows above cannot be set per kind of work there, and the pick may not reach tasks that are already running, briefs, check-ins or scheduled runs. In Claude Code it is set per session, inside that session, and an orchestrator names the model of each worker it starts. No session can change its own or another session's model or effort, so each row holds only where the person, or the session that starts a worker, has picked it.
