# Model routing and provider resilience

## Separate the decisions

Role determines responsibility and authority; preset determines the initial model
preference for a particular assignment. Model selection is an empirical and
revisable hypothesis, not a capability ranking. The coordinator's own model is
outside worker presets. The v2 models.json format contains ordered candidates
(primary, first fallback, second fallback), each naming provider, model and effort.
Preserve three distinct providers AND independent allowance pools; a different
provider label alone does not prove independent entitlement. Use explicit
authorised overrides if an installation uses different identifiers or pools.

OpenCodex heterogeneous native delegation is an intended runtime. Use its native
in-turn launcher and actual supported arguments; do not substitute CLI processes
or user-visible tasks. Bare OpenAI IDs retain the existing Codex spelling;
Anthropic and Z.ai IDs use their provider-qualified spelling. Resolve runtime
syntax explicitly, without changing provider or guessing a different model.
"default" effort means omit the override and use the runtime's identified default,
not send an invented effort enum. Other effort settings require runtime support.
If the necessary modality, tool access, context or approval is absent, that is a
suitability/authority problem, not evidence that a model is unavailable.

## Allocate demand before dispatch

Consider expected work over the useful delivery horizon: remaining/resetting
allowances, concurrent and planned work, coordinator and auditor consumption,
role-specific input/output and reasoning demand, cache reuse, tool loops, and
expected rework, handoffs, review and acceptance. Estimate from comparable actual
work where possible. Allowances across providers are not comparable by raw token
counts, prices or nominal multipliers. Shared use and rounded readings constrain
attribution. Do not invent conversion rates or efficiency savings.

Select a sufficiently capable candidate before dispatch. Deliberately reordering
a chain for a particular assignment based on suitability and anticipated demand
is routing, not fallback; keep all three providers distinct and make the actual
selection explicit. Avoid artificial quotas, equal utilisation targets, or
exhaustion-driven spending. Do not abandon productive retained context simply to
redistribute load. Higher effort and cheaper tokens are not inherently better.

Initial preferences reflect provisional comparative advantages: Z.ai for extensive
investigation, automation and bounded construction; Anthropic for interpretation,
general construction and experiential judgement; OpenAI for persistent research,
rigorous review and verification. These are hypotheses, not universal properties.
Test alternatives on actual role-specific work. Preserve Claude's useful
interpretation without permitting unauthorised narrowing or reinterpretation;
bound GPT's diligence by meaningful completion conditions without suppressing
rigour. Apply authority, evidence and completion rules to every provider.

## Prove unavailability by attempting the selected model

Discovery is NOT an availability test. A model missing from discovery, model lists,
capability metadata, recommendations or a cached health/allowance view is not
unavailable on that basis. Do not skip a selected candidate because a list omits it,
a forecast predicts exhaustion, or the coordinator assumes the provider cannot
serve it. Attempt native dispatch to the exact selected model/provider, with
authorised billing and supported settings, even when discovery suggests absence.
An actual attempted dispatch that demonstrably fails is required before fallback
on grounds of unavailability. Do not deliberately send malformed requests to
manufacture that evidence.

Retain the attempted provider/model and effort, timestamp or native event ID,
actual error/status and failure scope, without secrets or raw private transcripts.
An explicit launch rejection or failed invocation attributable to the selected
model/provider can establish failure. A native runtime fallback is acceptable only
when its observable record establishes the attempted candidate and actual failure
before substitution; hidden automatic substitution or discovery-based skipping
is not proof. Check actual model identity where exposed; do not claim a model
was used or failed without evidence. If the runtime cannot perform or expose the
attempt, report the capability/evidence gap, not an invented model outage.

Classify the evidence: model-specific rejection (only that model), explicit
provider/shared-pool exhaustion or outage (only the demonstrated scope),
configuration/authentication/permission error (remedy if authorised), or ambiguous
transport/launch outcome (resolve status before starting a duplicate worker).
Do not infer a provider-wide failure from an isolated model failure. A timeout,
slow response, silence, bad output, unfinished assignment or failed product test
alone is not proof of unavailability. If an actual rejection is conclusively
provider-wide, reuse that retained attempted-dispatch evidence for models in the
same affected pool until the indicated reset/recovery or changed conditions;
do not repeatedly attempt a demonstrably exhausted pool. On changed conditions,
attempt again rather than relying indefinitely on stale failure evidence.

Use the next suitable authorised candidate from a different provider after
established failure. If all candidates fail, report the evidence and continue
only independent authorised work; no invented success or unapproved API spend.
Fallback cannot remove owner approval, permissions, evidence obligations or
independent acceptance. Recover from retained project artifacts if worker context
cannot transfer; ensure the prior worker cannot conflict with its replacement.

Escalation is separate: difficulty or poor results may justify a stronger or
differently suited assignment, but not a claim of unavailability. Resolve actual
tool, authority and environment blockers rather than treating them as model
quality failures. If an explicit override conflicts with a preset, respect user
authority and report any loss of provider diversity or viable fallback.

## Evaluate and retain learning

Use the existing project learning owners. Compare investigation coverage and
downstream rereads; research discovery, verification and missed sources;
implementation accepted outcomes and repair burden; verifier missed defects,
false positives and evidence; experiential judgement against actual experience;
and auditor decision improvements net of its own consumption. Include
coordinator demand, actual provider usage when observable, failed dispatches and
handoff costs. No model ranking, single benchmark or successful scenario proves
improved delivery. Meta-audit routing when it could change consequential decisions.
