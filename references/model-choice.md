# Model choice

## Models file format

```json
{
  "version": 1,
  "providers": {
    "provider-a": { "notes": "Concurrency limits and anything else coordinators need to know." }
  },
  "default": [
    { "provider": "provider-a", "model": "model-id", "reasoning_effort": "medium",
      "min_reasoning_effort": "low", "max_reasoning_effort": "high" }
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
meta-auditors, whose entries are equal options. `default` and `providers` are
optional. Write each model ID the way the runtime expects it, and each effort as a
value the runtime supports for that model. `reasoning_effort` is the effort the
coordinator starts from. `min_reasoning_effort` and `max_reasoning_effort` are
optional and give the range within which the coordinator may adjust it for an
assignment. Without them, the effort is fixed. A provider names the model maker.
Two names for the same maker count as one provider for independence.

## Choosing an entry

Take the first suitable entry. An entry is suitable when its model has the tools,
modality, context and access the assignment needs. List order is the owner's
judgment of which model does that kind of work best, and the assignment type
already carries the kind of work, so your own view that another model would do it
better is no reason to skip an entry. Skipping an unsuitable entry is a choice
within the list; record the reason. The lists for verifiers, consultants and
meta-auditors are equal options instead: the authors of the work, or the
coordinator's provider, decide among them, as `roles/coordinator.md` describes. An
unsuitable entry is not evidence that the model is unavailable. Treating an entry
as unavailable must rest on the failure evidence below. Higher effort and cheaper
tokens are not better by themselves.

Lists that span several providers keep evaluations independent and leave a
fallback when one provider fails. List each provider at most once: rejections and
outages usually affect a whole provider, so a second model from the same
provider rarely helps when the first fails, and adds little independence. A list
with one provider is valid.

## Independence for evaluations

The authors of a version are the models that produced or materially changed it,
including repairs and coordinator integration edits. A material change alters
content or behaviour beyond formatting, renames or mechanical merging. A work
product that ships in the version, unchanged or adapted, makes its author an author
of the version, even when it was produced as research or investigation. Material a
producer only learned from, such as a report it read before writing its own code,
does not. `roles/coordinator.md` gives the order for choosing an evaluator. When
more than one entry qualifies, take the first listed. In a standing evaluation, the
rule applies to each unit separately, and a unit's authors are those of its own
change, as `roles/coordinator.md` defines.

## Prove unavailability by attempting dispatch

Discovery is not an availability test. A model the runtime offers anywhere, such as
in its model picker or as a model override, can run as a worker. A model missing
from the runtime's list of subagent models, an agent roster, discovery, model
lists, capability metadata, recommendations or a cached health view is not
unavailable on that basis. Do not skip an entry because a list omits it, a forecast
predicts it will fail, or you assume the provider cannot serve it. Attempt native
dispatch to the exact model with authorised billing and supported settings.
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
- **Provider-wide rejection or outage:** affects only the demonstrated scope.
- **Configuration, authentication or permission error:** remedy it if authorised.
- **Ambiguous launch outcome:** check the live agent list and wait once before
  starting another worker. If the status still can't be established, recover as
  `references/worker-lifecycle.md` describes for a lost worker.

Do not infer a provider-wide failure from one model's failure. A timeout, slow
response, silence, poor output, unfinished assignment or failed evaluation alone is
not proof of unavailability. If a rejection is conclusively provider-wide, reuse
that evidence for the provider's other models until the time the rejection names
or a change in conditions; then attempt again instead of relying on stale evidence.

## When entries fail

After an established failure, use the next candidate: the next suitable entry in
an ordered list, another entry that qualifies in an equal-option list, or the next
case in an independence order. Wait instead only when the rejection says when the
model will be back and a delay that long won't hold up the project; attempt again
at that time. When the return time is uncertain, or the wait would hold up the
project, use the next candidate. Report the choice. If every entry fails, report
the evidence and continue only independent authorised work, without claiming
success or spending money the owner has not approved. A fallback cannot remove
owner approval, permissions, evidence obligations or independent evaluation. For a
worker whose model fails during an assignment, recover as
`references/worker-lifecycle.md` describes.

Difficulty or poor results may justify a higher effort within the entry's range, or
another assignment type when the work turns out to be a different kind, but they
are not unavailability. Resolve actual tool, authority and environment blockers
instead of treating them as model quality failures. When an owner instruction
overrides a model list, follow it and report any loss of provider variety or
fallback.

## Evaluate and retain learning

Use the project's existing learning owners. Compare investigation coverage and
later rereads; research discovery and missed sources; production outcomes and
repair burden; evaluators' missed failures, false alarms and evidence;
qualitative judgments against actual experience; and the auditor's decision
improvements net of its own consumption. Include coordinator demand, actual
provider usage when observable, failed dispatches and handoff costs. No model
ranking, single benchmark or successful scenario proves improved delivery.
