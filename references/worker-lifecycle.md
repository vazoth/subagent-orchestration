# Worker lifecycle

A worker is one launched agent running one assignment on one model.

## States and roster

| State | Meaning |
| --- | --- |
| Running | The worker is in a turn. |
| Idle | The worker finished its last turn, keeps its context and can take related follow-up work. |
| Closed | The coordinator retired the worker. It gets no further work. |
| Lost | The worker can't be reached, or its state can't be established. |

Keep a roster entry for every worker: assignment, role, assignment type, model
actually used and its effort, native agent ID, state, work product location and
last checkpoint.
Keep the roster where the process table in `roles/coordinator.md` says, so it
survives compaction and, for work spanning sessions, resumption.

## Launch

Launch only after deciding to delegate, and within concurrency limits: the
runtime's agent slots and any concurrency limits in the models file's notes. A launch
counts only once the runtime returns an agent ID or status. If a launch has no
observable result, check the live agent list before trying again, so you don't
create a duplicate worker. If its status still can't be established after the list
and one bounded wait, treat it as a lost worker.

## Reuse or replace

Send related follow-up to the same worker: repairs, questions about its output and
retests of a new version. Launch a new worker when the work is unrelated, when
independence requires a different author, when the work turns out to need a
different assignment type, or when the worker's context has degraded, for example
through repeated misunderstandings after compaction.

A standing verifier stays idle between units. Send each unit as a follow-up task
that names its version. A replacement standing verifier continues from the ledger
instead of the old transcript.

An investigator retained for the coordinator's questions also stays idle between
questions. A replacement continues from what it recorded.

## While a worker runs

- Wait with long timeouts, such as several minutes. A native wait returns as soon as
  a worker finishes or sends a message, and each timeout costs you a full request.
  Check the worker's state after each timeout.
- Slowness or silence alone doesn't justify an interruption. Use the worker's
  activity history to tell a slow worker from one repeating a failing action.
- When a worker shows no new output or file changes for much longer than
  comparable work takes, ask it for its status. If it is stuck waiting on a tool,
  such as a browser or a visual viewer, interrupt it and redirect it to another way
  of doing the step.
- Send information with a message and new work with a follow-up task.
- Interrupt only when the assignment changed, the owner stopped the work, the
  worker repeats a failing action or works outside its scope, or it conflicts with
  another worker.

## Turn completion

A final answer ends the worker's turn, not the worker. Review the result and record
the work product with its authoring models. Keep the worker idle while related
follow-up is likely.

## Close

Close a worker when its assignment and related repairs are done, when the delivery
sequence ends, or when its slot is needed for higher-priority work. When work
pauses, keep idle workers whose context will still apply on resume if the runtime
keeps them, and close the rest. Before a pause or a close, confirm that everything
a worker knows that matters is in its report or the project's artifacts, and ask
the meta-auditor, if there is one, for a checkpoint. Use the runtime's close
operation if it has one. Otherwise interrupt any running turn and mark the worker
closed in the roster. You must not reuse a closed worker.

## Lost workers

1. Confirm the state with the live agent list and one bounded wait.
2. Recover the worker's last output if the runtime still has it.
3. Stop the old worker if you can. If its state is unknown, inspect shared state
   for partial changes before allowing new writes. If you can't stop it, have the
   replacement write in a separate place, such as its own branch or copy.
4. List what is done, partial and missing.
5. Launch a replacement with the brief, that list and evidence references, without
   the old transcript. For the independence rule, partial work counts as authored
   by the lost worker's model. If you can't tell who wrote a partial change, count
   every worker that could have written it as an author.
6. Record the gap in the roster.

## Model unavailable during an assignment

Record the failure evidence from the attempted dispatch as
`references/model-choice.md` describes, then wait or continue with the next
candidate as it describes, recovering as for a lost worker.

## Owner stops or cancels the work

Interrupt running workers, record their state and partial work, and close them.

## Resuming

Rebuild the roster from where it was kept and from the live agent list. The roster
is authoritative: you must not reuse a worker it records as closed, even if the
runtime still lists it. Do not reuse a live agent the roster doesn't know; report
it. Reuse idle workers whose context still applies, close those no longer needed,
and relaunch missing workers only for outstanding work, starting from their
checkpoints. A replacement meta-auditor marks the unobserved interval.

## In Codex

Codex provides native collaboration tools to spawn an agent, give it a follow-up
task, send it a message, wait for agents, interrupt an agent and list live agents.
Discover their callable names in the current runtime instead of assuming them.
Some runtimes make them unavailable inside scripting cells; call them as direct
tool calls there.

Spawn every worker with `fork_turns: "none"` and the chosen model and reasoning
effort. A spawn that forks the conversation history keeps the coordinator's model
and effort and ignores the override.

An unfiltered list of live agents can return the final report of every finished
agent. When you check the list, limit it to the agents you need, for example by
task path.
