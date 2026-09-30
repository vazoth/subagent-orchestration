'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');

const { createObserver } = require('../scripts/codex-observer.cjs');

function nativePage(threadId, turns, options = {}) {
  const nextCursor = Object.prototype.hasOwnProperty.call(options, 'nextCursor')
    ? options.nextCursor
    : null;
  return {
    structuredContent: {
      schemaVersion: 1,
      thread: { id: threadId, status: options.status || { type: 'active' }, updatedAt: options.updatedAt ?? 101 },
      page: {
        order: 'newest_first',
        limit: turns.length,
        nextCursor,
        hasMore: Boolean(options.hasMore),
      },
      turns,
    },
  };
}

function turn(id, items = [], status = 'running') {
  return { id, status: status === 'running' ? 'inProgress' : status, startedAt: 102, items };
}

function agent(id, text, phase = 'final') {
  return { type: 'agentMessage', id, text, phase };
}

function user(id) {
  return { type: 'userMessage', id, content: [{ type: 'text', text: 'synthetic user content' }] };
}

function command(id, output = 'synthetic command output') {
  return {
    type: 'commandExecution',
    id,
    command: 'synthetic-command --flag',
    cwd: '/synthetic/worktree',
    status: 'completed',
    exitCode: 0,
    durationMs: 4,
    output,
  };
}

function reasoning(id) {
  return { type: 'reasoning', id, summary: 'synthetic reasoning summary', content: 'private synthetic reasoning' };
}

function operationalEvent(type, id, fields = {}) {
  return { type, id, ...fields };
}

function sequenceReader(responses) {
  let index = 0;
  const calls = [];
  const readThread = async (input) => {
    calls.push(input);
    const response = responses[Math.min(index++, responses.length - 1)];
    if (typeof response === 'function') return response(input);
    if (response instanceof Error) throw response;
    return response;
  };
  readThread.calls = calls;
  return readThread;
}

const quietWait = async () => ({ structuredContent: { polls: [], errors: [], timedOut: true } });

test('the helper is a require module and an expression without Node globals', async () => {
  const source = require('node:fs').readFileSync(require.resolve('../scripts/codex-observer.cjs'), 'utf8');
  const expressionApi = vm.runInNewContext(source, { Number, JSON, Math });
  assert.equal(typeof expressionApi.createObserver, 'function');
  assert.equal(typeof createObserver, 'function');
});

test('MCP text content is parsed through the same bounded native schema', async () => {
  const payload = nativePage('thread-content', [turn('turn-content', [agent('agent-content', 'synthetic content')])]);
  const readThread = async () => ({ content: [{ type: 'text', text: JSON.stringify(payload.structuredContent) }] });
  const observer = createObserver({ threadId: 'thread-content', readThread, waitThreads: quietWait });
  const result = await observer.poll();
  assert.equal(result.changes[0].source.itemId, 'agent-content');
});

test('empty latest turns produce a bounded turn checkpoint', async () => {
  const readThread = sequenceReader([nativePage('thread-empty', [turn('empty-latest', [])])]);
  const observer = createObserver({ threadId: 'thread-empty', readThread, waitThreads: quietWait });

  const result = await observer.poll();
  assert.equal(result.changed, true);
  assert.equal(result.changes[0].kind, 'turn');
  assert.equal(result.changes[0].source.turnId, 'empty-latest');
  assert.deepEqual(observer.getState().turns['empty-latest'].items, {});
});

test('new and changed items are fingerprinted without exposing sensitive item fields', async () => {
  let current = [nativePage('thread-change', [turn('turn-1', [agent('agent-1', 'first text'), command('command-1')])])];
  const readThread = async () => current[0];
  const observer = createObserver({ threadId: 'thread-change', readThread, waitThreads: quietWait });

  const first = await observer.poll();
  assert.equal(first.changes.length, 2);
  assert.equal(first.changes[0].excerpt.text, 'first text');
  assert.equal(first.changes.some((change) => change.metadata.type === 'commandExecution'), true);
  assert.equal(JSON.stringify(first).includes('synthetic-command'), false);
  assert.equal(JSON.stringify(first).includes('synthetic command output'), false);
  assert.equal(JSON.stringify(observer.getState()).includes('first text'), false);

  current = [nativePage('thread-change', [turn('turn-1', [agent('agent-1', 'changed text'), command('command-1', 'changed output'), agent('agent-2', 'appended')])])];
  const second = await observer.poll();
  assert.equal(second.changes.length, 3);
  assert.equal(second.changes.filter((change) => change.change === 'changed').length, 2);
  assert.equal(second.changes.filter((change) => change.change === 'added').length, 1);
  assert.equal(JSON.stringify(second).includes('changed output'), false);
});

test('pagination scans bounded pages and leaves a resumable gap', async () => {
  const first = nativePage('thread-pages', [turn('new-turn', [agent('new-item', 'new')])], { hasMore: true, nextCursor: 'cursor-1' });
  const second = nativePage('thread-pages', [turn('older-turn', [agent('old-item', 'old')])], { hasMore: false });
  const readThread = sequenceReader([first, second]);
  const observer = createObserver({ threadId: 'thread-pages', readThread, waitThreads: quietWait, maxPages: 2 });

  const result = await observer.poll();
  assert.equal(result.changes.length, 2);
  assert.equal(readThread.calls.length, 2);
  assert.equal(readThread.calls[0].turnLimit, 3);
  assert.equal(readThread.calls[0].includeOutputs, true);
  assert.equal(result.backlog, null);

  const limitedReader = sequenceReader([nativePage('thread-pages-limited', [turn('new-turn', [agent('new-item', 'new')])], { hasMore: true, nextCursor: 'cursor-next' })]);
  const limited = createObserver({ threadId: 'thread-pages-limited', readThread: limitedReader, waitThreads: quietWait, maxPages: 1 });
  const limitedResult = await limited.poll();
  assert.deepEqual(limitedResult.backlog, { cursor: 'cursor-next', resumable: true });
  assert.equal(limitedResult.gaps.some((gap) => gap.code === 'history-incomplete'), true);
});

test('a resumable backlog cursor advances across successive bounded polls', async () => {
  const first = nativePage('thread-backlog', [turn('newest', [agent('newest-item', 'newest')])], { hasMore: true, nextCursor: 'cursor-1' });
  const second = nativePage('thread-backlog', [turn('older', [agent('older-item', 'older')])], { hasMore: true, nextCursor: 'cursor-2' });
  const third = nativePage('thread-backlog', [turn('oldest', [agent('oldest-item', 'oldest')])], { hasMore: false });
  const readThread = sequenceReader([first, second, third]);
  const observer = createObserver({ threadId: 'thread-backlog', readThread, waitThreads: quietWait, maxPages: 1 });

  const firstResult = await observer.poll();
  assert.deepEqual(firstResult.backlog, { cursor: 'cursor-1', resumable: true });
  const secondResult = await observer.poll();
  assert.deepEqual(readThread.calls[1].cursor, 'cursor-1');
  assert.deepEqual(secondResult.backlog, { cursor: 'cursor-2', resumable: true });
  const thirdResult = await observer.poll();
  assert.deepEqual(readThread.calls[2].cursor, 'cursor-2');
  assert.equal(thirdResult.backlog, null);
});

test('an explicit baseline bounds initial history and reports a missing baseline', async () => {
  const boundedFirst = nativePage('thread-baseline', [
    turn('latest', [agent('latest-item', 'latest')]),
    turn('baseline', [agent('baseline-item', 'baseline')], 'completed'),
  ], { hasMore: true, nextCursor: 'should-not-read' });
  const boundedReader = sequenceReader([boundedFirst, new Error('older page must stay unread')]);
  const bounded = createObserver({ threadId: 'thread-baseline', readThread: boundedReader, waitThreads: quietWait, startTurnId: 'baseline' });
  const boundedResult = await bounded.poll();
  assert.equal(boundedReader.calls.length, 1);
  assert.equal(boundedResult.backlog, null);
  assert.equal(bounded.getState().baselineFound, true);

  const missingReader = sequenceReader([nativePage('thread-baseline-missing', [turn('latest', [])])]);
  const missing = createObserver({ threadId: 'thread-baseline-missing', readThread: missingReader, waitThreads: quietWait, startTurnId: 'missing-baseline' });
  const missingResult = await missing.poll();
  assert.equal(missingResult.gaps.some((gap) => gap.code === 'baseline-not-found'), true);
});

test('pending changes drain in bounded chunks without repeating or losing unseen items', async () => {
  const items = Array.from({ length: 5 }, (_, index) => agent(`agent-${index}`, `message-${index}`));
  const readThread = sequenceReader([nativePage('thread-queue', [turn('turn-queue', items)])]);
  const observer = createObserver({ threadId: 'thread-queue', readThread, waitThreads: quietWait, maxChanges: 2 });

  const first = await observer.poll();
  assert.equal(first.changes.length, 2);
  assert.equal(first.pending, 3);
  const second = await observer.poll();
  assert.equal(second.changes.length, 2);
  assert.equal(second.pending, 1);
  const third = await observer.poll();
  assert.equal(third.changes.length, 1);
  assert.equal(third.pending, 0);
  const ids = [...first.changes, ...second.changes, ...third.changes].map((change) => change.source.itemId);
  assert.deepEqual(ids, ['agent-0', 'agent-1', 'agent-2', 'agent-3', 'agent-4']);
  assert.equal(readThread.calls.length, 1);
});

test('identical rescans do not render duplicate items', async () => {
  const page = nativePage('thread-dedupe', [turn('turn-dedupe', [agent('agent-dedupe', 'stable')])]);
  const readThread = sequenceReader([page, page]);
  const observer = createObserver({ threadId: 'thread-dedupe', readThread, waitThreads: quietWait });
  const first = await observer.poll();
  const second = await observer.poll();
  assert.equal(first.changes.length, 1);
  assert.equal(second.changed, false);
  assert.equal(second.changes.length, 0);
});

test('all current native event types are recognized as metadata-safe items', async () => {
  const types = ['hookPrompt', 'functionCallOutput', 'plan', 'fileChange', 'dynamicToolCall', 'webSearch', 'imageView', 'sleep', 'imageGeneration', 'enteredReviewMode', 'exitedReviewMode'];
  const items = types.map((type, index) => ({ type, id: `event-${index}`, content: [{ type: 'text', text: 'synthetic private text' }] }));
  const readThread = sequenceReader([nativePage('thread-native-types', [turn('turn-native-types', items)])]);
  const observer = createObserver({ threadId: 'thread-native-types', readThread, waitThreads: quietWait });
  const result = await observer.poll();
  assert.equal(result.gaps.some((gap) => gap.code === 'unknown-item-schema'), false);
  assert.equal(result.changes.length, types.length);
  assert.equal(JSON.stringify(result).includes('synthetic private text'), false);
});

test('worker, collaboration, and compaction events expose only safe operational metadata', async () => {
  const page = (workerKind, collaborationStatus, reasoningSummary = 'private reasoning one') => nativePage('thread-observed-events', [turn('turn-events', [
    operationalEvent('subAgentActivity', 'worker-event', {
      kind: workerKind, agentThreadId: 'thread-worker', agentPath: '/private/worker/path',
    }),
    operationalEvent('collabAgentToolCall', 'collab-event', {
      tool: 'wait', status: collaborationStatus, senderThreadId: 'thread-parent', receiverThreadIds: ['thread-target'],
      prompt: 'private coordination body', model: 'gpt-6.1-sol', reasoningEffort: 'high',
    }),
    operationalEvent('contextCompaction', 'compact-event'),
    { ...reasoning('reasoning-event'), summary: reasoningSummary },
  ])]);

  const initial = page('started', 'completed');
  const workerAndCollaborationChanged = page('completed', 'waiting');
  const reasoningChanged = page('completed', 'waiting', 'private reasoning two');
  const observer = createObserver({
    threadId: 'thread-observed-events',
    readThread: sequenceReader([initial, workerAndCollaborationChanged, reasoningChanged, reasoningChanged]),
    waitThreads: quietWait,
  });

  const first = await observer.poll();
  assert.equal(first.changed, true);
  assert.deepEqual(first.changes.map((change) => change.source.itemId), ['worker-event', 'collab-event', 'compact-event']);
  assert.equal(first.changes.every((change) => change.kind === 'item'), true);
  assert.deepEqual(first.changes[0].metadata, {
    type: 'subAgentActivity', kind: 'started', agentThreadId: 'thread-worker',
  });
  assert.deepEqual(first.changes[1].metadata, {
    type: 'collabAgentToolCall', status: 'completed', model: 'gpt-6.1-sol', effort: 'high', tool: 'wait',
    senderThreadId: 'thread-parent', receiverThreadIds: ['thread-target'],
  });
  assert.deepEqual(first.changes[2].metadata, { type: 'contextCompaction', occurred: true });
  const serializedFirst = JSON.stringify(first);
  for (const privateValue of ['/private/worker/path', 'private coordination body', 'private reasoning one']) {
    assert.equal(serializedFirst.includes(privateValue), false);
  }

  const changed = await observer.poll();
  assert.equal(changed.changed, true);
  assert.deepEqual(changed.changes.map((change) => change.source.itemId), ['worker-event', 'collab-event']);
  assert.deepEqual(changed.changes.map((change) => change.change), ['changed', 'changed']);
  assert.equal(changed.changes[0].metadata.kind, 'completed');
  assert.equal(changed.changes[1].metadata.status, 'waiting');

  const reasoningOnly = await observer.poll();
  assert.equal(reasoningOnly.changed, false);
  assert.deepEqual(reasoningOnly.changes, []);
  assert.equal(JSON.stringify(reasoningOnly).includes('private reasoning two'), false);

  const focusedEvent = await observer.evidence({ turnId: 'turn-events', itemId: 'collab-event' });
  assert.equal(focusedEvent.ok, true);
  assert.deepEqual(focusedEvent.metadata, changed.changes[1].metadata);
  assert.equal(focusedEvent.excerpt, undefined);
  assert.equal(JSON.stringify(focusedEvent).includes('private coordination body'), false);
  const focusedCompaction = await observer.evidence({ turnId: 'turn-events', itemId: 'compact-event' });
  assert.equal(focusedCompaction.ok, true);
  assert.equal(focusedCompaction.metadata.occurred, true);
  const reasoningEvidence = await observer.evidence({ turnId: 'turn-events', itemId: 'reasoning-event' });
  assert.equal(reasoningEvidence.ok, false);
  assert.equal(reasoningEvidence.error.code, 'reasoning-content-denied');

  const unchanged = await observer.poll();
  assert.equal(unchanged.changed, false);
  assert.deepEqual(unchanged.changes, []);
  const restored = createObserver({
    threadId: 'thread-observed-events',
    readThread: sequenceReader([reasoningChanged]),
    waitThreads: quietWait,
    state: observer.getState(),
  });
  const afterRestore = await restored.poll();
  assert.equal(afterRestore.changed, false);
  assert.deepEqual(afterRestore.changes, []);
});

test('safe operational event metadata survives pending-change recovery without duplicates', async () => {
  const page = nativePage('thread-event-recovery', [turn('turn-event-recovery', [
    operationalEvent('subAgentActivity', 'event-first', { kind: 'started', agentThreadId: 'thread-worker-first', agentPath: '/private/worker/first' }),
    operationalEvent('collabAgentToolCall', 'event-pending', {
      tool: 'wait', status: 'waiting', senderThreadId: 'thread-parent', receiverThreadIds: ['thread-worker-next'],
      model: 'gpt-6.1-sol', reasoningEffort: 'high', prompt: 'private pending payload',
    }),
  ])]);
  const firstObserver = createObserver({
    threadId: 'thread-event-recovery', readThread: sequenceReader([page]), waitThreads: quietWait, maxChanges: 1,
  });
  const first = await firstObserver.poll();
  assert.deepEqual(first.changes.map((change) => change.source.itemId), ['event-first']);
  const saved = firstObserver.getState();
  assert.equal(saved.pendingChanges.length, 1);
  assert.deepEqual(saved.pendingChanges[0].metadata, {
    type: 'collabAgentToolCall', status: 'waiting', model: 'gpt-6.1-sol', effort: 'high', tool: 'wait',
    senderThreadId: 'thread-parent', receiverThreadIds: ['thread-worker-next'],
  });
  assert.equal(JSON.stringify(saved).includes('private pending payload'), false);

  const restoredReader = sequenceReader([page]);
  const restored = createObserver({
    threadId: 'thread-event-recovery', readThread: restoredReader, waitThreads: quietWait, maxChanges: 1, state: saved,
  });
  const recovered = await restored.poll();
  assert.equal(recovered.changes[0].source.itemId, 'event-pending');
  assert.equal(recovered.changes[0].recovered, true);
  assert.deepEqual(recovered.changes[0].metadata, saved.pendingChanges[0].metadata);
  assert.equal(restoredReader.calls.length, 0);

  const afterRecovery = await restored.poll();
  assert.equal(afterRecovery.changed, false);
  assert.deepEqual(afterRecovery.changes, []);
  assert.equal(restoredReader.calls.length, 1);
});

test('state restores identities and rejects another thread owner', async () => {
  const page = nativePage('thread-restart', [turn('turn-1', [agent('agent-1', 'stable')])]);
  const firstObserver = createObserver({ threadId: 'thread-restart', readThread: sequenceReader([page]), waitThreads: quietWait });
  await firstObserver.poll();
  const saved = firstObserver.getState();

  const secondReader = sequenceReader([page]);
  const secondObserver = createObserver({ threadId: 'thread-restart', readThread: secondReader, waitThreads: quietWait, state: saved });
  const second = await secondObserver.poll();
  assert.equal(second.changed, false);
  assert.equal(second.changes.length, 0);

  const wrongOwner = createObserver({ threadId: 'other-thread', readThread: sequenceReader([nativePage('other-thread', [])]), waitThreads: quietWait, state: saved });
  assert.equal(wrongOwner.getState().gaps[0].code, 'state-thread-mismatch');

  const invalidState = createObserver({ threadId: 'thread-restart', readThread: sequenceReader([page]), waitThreads: quietWait, state: { version: 99, schemaVersion: 1, threadId: 'thread-restart' } });
  const invalidResult = await invalidState.poll();
  assert.equal(invalidResult.gaps.some((gap) => gap.code === 'state-schema-mismatch'), true);
});

test('pending metadata survives restart without persisting or refetching source text', async () => {
  const page = nativePage('thread-pending-restart', [turn('turn-1', [agent('agent-1', 'one'), agent('agent-2', 'two')])]);
  const firstObserver = createObserver({ threadId: 'thread-pending-restart', readThread: sequenceReader([page]), waitThreads: quietWait, maxChanges: 1 });
  const first = await firstObserver.poll();
  assert.equal(first.pending, 1);
  const saved = firstObserver.getState();
  assert.equal(saved.pendingChanges.length, 1);
  assert.equal(JSON.stringify(saved).includes('two'), false);

  const secondReader = sequenceReader([page]);
  const secondObserver = createObserver({ threadId: 'thread-pending-restart', readThread: secondReader, waitThreads: quietWait, state: saved, maxChanges: 1 });
  const second = await secondObserver.poll();
  assert.equal(second.changes.length, 1);
  assert.equal(second.changes[0].source.itemId, 'agent-2');
  assert.equal(second.changes[0].excerpt, undefined);
  assert.equal(second.changes[0].excerptUnavailable, true);
  assert.equal(secondReader.calls.length, 0);
});

test('restart preserves a metadata queue larger than the output cap', async () => {
  const items = Array.from({ length: 1005 }, (_, index) => agent(`agent-large-${index}`, `synthetic-${index}`));
  const page = nativePage('thread-large-queue', [turn('turn-large-queue', items)]);
  const firstObserver = createObserver({ threadId: 'thread-large-queue', readThread: sequenceReader([page]), waitThreads: quietWait, maxChanges: 2 });
  await firstObserver.poll();
  const saved = firstObserver.getState();
  assert.equal(saved.pendingChanges.length, 1003);

  const secondObserver = createObserver({ threadId: 'thread-large-queue', readThread: sequenceReader([]), waitThreads: quietWait, state: saved, maxChanges: 2 });
  const result = await secondObserver.poll();
  assert.equal(result.changes.length, 2);
  assert.equal(result.changes[0].source.itemId, 'agent-large-2');
});

test('unknown schema and native access errors become classified gaps', async () => {
  const unknown = sequenceReader([{ structuredContent: { schemaVersion: 9 } }]);
  const observer = createObserver({ threadId: 'thread-error', readThread: unknown, waitThreads: quietWait });
  const schemaResult = await observer.poll();
  assert.equal(schemaResult.gaps.some((gap) => gap.code === 'schema-error'), true);

  const failing = sequenceReader([Object.assign(new Error('private synthetic failure'), { code: 'SERVICE_UNAVAILABLE' })]);
  const failingObserver = createObserver({ threadId: 'thread-error-2', readThread: failing, waitThreads: quietWait });
  const accessResult = await failingObserver.poll();
  assert.equal(accessResult.gaps.some((gap) => gap.code === 'native-access-error'), true);
  assert.equal(JSON.stringify(accessResult).includes('private synthetic failure'), false);
});

test('watch surfaces a native read failure as a checkpoint instead of hiding it in quiet timeout', async () => {
  const stable = nativePage('thread-watch-error', [turn('turn-1', [agent('agent-1', 'stable')])]);
  const failingReader = sequenceReader([stable, Object.assign(new Error('synthetic native outage'), { code: 'SERVICE_UNAVAILABLE' })]);
  const observer = createObserver({ threadId: 'thread-watch-error', readThread: failingReader, waitThreads: quietWait });
  await observer.poll();
  const result = await observer.watch({ maxWaits: 2, timeoutMs: 1 });
  assert.equal(result.kind, 'checkpoint');
  assert.equal(result.gaps.some((gap) => gap.code === 'native-access-error'), true);
  assert.equal(result.waits, 0);
});

test('watch preserves missing and structured native wait failures without raw error text', async () => {
  const stable = nativePage('thread-wait-failure', [turn('turn-1', [agent('agent-1', 'stable')])]);
  const missingReader = sequenceReader([stable, stable]);
  const missingObserver = createObserver({ threadId: 'thread-wait-failure', readThread: missingReader, waitThreads: async () => undefined });
  await missingObserver.poll();
  const missingResult = await missingObserver.watch({ maxWaits: 1, timeoutMs: 1 });
  assert.equal(missingResult.kind, 'checkpoint');
  assert.equal(missingResult.gaps.some((gap) => gap.code === 'wait-response-missing'), true);

  const errorReader = sequenceReader([stable, stable]);
  const errorObserver = createObserver({ threadId: 'thread-wait-failure', readThread: errorReader, waitThreads: async () => ({
    structuredContent: { polls: [], errors: [{ code: 'SERVICE_UNAVAILABLE', message: 'synthetic hidden error' }], timedOut: false },
  }) });
  await errorObserver.poll();
  const errorResult = await errorObserver.watch({ maxWaits: 1, timeoutMs: 1 });
  assert.equal(errorResult.kind, 'checkpoint');
  assert.equal(errorResult.gaps.some((gap) => gap.code === 'native-access-error'), true);
  assert.equal(JSON.stringify(errorResult).includes('synthetic hidden error'), false);
});

test('invalid cursors are recorded and do not expose native error text', async () => {
  const invalid = Object.assign(new Error('cursor contains synthetic secret'), { code: 'INVALID_CURSOR' });
  const readThread = sequenceReader([invalid]);
  const observer = createObserver({ threadId: 'thread-cursor', readThread, waitThreads: quietWait, state: {
    version: 1,
    schemaVersion: 1,
    threadId: 'thread-cursor',
    backlogCursor: 'stale-cursor',
    turns: {},
  } });
  const result = await observer.poll();
  assert.equal(result.gaps.some((gap) => gap.code === 'cursor-invalidated'), true);
  assert.equal(observer.getState().backlogCursor, null);
  assert.equal(JSON.stringify(result).includes('cursor contains synthetic secret'), false);
});

test('new gaps remain visible after retained gap history reaches its cap', async () => {
  const malformedItems = Array.from({ length: 125 }, (_, index) => ({ bad: `synthetic-${index}` }));
  const readThread = sequenceReader([nativePage('thread-gap-burst', [turn('turn-gap-burst', malformedItems)])]);
  const observer = createObserver({ threadId: 'thread-gap-burst', readThread, waitThreads: quietWait });
  const result = await observer.poll();
  assert.equal(result.gaps.length, 125);
  assert.equal(observer.getState().gaps.length, 100);
});

test('watch exposes nonfatal incomplete observation instead of a suppressible quiet marker', async () => {
  const complete = nativePage('thread-incomplete-watch', [turn('turn-1', [agent('agent-1', 'stable')])]);
  const incomplete = nativePage('thread-incomplete-watch', [turn('turn-1', [agent('agent-1', 'stable')])], { hasMore: true, nextCursor: 'synthetic-next' });
  const reader = sequenceReader([complete, incomplete]);
  const observer = createObserver({ threadId: 'thread-incomplete-watch', readThread: reader, waitThreads: quietWait, maxPages: 1 });
  await observer.poll();
  const result = await observer.watch({ maxWaits: 0 });
  assert.equal(result.kind, 'checkpoint');
  assert.equal(result.gaps.some((gap) => gap.code === 'history-incomplete'), true);
});

test('watch keeps unchanged waits internal, polls after timeout, and returns a quiet marker', async () => {
  const page = nativePage('thread-watch', [turn('turn-watch', [agent('agent-watch', 'stable')])]);
  const reader = sequenceReader([page, page, page, page]);
  const waits = [];
  const waitThreads = async (input) => {
    waits.push(input);
    return quietWait();
  };
  const observer = createObserver({ threadId: 'thread-watch', readThread: reader, waitThreads });
  await observer.poll();
  const result = await observer.watch({ maxWaits: 2, timeoutMs: 999999 });
  assert.equal(result.kind, 'quiet-timeout');
  assert.equal(result.waits, 2);
  assert.equal(waits.length, 2);
  assert.equal(waits[0].timeoutMs, 60000);
  assert.deepEqual(waits[0].targets[0], { threadId: 'thread-watch' });
  assert.equal(reader.calls.length, 4);
});

test('watch returns a checkpoint for a changed item and terminal status', async () => {
  const unchanged = nativePage('thread-watch-change', [turn('turn-1', [agent('agent-1', 'before')])]);
  const changed = nativePage('thread-watch-change', [turn('turn-1', [agent('agent-1', 'after')])]);
  const reader = sequenceReader([unchanged, unchanged, changed]);
  const waits = [];
  const observer = createObserver({ threadId: 'thread-watch-change', readThread: reader, waitThreads: async (input) => {
    waits.push(input);
    return { structuredContent: { polls: [{ schemaVersion: 1, cursor: 'wait-cursor', thread: { id: 'thread-watch-change' } }], errors: [], timedOut: false } };
  } });
  await observer.poll();
  const changedResult = await observer.watch({ maxWaits: 2, timeoutMs: 1 });
  assert.equal(changedResult.kind, 'checkpoint');
  assert.equal(changedResult.changed, true);
  assert.equal(waits[0].targets[0].threadId, 'thread-watch-change');

  const terminalReader = sequenceReader([nativePage('thread-terminal', [turn('turn-terminal', [], 'completed')], { status: { type: 'idle' } })]);
  const terminal = createObserver({ threadId: 'thread-terminal', readThread: terminalReader, waitThreads: quietWait });
  const terminalResult = await terminal.watch({ maxWaits: 0 });
  assert.equal(terminalResult.kind, 'checkpoint');
  assert.deepEqual(terminalResult.checkpoint.status, { type: 'idle' });
});

test('output truncation is bounded and evidence isolates one item', async () => {
  const page = nativePage('thread-evidence', [turn('turn-evidence', [
    agent('agent-evidence', '0123456789'),
    user('user-evidence'),
    command('command-evidence'),
    reasoning('reasoning-evidence'),
  ])]);
  const observer = createObserver({ threadId: 'thread-evidence', readThread: sequenceReader([page, page, page, page]), waitThreads: quietWait, maxTextChars: 4 });
  await observer.poll();
  const stateText = JSON.stringify(observer.getState());
  assert.equal(stateText.includes('0123456789'), false);
  const evidence = await observer.evidence({ turnId: 'turn-evidence', itemId: 'agent-evidence', maxChars: 3 });
  assert.deepEqual(evidence.source, { threadId: 'thread-evidence', turnId: 'turn-evidence', itemId: 'agent-evidence' });
  assert.deepEqual(evidence.excerpt, { text: '012', truncated: true });
  assert.equal(JSON.stringify(evidence).includes('user-evidence'), false);
  assert.equal(JSON.stringify(evidence).includes('command-evidence'), false);
  assert.equal(JSON.stringify(evidence).includes('reasoning-evidence'), false);

  const reasoningEvidence = await observer.evidence({ turnId: 'turn-evidence', itemId: 'reasoning-evidence' });
  assert.equal(reasoningEvidence.ok, false);
  assert.equal(reasoningEvidence.error.code, 'reasoning-content-denied');

  const userEvidence = await observer.evidence({ turnId: 'turn-evidence', itemId: 'user-evidence' });
  assert.equal(userEvidence.ok, false);
  assert.equal(userEvidence.error.code, 'user-message-content-denied');

  const commandEvidence = await observer.evidence({ turnId: 'turn-evidence', itemId: 'command-evidence', maxChars: 8 });
  assert.equal(commandEvidence.ok, true);
  assert.deepEqual(commandEvidence.excerpt, { text: 'syntheti', truncated: true });
});

test('explicit mcpToolCall evidence can expose only the selected bounded output', async () => {
  const page = nativePage('thread-tool-evidence', [turn('turn-tool', [
    { type: 'mcpToolCall', id: 'tool-1', name: 'synthetic-tool', args: { path: '/synthetic/secret' }, result: { content: [{ type: 'text', text: 'synthetic tool result' }] } },
    reasoning('reasoning-tool'),
  ])]);
  const observer = createObserver({ threadId: 'thread-tool-evidence', readThread: sequenceReader([page, page]), waitThreads: quietWait });
  const pollResult = await observer.poll();
  assert.equal(JSON.stringify(pollResult).includes('synthetic tool result'), false);
  assert.equal(JSON.stringify(pollResult).includes('/synthetic/secret'), false);
  const result = await observer.evidence({ turnId: 'turn-tool', itemId: 'tool-1', maxChars: 7 });
  assert.deepEqual(result.excerpt, { text: 'synthet', truncated: true });
  assert.equal(JSON.stringify(result).includes('/synthetic/secret'), false);
});

test('native object statuses are preserved safely and idle returns a checkpoint', async () => {
  const idlePage = nativePage('thread-idle', [turn('turn-idle', [], 'completed')]);
  idlePage.structuredContent.thread.status = { type: 'idle' };
  const observer = createObserver({ threadId: 'thread-idle', readThread: sequenceReader([idlePage]), waitThreads: quietWait });
  const result = await observer.watch({ maxWaits: 0 });
  assert.equal(result.kind, 'checkpoint');
  assert.deepEqual(result.checkpoint.status, { type: 'idle' });
});
