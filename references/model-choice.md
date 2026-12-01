# Model choice

## Models file format

```json
{
  "version": 1,
  "providers": {
    "provider-a": { "notes": "Limits, concurrency and anything else that affects capacity." }
  },
  "default": [
    { "provider": "provider-a", "model": "model-id", "reasoning_effort": "medium" }
  ],
  "model_lists": {
    "producer.focused": [
      { "provider": "provider-a", "model": "model-id", "reasoning_effort": "low" }
    ]
  }
}
```

`model_lists` maps assignment types from `assignment-types.json` to ordered
entries. `default` and `providers` are optional. Write each model ID the way the
runtime expects it, and each effort as a value the runtime supports for that
model. A provider names the model maker and the allowance pool its models draw
from. Two provider names that share one allowance count as one pool for capacity
decisions, and two names for the same maker count as one provider for independence.

## Choosing an entry

Usually take the first entry that suits the work, has the tools and access it
needs and has capacity. Choosing a later entry for suitability or expected demand
is a choice within the list; record the reason. Missing tools, modality, context or
approval make an entry unsuitable for the assignment. They are not evidence that
the model is unavailable. Routing away from a provider that is close to a limit is
such a choice. Treating an entry as unavailable must rest on the failure evidence
below.

Lists that span several providers give more room to balance load and to keep
evaluations independent. A list with one provider is valid.

Consider expected demand over the delivery horizon: remaining allowance and reset
windows, concurrent and planned work, the coordinator's and auditor's own
consumption, how much the assignment reads and writes, cache reuse, tool loops and
likely rework, handoffs and evaluation. Estimate from comparable actual work where
possible. Allowances across providers are not comparable by raw tokens, prices or
nominal multipliers. Avoid quotas, equal-use targets and spending aimed at a reset.
Do not abandon a productive worker's context just to redistribute load. Higher
effort and cheaper tokens are not better by themselves.

## Independence for evaluations

The authors of a version are the models that produced or materially changed it,
including repairs and coordinator integration edits. A material change alters
content or behaviour beyond formatting, renames or mechanical merging. A work
product that ships in the version, unchanged or adapted, makes its author an
author of the version, even when it was produced as research or investigation.
Material a producer only learned from, such as a report it read before writing its
own code, does not. `roles/coordinator.md` gives the order for choosing an
evaluator; ties follow list order.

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

Use the next suitable entry after an established failure. If every entry fails,
report the evidence and continue only independent authorised work, without
claiming success or spending money the owner has not approved. A fallback cannot
remove owner approval, permissions, evidence obligations or independent
evaluation. For a worker whose model fails during an assignment, recover as
`references/worker-lifecycle.md` describes.

Difficulty or poor results may justify a different assignment type or model, but
they are not unavailability. Resolve actual tool, authority and environment
blockers instead of treating them as model quality failures. When an owner
instruction overrides a model list, follow it and report any loss of provider
variety or fallback.

## Evaluate and retain learning

Use the project's existing learning owners. Compare investigation coverage and
later rereads; research discovery and missed sources; production outcomes and
repair burden; evaluators' missed failures, false alarms and evidence;
qualitative judgments against actual experience; and the auditor's decision
improvements net of its own consumption. Include coordinator demand, actual
provider usage when observable, failed dispatches and handoff costs. No model
ranking, single benchmark or successful scenario proves improved delivery.
