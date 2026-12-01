# Model choice

## Models file format

```json
{
  "version": 1,
  "usage_command": "prints each provider's allowance use and reset times",
  "providers": {
    "provider-a": { "notes": "Limits, concurrency and anything else that affects capacity." }
  },
  "default": [
    { "provider": "provider-a", "model": "model-id", "reasoning_effort": "medium" }
  ],
  "model_lists": {
    "producer.routine": [
      { "provider": "provider-a", "model": "model-id", "reasoning_effort": "low" }
    ]
  }
}
```

`model_lists` maps assignment types from `assignment-types.json` to lists of
entries in order of preference, except for verifiers, consultants and
meta-auditors, whose entries are equal options. `default`, `providers` and
`usage_command` are optional. Write each model ID the way the runtime expects it,
and each effort as a value the runtime supports for that model. `usage_command` is
a shell command that prints each provider's current allowance use and reset times.
A provider names the model maker and the allowance pool its models draw from. Two
provider names that share one allowance count as one pool for capacity decisions,
and two names for the same maker count as one provider for independence.

## Choosing an entry

Take the first entry that suits the work, has the tools and access it needs and has
capacity. List order is the owner's judgment of which model does that kind of work
best, so the entries are not interchangeable. Choosing a later entry for
suitability or capacity is a choice within the list; record the reason. Capacity
means the provider can take the work now, within its limits and concurrency;
allowance pace alone never moves work down an ordered list. The lists for
verifiers, consultants and meta-auditors are equal options instead: the authors of
the work, or the coordinator's provider, decide among them, as
`roles/coordinator.md` describes. Missing tools, modality, context or approval make
an entry unsuitable for the assignment. They are not evidence that the model is
unavailable. Treating an entry as unavailable must rest on the failure evidence
below.

Lists that span several providers keep evaluations independent and leave a
fallback when one provider is exhausted. List each provider at most once: limits
and outages usually affect a whole provider, so a second model from the same
provider rarely helps when the first fails, and adds little independence. A list
with one provider is valid.

## Keeping allowances in step

Allowance left unused at a reset is lost, and a provider used up early leaves the
work it does best without its model. Keep each provider's allowance in step with
its reset window through which work you delegate and how much of it. Never move an
assignment to a model less suited to it only to even out usage.

When the models file has a `usage_command`, run it at the start of a session and
before launching each batch of assignments, and keep the readings in the progress
record. Without one, estimate from the provider notes and the work this session
has launched, weighted by how much each assignment reads and writes, its tool loops
and its likely rework. A provider is behind when the share of its window that has
passed exceeds the share of its allowance used, and ahead in the opposite case.
Compare providers by these shares, never by raw tokens, prices or nominal
multipliers.

- Your own session is often the largest consumer. Delegate substantive work instead
  of doing it yourself, and hand reading-heavy work to investigators.
- When a provider is behind and will clearly have allowance left at its reset, use
  it for work its models are listed for that improves the outcome, such as a
  further independent evaluation, a deeper investigation or a research pass the
  owner's priorities support. Work that does not improve the outcome is waste even
  when the allowance would otherwise be lost.
- When a provider's remaining allowance won't last until its reset at the current
  pace, save it for the work its models lead: give it no optional work, and when
  its short window, such as a five-hour limit, is nearly spent, wait for that window
  when the assignment can wait. Work its models lead stays with them unless the
  entry is unsuitable or a dispatch actually fails.

Your final report gives the readings at the start and end, and, when your own
provider pulled ahead, which provider should run the next coordinator session.
When readings stay out of step across sessions, propose a change to the owner's
models file with the evidence. The owner decides.

Do not abandon a productive worker's context just to redistribute load. Higher
effort and cheaper tokens are not better by themselves.

## Independence for evaluations

The authors of a version are the models that produced or materially changed it,
including repairs and coordinator integration edits. A material change alters
content or behaviour beyond formatting, renames or mechanical merging. A work
product that ships in the version, unchanged or adapted, makes its author an author
of the version, even when it was produced as research or investigation. Material a
producer only learned from, such as a report it read before writing its own code,
does not. `roles/coordinator.md` gives the order for choosing an evaluator. When
more than one entry qualifies, prefer the provider furthest behind its allowance
window. In a standing evaluation, the rule applies to each unit
separately, and a unit's authors are those of its own change, as
`roles/coordinator.md` defines.

## Prove unavailability by attempting dispatch

Discovery is not an availability test. A model missing from discovery, model
lists, capability metadata, recommendations or a cached health or allowance view
is not unavailable on that basis. Do not skip an entry because a list omits it, a
forecast predicts exhaustion, or you assume the provider cannot serve it. Attempt
native dispatch to the exact model with authorised billing and supported settings.
You must have an attempted dispatch that demonstrably failed before moving on for
unavailability. Do not send malformed requests to manufacture that evidence.

Keep the attempted provider, model and effort, a timestamp or native event ID, the
actual error or status and its scope, without secrets or raw private transcripts.
An explicit launch rejection or a failed invocation attributable to the model or
provider can establish failure. A runtime fallback is acceptable only when its
observable record shows the attempted model and its actual failure before the
substitution. Hidden automatic substitution is not proof. Check the actual model
identity where the runtime exposes it. When a runtime silently substituted a model,
record the model actually used and count its work as that model's for authorship.
If the runtime cannot perform or expose the attempt, report that gap instead of
claiming a model outage.

## Classify failures

- **Model-specific rejection:** affects only that model.
- **Provider or shared-pool exhaustion or outage:** affects only the demonstrated
  scope.
- **Configuration, authentication or permission error:** remedy it if authorised.
- **Ambiguous launch outcome:** check the live agent list and wait once before
  starting another worker. If the status still can't be established, recover as
  `references/worker-lifecycle.md` describes for a lost worker.

Do not infer a provider-wide failure from one model's failure. A timeout, slow
response, silence, poor output, unfinished assignment or failed evaluation alone is
not proof of unavailability. If a rejection is conclusively provider-wide, reuse
that evidence for models in the same pool until the indicated reset or a change in
conditions; then attempt again instead of relying on stale evidence.

## When entries fail

Use the next suitable entry after an established failure, or, in an equal-option
list, another entry that qualifies. If every entry fails, report the evidence and
continue only independent authorised work, without claiming success or spending
money the owner has not approved. A fallback cannot remove owner approval,
permissions, evidence obligations or independent evaluation. For a worker whose
model fails during an assignment, recover as `references/worker-lifecycle.md`
describes.

Difficulty or poor results may justify a higher effort, or another assignment type
when the work turns out to be a different kind, but they are not unavailability.
Resolve actual tool, authority and environment blockers instead of treating them as
model quality failures. When an owner instruction overrides a model list, follow it
and report any loss of provider variety or fallback.

## Evaluate and retain learning

Use the project's existing learning owners. Compare investigation coverage and
later rereads; research discovery and missed sources; production outcomes and
repair burden; evaluators' missed failures, false alarms and evidence;
qualitative judgments against actual experience; and the auditor's decision
improvements net of its own consumption. Include coordinator demand, actual
provider usage when observable, failed dispatches and handoff costs. No model
ranking, single benchmark or successful scenario proves improved delivery.
