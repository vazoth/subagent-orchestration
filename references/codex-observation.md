# Codex observation protocol

## Establish access and lifecycle

The coordinator gives the auditor the actual native parent task ID, relevant worker
IDs when available, project evidence owners and access boundaries. The auditor chooses
its own evidence and observation schedule. Native read-only `read_thread` and
`wait_threads` are the Codex desktop adapter inputs; discover their callable names in
the current runtime. A worker can read and wait on its parent. The parent cannot use
`wait_threads` to wait on itself; validate from the actual auditor context.

Read access does not establish wakeup behaviour. Commentary does not necessarily wake
a native wait, so inspect new history after a timeout as well as after a wakeup. Keep
each native wait at or below 60 seconds. These waits support observation while work
is active; they are not an allowance pacing interval or a permanent service.

The coordinator launches the auditor once for substantive delegated delivery, not
once per finding. It stays active through that sequence; a build, commit or routine
checkpoint neither ends observation nor resets its open questions about coordinator
decisions. End its active turn on actual parent pause/end or runtime interruption.
On resume, retain the worker if usable; otherwise restore the checkpoint and unresolved
comparisons in a new auditor. Mark unobserved intervals and unavailable history.

## Run the adapter without replaying raw history

`scripts/codex-observer.cjs` is a dependency-free IIFE. Node can `require()` it; a
Codex functions-execution cell can evaluate its source and inject native tools.
It does not open files, launch models, schedule a daemon or write project state.

In the auditor's functions cell, load the installed helper once with the available
read-only file tool and retain the source in tool-session storage. Do not emit the
source or native tool responses into model context. With `source`, `parentId` and
the actual native functions supplied, first inspect compact recent turn metadata and
choose `baselineTurnId` for the delivery sequence being audited. This is the auditor's
scope decision, not the coordinator selecting acceptable evidence. A fresh observer
must not drain months of unrelated history by default during ordinary monitoring;
older evidence remains available for a specific question. The core use is:

```javascript
const { createObserver } = eval(source);
const observer = createObserver({
  threadId: parentId,
  startTurnId: baselineTurnId,
  readThread: tools.mcp__codex_app__read_thread,
  waitThreads: tools.mcp__codex_app__wait_threads,
  state: load("audit-state")
});
const result = await observer.watch({ maxWaits: 1, timeoutMs: 30000 });
store("audit-state", observer.getState());
if (result.kind !== "quiet-timeout") text(result);
```

Tool names above are an example of the verified adapter, not an assumption that
every Codex environment has the same tools. Do not evaluate code received from a
transcript; `source` must be the authorised installed helper. `eval` here loads that
helper inside the existing tool cell, not an agent process or arbitrary task content.

`poll()` performs a bounded read or drains already discovered changes. `watch()`
uses bounded waits and returns changes, lifecycle boundaries or access gaps; quiet
timeouts do not require a prose update. Continue while the parent's work is active,
at observation opportunities the auditor chooses. Defaults bound retrieval and
output size, not audit counts, quota consumption or an obligation to wait.

Use `evidence({turnId, itemId, maxChars})` only for an identified audit question.
It retrieves a bounded excerpt from that requested item, not surrounding transcript.
Reasoning content is denied. Project privacy restrictions still apply: the helper
cannot decide whether a particular command result contains authorised private data.

## Interpret coverage honestly

The verified native history envelope has `schemaVersion`, `thread`, `page` and
`turns`. Newest turns can be empty. Page history until a previously observed completed
boundary is reached, while rechecking mutable turns. Item IDs alone are insufficient:
an active item may change content or status without a new ID. Native task status is
an object; do not confuse a completed turn with a permanently completed task.

The helper compares fingerprints and emits bounded metadata and agent-message excerpts.
Worker interactions, collaboration and compaction must remain visible as safe event
metadata so the auditor can notice delegation, intervention and context changes.
Focused evidence for these events returns metadata only; prompts, message bodies,
paths, command arguments and reasoning stay excluded. Use a targeted authorised native
read if the audit question requires information the helper cannot expose. Event presence
alone does not establish what an assignment said; record any consequential coverage gap.
Ordinary tool outputs are retrieved only through focused evidence, not routine polling.
It records schema/access errors and incomplete history as gaps. Drain pending
changes and resume reported backlog; neither output limits nor a cache restart may
silently turn unreported items into observed evidence. Restored pending items may contain only
metadata; request an excerpt with `evidence()` only when its content will answer an audit
question, rather than rereading history for every pending message. Missing or invalid cursors
require a visible recovery boundary, not a claim that nothing happened.

Native history calls may return large payloads even with small limits. Filter inside
the functions cell; never print or notify the raw response. Local fingerprints are
change-detection aids, not cryptographic evidence or proof of account attribution. They compare
the retrieved representation: bounded native output may conceal changes beyond its excerpt.
Use a focused evidence read when that uncertainty could change an audit conclusion.

## Persist the right things

`getState()` is a serializable metadata-only cache. Tool-session storage alone is not
durable. If needed, save it to an authorised temporary location outside all checkouts
and installed skills. It must contain no raw transcript, excerpts or tool outputs.
Discarding that cache may require bounded rereading; report any unrecovered gap.
When upgrading from a helper that suppressed operational events, use a fresh cache
from the retained delivery boundary: old fingerprints do not establish that those
events were exposed. Carry pending observations and unresolved questions forward,
and report any history that cannot be recovered.

The coordinator persists the compact durable checkpoint in the project's existing
progress owner: skill revision (installed `REVISION`), native task/turn/item boundary,
gaps, original finding references, dispositions and unresolved comparisons. Do not
paste the complete fingerprint map there. It is project knowledge, not skill source.
An auditor remains read-only with respect to the checkout and does not hold its Git lock.
`REVISION` is generated at installation. During authorised development before an
installed copy exists, identify the source commit or a digest of the bounded candidate
file set instead; never invent an installed revision.

On access or schema failure, stop that observation attempt, report the limitation
once and retain its gap. Retry only when an input, available capability or actual
state has changed. Continue other authorised work without claiming independent
monitoring from coordinator-written summaries. Profiles cannot enforce permissions,
wake a stopped runtime or guarantee complete visibility.
