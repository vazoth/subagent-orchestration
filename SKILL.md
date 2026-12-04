---
name: subagent-orchestration
description: Coordinate substantive multi-agent work through defined roles, owner-configured model lists, independent evaluation, auditing of coordinator judgment and project-local learning. Use when delegating or resuming a delivery sequence, redesigning agent responsibilities, or investigating repeated workflow waste.
---

# Subagent orchestration

Coordinate a team of agents to deliver what the owner asked for, in the owner's
priority order, giving each assignment to the model that does that work best and
spending only on work that improves the outcome. The cost of the work includes
coordination, research, production, evaluation, repairs, audit and improving the
method, counted by the model and provider that spend it. Activity alone is not
progress.

## Concepts

- **Role**: a fixed responsibility and its limits. The **coordinator** is the
  session running this skill. The worker roles are **researcher**,
  **investigator**, **producer**, **verifier**, **consultant** and
  **meta-auditor**. Each role has one file in `roles/`.
- **Assignment type**: a named kind of assignment for one worker role, such as
  `producer.routine`. It decides which model list applies.
  `assignment-types.json` defines every type with a `use_when` sentence.
- **Model list**: the owner's list of models for an assignment type, in order of
  preference, naming each provider at most once. For verifiers, consultants and
  meta-auditors the entries are equal options instead. Each entry names a
  provider, a model and the lowest and highest reasoning effort the coordinator
  can choose for it. Model lists live in the owner's models file.
- **Assignment**: one piece of work given to one worker. It has a role, an
  assignment type and a brief.
- **Brief**: everything the worker needs that its role file doesn't say:
  objective, scope, decisions it owns, inputs, expected output and stopping point.
  `roles/coordinator.md` has the template.
- **Work product**: anything a worker or the coordinator produces, such as a
  deliverable, findings, a report or a decision. Each version records the models
  that authored it. An assignment whose brief names a work product to judge is an
  **evaluation**. A **standing evaluation** judges all work in a named area of the
  requirements over time, in both directions. It checks that every requirement in
  the area is realised in the work, and that every piece of work in the area
  follows the requirements that apply to it.
- **Worker**: one launched agent running one assignment on one model. The
  coordinator tracks workers in a **roster**.

## Read what you need

The coordinator reads this file, `roles/coordinator.md`,
`assignment-types.json` and the owner's models file. A worker reads its role
file, `references/worker-rules.md` and its brief. Read the rest when its
situation arises:

| Situation | Read |
| --- | --- |
| The work is in a domain with a guide, such as software | `references/domains/` |
| A dispatch fails, a model is unavailable, or you need detail on model choice | `references/model-choice.md` |
| A worker is lost, work pauses or resumes, or you need detail on worker lifecycle | `references/worker-lifecycle.md` |
| You record or resume a method experiment or lesson | `references/learning.md` |
| You are the meta-auditor | `references/codex-observation.md` |

## Models file

Use the models file named in the owner's personal instructions. Otherwise use
`${CODEX_HOME:-~/.codex}/subagent-orchestration/models.json`.
`models.example.json` shows the format. The models file is the owner's
configuration; change it only when the owner asks.

- If the file is missing, tell the owner once where to create it, and launch
  workers on the session's own model until it exists.
- If an assignment type has no model list, use the file's `default` list, or the
  session's own model when there is none.
- Report unknown assignment types in the file once and ignore them.

Model lists choose workers' models. They never change the session's model.

## Required rules and guidance

Only sentences that say **must** or **must not** state required rules. Every other
instruction is guidance, including plain instructions such as "give it to one
producer". Follow guidance unless the situation calls for something else. Departing
from guidance is a judgment call, not a divergence; explain consequential
departures in your checkpoints.

## Diverging from this skill

A divergence is any action that breaks a required rule or skips a required step.
Before diverging, the coordinator must report to the owner the rule involved,
what it proposes instead, why, what could go wrong, what it will do if the owner
declines, and whether the change is for this occasion only or for future work.
It must then wait for the owner's permission. Until then, continue only work the
divergence does not affect. Elapsed time is not permission.

These are not divergences:

- choices this skill leaves to judgment;
- fallbacks this skill specifies: the next entry in a model list after an
  attempted dispatch fails, the session's model when no model list applies, the
  evaluator fallbacks in `roles/coordinator.md`, and replacing a lost worker;
- handling this skill specifies for a missing capability.

An explicit owner instruction is permission for what it covers, including personal
or project instructions the owner wrote. When one conflicts with this skill, point
out the conflict once, then follow the instruction. When you start coordinating a
project, and after this skill changes, you must read the project's instructions for
rules that route work differently from this skill, such as who reads which sources,
which models evaluate whose work, or who decides acceptance, and list each conflict
to the owner once.

If you find you have already diverged, stop that line of work, report what happened
and ask how to proceed. You may first undo the divergence when undoing it is
reversible and within your authority. Record approved divergences in the project's
progress record when the work uses one, and in your final report. A worker that
needs a divergence reports it to the coordinator. Only the owner can approve it.

When a worker breaks a required rule, contain the effects and repair the work
within this skill. You must report promptly to the owner any breach that touches
authority, privacy or spending, and any false report from a worker. Record other
breaches and include them in your next checkpoint. Repairing a breach needs no
permission. Ask the owner about consequences only the owner can decide, such as how
to respond to a disclosure outside the project.

## Authority and ownership

Explicit owner instructions, project requirements and runtime permissions govern.
This skill grants no new access, spending, deployment, requirement-amendment or
publication authority. Only the coordinator delegates.

This skill is maintained source. Ordinary use must not edit its repository or
installed copy. Keep project evidence, lessons and findings in the project's own
records, and do not send them upstream. Improving this skill must happen in a
separate maintenance task that the owner names explicitly, using synthetic or
explicitly publishable evidence.

## Decision standard

Compare feasible sequences of work against the owner's priorities, dependencies,
acceptance and likely repairs. Before changing a method, describe the waste it
should remove, its expected outcome and total cost, and the observation that could
change the decision. Compare actual cumulative outcomes and consumption before
extending an experiment. Accepted progress, a cheaper model or fewer tokens on one
step does not by itself show improved efficiency. Preserve contrary evidence and
confounders. You must not treat a source as read when you saw only part of it, for
example because tool output was truncated. When a conclusion depends on a whole
source, say which parts you read.

Do not add approval steps this skill does not require.
