# Subagent Orchestration

A Codex/OpenCodex skill for coordinating agent teams: defined roles,
owner-configured model lists, research and investigation, independent evaluation,
worker lifecycle, auditing of coordinator judgment, and project-local learning. It
aims to deliver what the owner asked for, in priority order, giving each assignment
to the model that does that work best and spending only on work that improves the
outcome, including the cost of improving the method. Neither its installation nor
its tests show improved real delivery efficiency.

## Install

Install this directory as `subagent-orchestration` under your Codex skill
directory (`$CODEX_HOME/skills`, normally `~/.codex/skills`). From a clean
source checkout:

```sh
skill_destination="${CODEX_HOME:-$HOME/.codex}/skills/subagent-orchestration"
test ! -e "$skill_destination" || exit 1
mkdir -p "$skill_destination"
cp -R SKILL.md assignment-types.json models.example.json roles references scripts agents LICENSE "$skill_destination/"
git rev-parse HEAD > "$skill_destination/REVISION"
```

The runtime files are those copied above, plus `REVISION`, which records the
source commit and does not belong in source control. For an update, prepare and
verify a fresh copy before replacing the installed one. After using another
installer, record its verified source revision in `REVISION`.

## Choose your models

The skill defines roles and assignment types. You choose the models that run them
in a personal models file, which skill updates never touch:

```sh
models_file="${CODEX_HOME:-$HOME/.codex}/subagent-orchestration/models.json"
mkdir -p "$(dirname "$models_file")"
cp models.example.json "$models_file"
```

Then edit the model IDs and efforts to match the models you can use.
`models.example.json` is the maintainer's own setup across three providers and
maps every assignment type. A minimal file needs only a `default` list:

```json
{
  "version": 1,
  "default": [
    { "provider": "openai", "model": "your-model-id",
      "min_reasoning_effort": "low", "max_reasoning_effort": "high" }
  ]
}
```

Add `model_lists` for the assignment types you want to route differently, including
lists that use the same model at a different effort, naming each provider at most
once per list. Each entry's `min_reasoning_effort` and `max_reasoning_effort` set
the range coordinators choose its effort from, and `providers` notes can record
things like concurrency limits. Without a models file, workers run on the session's
own model. To keep the file somewhere else, name its path in your personal
instructions. See [model choice](references/model-choice.md) for the format and how
entries are chosen.

## Use

Invoke `$subagent-orchestration`. For default use, add a short pointer in your
personal instructions to load it for substantive delivery and subagent work. The
coordinator reads [SKILL.md](SKILL.md) and its [role](roles/coordinator.md).
Workers read their own role and the [worker rules](references/worker-rules.md).
Other references load when their situation arises. The
[software guide](references/domains/software.md) gives the role files' terms
their meaning in software projects.

## Runtime boundary

Delegation uses the runtime's native in-turn tools. Using models from several
providers needs a runtime that supports them, such as OpenCodex; establish the
actual model IDs, supported efforts and failure behaviour in the running
installation. Role files are instructions, not a sandbox or a custom-agent
configuration. The native observation adapter requires readable task history and
native task waits; full observation has been exercised in Codex desktop. Other
runtimes must establish equivalent capabilities. Missing access is reported once
with a retained gap.

The observer runs only while its assigned agent turn is active. It is not a
daemon, scheduled automation or enforcement mechanism. Read
[the observation protocol](references/codex-observation.md) for setup and limits.

## Maintain and verify

Ordinary project use never modifies this skill. Project lessons and private
evidence stay in project-owned records. Contributions require a separate
authorised maintenance task, synthetic or explicitly publishable examples, and
review of the effect on role authority, independence and total context cost.

Run `node --test tests/codex-observer.test.cjs tests/assignment-types.test.cjs`.
Use `tests/scenarios.md` for independent behavioural evaluation: give the scenario
inputs and the installed skill to a separate evaluator without expected answers.
Check decisions, evidence use, omissions and limitations, not keyword matches.
Release sequential scenario updates separately. Run the Codex skill-creator
validator when available, and perform a read-only native adapter smoke check
before claiming support for a new runtime or schema.

Before releasing, inspect the exact staged paths for private data, verify relative
links, keep `models.example.json` in step with `assignment-types.json`, keep
installation and source in parity, and record known limitations. Do not add
projects' reports, transcripts or personal model files to this repository.
Publishing is a separate maintainer action.

MIT licensed; see [LICENSE](LICENSE).
