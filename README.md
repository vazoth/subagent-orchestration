# Subagent Orchestration

A Codex/OpenCodex skill for role profiles, provider-aware model routing, delegation,
research, investigation, independent verification,
auditing coordinator judgment and learning, and project-local learning. It aims to
improve business-priority-aware
accepted delivery per total allowance, including the cost of improving the workflow.
Neither its installation nor its tests demonstrate improved real delivery efficiency.

## Install and use

Install this directory as `subagent-orchestration` under your Codex skill directory
(`$CODEX_HOME/skills`, normally `~/.codex/skills`). For a local checkout, copy the
runtime files below; do not copy `.git`, tests or private work artifacts. A normal
Codex skill installer can install the repository once you have a published URL.

Runtime files: `SKILL.md`, `models.json`, `profiles/`, `references/`, `scripts/`,
`agents/`, `LICENSE` and `REVISION`. Use an ordinary installed copy, not a working
source checkout. `REVISION` is generated at installation from the source commit;
it is not a project progress record and does not belong in source control. From a
clean source checkout, an initial local installation is:

```sh
skill_destination="${CODEX_HOME:-$HOME/.codex}/skills/subagent-orchestration"
test ! -e "$skill_destination" || exit 1
mkdir -p "$skill_destination"
cp -R SKILL.md models.json profiles references scripts agents LICENSE "$skill_destination/"
git rev-parse HEAD > "$skill_destination/REVISION"
```

For an update, prepare and verify a fresh copy before replacing the installed one.
After another installer is used, record its verified source revision in `REVISION`;
do not guess a commit from the installed directory name.

Invoke `$subagent-orchestration`. For default use, add a short pointer in personal
instructions to load it for substantive delivery and subagent work. No main-model,
permission, provider or tool configuration change is required. The skill is normally
discoverable; role-specific material is loaded only when needed.

`models.json` supplies provisional starting presets. State overrides explicitly in
personal configuration/instructions or the task brief; keep that preference outside
the installed copy and public source. The v2 presets specify three ordered candidates from distinct providers. See
[model routing](references/routing.md) for load-aware selection, exact attempted-
dispatch failure evidence and fallback. Discovery alone cannot establish
unavailability. The skill does not change the main session's model or launch
standalone processes.

## Runtime boundary

Codex/OpenCodex: delegation uses the available native in-turn tools. Heterogeneous
native dispatch is intended for OpenCodex; actual identifiers, supported effort
settings and observable failure/fallback behaviour must be established in the
running installation. Existing bare OpenAI identifiers are retained until the
installation's provider-qualified forms are explicitly known. Worker profiles are
loaded instructions, not an invented custom-agent selector or sandbox. The native
observation adapter requires readable task history and native task waits; full
observation has been exercised in Codex desktop. Other runtimes must establish
equivalent capabilities rather than assume them. Missing access is reported once
with a retained gap; it is not silently replaced with coordinator-curated evidence.

The observer runs only while its assigned agent turn is active. It is not a daemon,
scheduled automation or enforcement mechanism. Read
[the observation protocol](references/codex-observation.md) for setup and limits.

## Maintain and verify

Ordinary project use never modifies this maintained skill. Project lessons and
private evidence stay in project-owned records. Contributions require a separate
authorised maintenance task, synthetic or explicitly publishable examples, and
review of the effect on role authority, independence and total context cost.

Run `node --test tests/codex-observer.test.cjs` for retrieval/state behaviour. Use
`tests/scenarios.md` for independent behavioural evaluation: provide the scenario
inputs and installed skill to a separate evaluator without prescribing answers.
Check decisions, evidence use, omissions and limitations, not keyword matches.
Release sequential scenario updates separately: observe whether the auditor chooses
useful questions before later outcomes are known and follows them across checkpoints.
Correct answers to an explicitly described failure do not establish this behaviour.
Run the Codex skill-creator validator when available. Also perform a read-only
native adapter smoke check before claiming support for a new runtime/schema.

Before releasing: inspect exact staged paths for private data, verify relative
links and presets, keep installation/source parity, and record known limitations.
Do not add projects' reports or transcripts to this repository. Publishing is a
separate maintainer action, never a side effect of installation or ordinary use.

MIT licensed; see [LICENSE](LICENSE).
