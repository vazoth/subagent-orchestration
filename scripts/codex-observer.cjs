(function () {
  'use strict';

  // This file is deliberately self contained.  It is loaded with require() in
  // Node and is also evaluated as an expression by functions.exec, where Node
  // globals such as module and require are not available.

  var STATE_VERSION = 1;
  var NATIVE_SCHEMA_VERSION = 1;
  var DEFAULT_TURN_LIMIT = 3;
  var DEFAULT_MAX_PAGES = 3;
  var DEFAULT_MAX_CHANGES = 40;
  var DEFAULT_MAX_TEXT_CHARS = 240;
  var DEFAULT_WAIT_TIMEOUT_MS = 30000;
  var MAX_PAGES = 50;
  var MAX_CHANGES = 1000;
  var MAX_TEXT_CHARS = 4000;
  var MAX_GAPS = 100;
  var MAX_EVIDENCE_PAGES = 20;

  var TERMINAL_STATUSES = {
    idle: true,
    systemerror: true,
    completed: true,
    failed: true
  };

  var ATTENTION_STATUSES = {
    interrupted: true,
    notloaded: true,
    systemerror: true
  };

  var KNOWN_ITEM_TYPES = {
    agentMessage: true,
    userMessage: true,
    commandExecution: true,
    reasoning: true,
    mcpToolCall: true,
    contextCompaction: true,
    subAgentActivity: true,
    collabAgentToolCall: true,
    hookPrompt: true,
    functionCallOutput: true,
    plan: true,
    dynamicToolCall: true,
    webSearch: true,
    imageView: true,
    sleep: true,
    imageGeneration: true,
    enteredReviewMode: true,
    exitedReviewMode: true,
    fileChange: true
  };

  var SAFE_THREAD_FLAGS = {
    waitingOnApproval: true,
    waitingOnUserInput: true
  };

  var OBSERVED_EVENT_TYPES = {
    contextCompaction: true,
    subAgentActivity: true,
    collabAgentToolCall: true
  };

  var SAFE_EVENT_STATUSES = {
    accepted: true,
    blocked: true,
    cancelled: true,
    canceled: true,
    complete: true,
    completed: true,
    error: true,
    errored: true,
    failed: true,
    idle: true,
    inprogress: true,
    interrupted: true,
    pending: true,
    rejected: true,
    running: true,
    started: true,
    waiting: true
  };

  var SAFE_SUBAGENT_KINDS = {
    started: true,
    completed: true,
    interacted: true
  };

  function own(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isNonEmptyString(value) {
    return typeof value === 'string' && value.length > 0;
  }

  function numberOrNull(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  function clampInteger(value, fallback, minimum, maximum) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
    var integer = Math.floor(value);
    if (integer < minimum) return minimum;
    if (integer > maximum) return maximum;
    return integer;
  }

  function statusType(status) {
    if (typeof status === 'string') return status;
    if (isObject(status) && typeof status.type === 'string') return status.type;
    return '';
  }

  function lowerStatus(status) {
    return statusType(status).toLowerCase().replace(/[- ]/g, '_');
  }

  function isTerminalStatus(status) {
    return !!TERMINAL_STATUSES[lowerStatus(status)];
  }

  function isAttentionStatus(status) {
    if (isObject(status) && Array.isArray(status.activeFlags)) {
      for (var index = 0; index < status.activeFlags.length; index += 1) {
        if (SAFE_THREAD_FLAGS[status.activeFlags[index]]) return true;
      }
    }
    return !!ATTENTION_STATUSES[lowerStatus(status)];
  }

  function isTerminalOrAttention(status) {
    return isTerminalStatus(status) || isAttentionStatus(status);
  }

  function boundedText(value, limit) {
    if (typeof value !== 'string') return null;
    var max = clampInteger(limit, DEFAULT_MAX_TEXT_CHARS, 1, MAX_TEXT_CHARS);
    return {
      text: value.slice(0, max),
      truncated: value.length > max
    };
  }

  // A small local fingerprint is sufficient here.  It intentionally avoids a
  // Node crypto dependency so that the same helper can run in functions.exec.
  function fingerprint(value) {
    var text = stableStringify(value);
    var hash = 2166136261;
    for (var index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return 'fnv1a:' + (hash >>> 0).toString(16).padStart(8, '0');
  }

  function stableStringify(value) {
    if (value === null) return 'null';
    if (typeof value === 'string') return JSON.stringify(value);
    if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (typeof value === 'undefined') return 'undefined';
    if (Array.isArray(value)) {
      var parts = [];
      for (var i = 0; i < value.length; i += 1) parts.push(stableStringify(value[i]));
      return '[' + parts.join(',') + ']';
    }
    if (isObject(value)) {
      var keys = Object.keys(value).sort();
      var entries = [];
      for (var j = 0; j < keys.length; j += 1) {
        entries.push(JSON.stringify(keys[j]) + ':' + stableStringify(value[keys[j]]));
      }
      return '{' + entries.join(',') + '}';
    }
    return JSON.stringify(String(value));
  }

  function clone(value) {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(clone);
    var result = {};
    Object.keys(value).forEach(function (key) {
      result[key] = clone(value[key]);
    });
    return result;
  }

  function safeStatus(value) {
    if (typeof value === 'string') return value;
    if (!isObject(value) || typeof value.type !== 'string') return null;
    var result = { type: value.type };
    if (Array.isArray(value.activeFlags)) {
      var flags = value.activeFlags.filter(function (flag) { return SAFE_THREAD_FLAGS[flag]; });
      if (flags.length > 0) result.activeFlags = flags;
    }
    return result;
  }

  function safeTimestamp(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    return typeof value === 'string' ? value : null;
  }

  function safeTurnMetadata(turn) {
    return {
      status: safeStatus(turn.status),
      startedAt: safeTimestamp(turn.startedAt),
      completedAt: safeTimestamp(turn.completedAt),
      durationMs: numberOrNull(turn.durationMs),
      errorPresent: own(turn, 'error') && turn.error !== null && typeof turn.error !== 'undefined'
    };
  }

  function safeThreadMetadata(thread, expectedThreadId) {
    return {
      id: expectedThreadId,
      status: safeStatus(thread.status),
      updatedAt: safeTimestamp(thread.updatedAt)
    };
  }

  function safeEventStatus(value) {
    if (isObject(value)) value = value.type;
    if (typeof value !== 'string') return null;
    var status = value.toLowerCase().replace(/[- ]/g, '');
    return SAFE_EVENT_STATUSES[status] ? status : null;
  }

  function safeEventIdentifier(value, maximumLength) {
    if (typeof value !== 'string' || value.length === 0 || value.length > maximumLength) return null;
    return /^[A-Za-z][A-Za-z0-9_.:-]*$/.test(value) ? value : null;
  }

  function safeEventThreadId(value) {
    if (typeof value !== 'string' || value.length === 0 || value.length > 128) return null;
    return /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(value) ? value : null;
  }

  function safeModel(value) {
    if (typeof value !== 'string' || value.length > 80) return null;
    return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value) ? value : null;
  }

  function safeEffort(value) {
    if (typeof value !== 'string') return null;
    var effort = value.toLowerCase();
    return effort === 'none' || effort === 'minimal' || effort === 'low' || effort === 'medium' ||
      effort === 'high' || effort === 'xhigh' || effort === 'max' || effort === 'ultra' ? effort : null;
  }

  function safeEventMetadata(item, type) {
    var metadata = { type: type };
    if (type === 'contextCompaction') {
      metadata.occurred = true;
      return metadata;
    }

    var status = safeEventStatus(item.status);
    if (status) metadata.status = status;

    var model = safeModel(item.model);
    if (model) metadata.model = model;
    var effort = safeEffort(item.reasoningEffort) || safeEffort(item.effort);
    if (effort) metadata.effort = effort;

    if (type === 'subAgentActivity') {
      var kind = typeof item.kind === 'string' ? item.kind.toLowerCase() : '';
      if (SAFE_SUBAGENT_KINDS[kind]) metadata.kind = kind;
      var agentThreadId = safeEventThreadId(item.agentThreadId);
      if (agentThreadId) metadata.agentThreadId = agentThreadId;
    } else if (type === 'collabAgentToolCall') {
      var tool = safeEventIdentifier(item.tool, 120);
      if (tool) metadata.tool = tool;
      var senderThreadId = safeEventThreadId(item.senderThreadId);
      if (senderThreadId) metadata.senderThreadId = senderThreadId;
      if (Array.isArray(item.receiverThreadIds)) {
        var receiverThreadIds = [];
        for (var index = 0; index < item.receiverThreadIds.length && receiverThreadIds.length < 8; index += 1) {
          var receiverThreadId = safeEventThreadId(item.receiverThreadIds[index]);
          if (receiverThreadId && receiverThreadIds.indexOf(receiverThreadId) === -1) receiverThreadIds.push(receiverThreadId);
        }
        if (receiverThreadIds.length > 0) metadata.receiverThreadIds = receiverThreadIds;
      }
    }
    return metadata;
  }

  function safeItemMetadata(item, type) {
    if (OBSERVED_EVENT_TYPES[type]) return safeEventMetadata(item, type);
    var metadata = { type: type };
    if (typeof item.phase === 'string') metadata.phase = item.phase;
    if (typeof item.status === 'string') metadata.status = item.status;
    if (typeof item.exitCode === 'number' && Number.isFinite(item.exitCode)) metadata.exitCode = item.exitCode;
    if (typeof item.durationMs === 'number' && Number.isFinite(item.durationMs)) metadata.durationMs = item.durationMs;
    return metadata;
  }

  function sourceRef(threadId, turnId, itemId) {
    var ref = { threadId: threadId, turnId: turnId };
    if (typeof itemId !== 'undefined' && itemId !== null) ref.itemId = itemId;
    return ref;
  }

  function classifyError(error, fallback) {
    var code = error && typeof error.code === 'string' ? error.code.toLowerCase() : '';
    if (!code && error && isObject(error.error) && typeof error.error.code === 'string') code = error.error.code.toLowerCase();
    if (!code && error && isObject(error.structuredContent) && typeof error.structuredContent.code === 'string') code = error.structuredContent.code.toLowerCase();
    if (code === 'invalid_cursor' || code === 'cursor_invalid' || code === 'cursorinvalid') {
      return 'cursor-invalidated';
    }
    if (code === 'schema_error' || code === 'invalid_schema') return 'schema-error';
    if (code === 'timeout' || code === 'timed_out') return 'timeout';
    return fallback || 'native-access-error';
  }

  function gapRecord(code, operation, details) {
    var gap = {
      code: code,
      operation: operation,
      recoverable: code !== 'schema-error' && code !== 'thread-mismatch'
    };
    if (details && typeof details === 'object') {
      Object.keys(details).forEach(function (key) {
        var value = details[key];
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || value === null) {
          gap[key] = value;
        }
      });
    }
    return gap;
  }

  function normalizeState(input, expectedThreadId) {
    var state = {
      version: STATE_VERSION,
      schemaVersion: NATIVE_SCHEMA_VERSION,
      threadId: expectedThreadId,
      thread: { id: expectedThreadId, status: null, updatedAt: null },
      turns: {},
      pendingChanges: [],
      startTurnId: null,
      baselineFound: false,
      backlogCursor: null,
      waitCursor: null,
      gaps: []
    };

    if (!isObject(input)) return state;

    if (input.version !== STATE_VERSION || input.schemaVersion !== NATIVE_SCHEMA_VERSION) {
      state.gaps.push(gapRecord('state-schema-mismatch', 'restore', {}));
      return state;
    }
    if (input.threadId !== expectedThreadId) {
      state.gaps.push(gapRecord('state-thread-mismatch', 'restore', {}));
      return state;
    }

    if (isObject(input.thread)) {
      state.thread = {
        id: expectedThreadId,
        status: safeStatus(input.thread.status),
        updatedAt: safeTimestamp(input.thread.updatedAt)
      };
    }
    if (typeof input.backlogCursor === 'string') state.backlogCursor = input.backlogCursor;
    if (typeof input.waitCursor === 'string') state.waitCursor = input.waitCursor;
    if (typeof input.startTurnId === 'string') state.startTurnId = input.startTurnId;
    if (input.baselineFound === true) state.baselineFound = true;

    if (Array.isArray(input.gaps)) {
      input.gaps.slice(-MAX_GAPS).forEach(function (gap) {
        if (!isObject(gap) || typeof gap.code !== 'string' || typeof gap.operation !== 'string') return;
        state.gaps.push(gapRecord(gap.code, gap.operation, {
          cursor: typeof gap.cursor === 'string' ? gap.cursor : null,
          recoverable: typeof gap.recoverable === 'boolean' ? gap.recoverable : undefined
        }));
      });
    }

    if (Array.isArray(input.pendingChanges)) {
      input.pendingChanges.forEach(function (change) {
        if (!isObject(change) || !isObject(change.source) || typeof change.source.turnId !== 'string') return;
        if (change.source.threadId !== expectedThreadId) return;
        var descriptor = {
          kind: typeof change.kind === 'string' ? change.kind : 'item',
          change: typeof change.change === 'string' ? change.change : 'added',
          source: {
            threadId: expectedThreadId,
            turnId: change.source.turnId
          },
          metadata: {}
        };
        if (typeof change.source.itemId === 'string') descriptor.source.itemId = change.source.itemId;
        if (descriptor.kind === 'turn') {
          descriptor.metadata = {
            status: safeStatus(change.metadata && change.metadata.status),
            startedAt: safeTimestamp(change.metadata && change.metadata.startedAt),
            completedAt: safeTimestamp(change.metadata && change.metadata.completedAt),
            durationMs: numberOrNull(change.metadata && change.metadata.durationMs),
            errorPresent: !!(change.metadata && change.metadata.errorPresent)
          };
        } else if (isObject(change.metadata) && typeof change.metadata.type === 'string') {
          descriptor.metadata = safeItemMetadata(change.metadata, change.metadata.type);
        }
        descriptor.recovered = true;
        if (descriptor.metadata.type === 'agentMessage') descriptor.excerptUnavailable = true;
        if (typeof change.schemaIssue === 'string') descriptor.schemaIssue = change.schemaIssue;
        state.pendingChanges.push(descriptor);
      });
    }

    if (!isObject(input.turns)) return state;
    Object.keys(input.turns).forEach(function (turnId) {
      var turn = input.turns[turnId];
      if (!isObject(turn) || !isObject(turn.items)) return;
      var cleanTurn = {
        id: typeof turn.id === 'string' ? turn.id : turnId,
        status: safeStatus(turn.status),
        startedAt: safeTimestamp(turn.startedAt),
        completedAt: safeTimestamp(turn.completedAt),
        durationMs: numberOrNull(turn.durationMs),
        errorPresent: !!turn.errorPresent,
        fingerprint: typeof turn.fingerprint === 'string' ? turn.fingerprint : null,
        items: {}
      };
      Object.keys(turn.items).forEach(function (itemId) {
        var item = turn.items[itemId];
        if (!isObject(item) || typeof item.hash !== 'string' || typeof item.type !== 'string') return;
        cleanTurn.items[itemId] = {
          id: typeof item.id === 'string' ? item.id : itemId,
          type: item.type,
          hash: item.hash,
          phase: typeof item.phase === 'string' ? item.phase : null,
          status: typeof item.status === 'string' ? item.status : null,
          exitCode: typeof item.exitCode === 'number' && Number.isFinite(item.exitCode) ? item.exitCode : null,
          durationMs: typeof item.durationMs === 'number' && Number.isFinite(item.durationMs) ? item.durationMs : null
        };
      });
      state.turns[turnId] = cleanTurn;
    });
    return state;
  }

  function parseJsonText(text) {
    if (typeof text !== 'string') return null;
    try {
      return JSON.parse(text);
    } catch (error) {
      return null;
    }
  }

  function unwrapNativeResponse(raw) {
    if (raw === null || typeof raw === 'undefined') return { value: null, kind: 'empty' };
    if (raw && raw.isError === true) return { value: null, kind: 'error', raw: raw };
    if (isObject(raw) && own(raw, 'structuredContent')) {
      if (raw.isError === true) return { value: null, kind: 'error', raw: raw };
      var structured = unwrapNativeResponse(raw.structuredContent);
      if (structured.kind !== 'empty') return structured;
    }
    if (isObject(raw) && Array.isArray(raw.content)) {
      for (var i = 0; i < raw.content.length; i += 1) {
        var block = raw.content[i];
        if (isObject(block) && block.type === 'text') {
          var parsed = parseJsonText(block.text);
          if (parsed !== null) return { value: parsed, kind: 'value' };
        }
      }
      return { value: null, kind: 'error', raw: raw };
    }
    if (typeof raw === 'string') {
      var parsedString = parseJsonText(raw);
      return parsedString === null ? { value: null, kind: 'error', raw: raw } : { value: parsedString, kind: 'value' };
    }
    if (isObject(raw)) return { value: raw, kind: 'value' };
    return { value: null, kind: 'error', raw: raw };
  }

  function nativePayload(raw) {
    var unwrapped = unwrapNativeResponse(raw);
    if (unwrapped.kind !== 'value') return unwrapped;
    var value = unwrapped.value;
    if (isObject(value) && own(value, 'data') && isObject(value.data) && own(value.data, 'schemaVersion')) {
      value = value.data;
    }
    return { value: value, kind: 'value' };
  }

  function validatePayload(payload, expectedThreadId) {
    if (!isObject(payload)) return { ok: false, code: 'schema-error' };
    if (payload.schemaVersion !== NATIVE_SCHEMA_VERSION) return { ok: false, code: 'schema-error' };
    if (!isObject(payload.thread) || payload.thread.id !== expectedThreadId) return { ok: false, code: 'thread-mismatch' };
    if (!isObject(payload.page)) return { ok: false, code: 'schema-error' };
    if (payload.page.order !== 'newest_first') return { ok: false, code: 'schema-error' };
    if (!Array.isArray(payload.turns)) return { ok: false, code: 'schema-error' };
    if (typeof payload.page.limit !== 'number' || !Number.isInteger(payload.page.limit) || payload.page.limit < 0 || payload.page.limit > DEFAULT_TURN_LIMIT) {
      return { ok: false, code: 'schema-error' };
    }
    if (typeof payload.page.hasMore !== 'boolean') return { ok: false, code: 'schema-error' };
    if (payload.page.nextCursor !== null && typeof payload.page.nextCursor !== 'string') return { ok: false, code: 'schema-error' };
    if (payload.page.hasMore && !isNonEmptyString(payload.page.nextCursor)) return { ok: false, code: 'pagination-missing-cursor' };
    if (!payload.page.hasMore && payload.page.nextCursor !== null) return { ok: false, code: 'pagination-unexpected-cursor' };
    return { ok: true };
  }

  function validateTurn(turn) {
    if (!isObject(turn) || !isNonEmptyString(turn.id) || !Array.isArray(turn.items)) return false;
    return true;
  }

  function validateItem(item) {
    return isObject(item) && isNonEmptyString(item.id) && isNonEmptyString(item.type);
  }

  function itemSchemaIssue(item) {
    if (!KNOWN_ITEM_TYPES[item.type]) return 'unknown-item-schema';
    if (item.type === 'agentMessage' && typeof item.text !== 'string') return 'agent-message-schema';
    if (item.type === 'userMessage' && !Array.isArray(item.content)) return 'user-message-schema';
    if (item.type === 'commandExecution' && typeof item.command !== 'string') return 'command-execution-schema';
    return null;
  }

  function createObserver(options) {
    options = isObject(options) ? options : {};
    if (!isNonEmptyString(options.threadId)) throw new TypeError('threadId is required');
    if (typeof options.readThread !== 'function') throw new TypeError('readThread is required');
    if (typeof options.waitThreads !== 'function') throw new TypeError('waitThreads is required');

    var threadId = options.threadId;
    var readThread = options.readThread;
    var waitThreads = options.waitThreads;
    var maxPages = clampInteger(options.maxPages, DEFAULT_MAX_PAGES, 1, MAX_PAGES);
    var maxChanges = clampInteger(options.maxChanges, DEFAULT_MAX_CHANGES, 1, MAX_CHANGES);
    var maxTextChars = clampInteger(options.maxTextChars, DEFAULT_MAX_TEXT_CHARS, 1, MAX_TEXT_CHARS);
    var suppliedState = options.state;
    var state = normalizeState(suppliedState, threadId);
    var unreportedGaps = [];
    var rejectedState = isObject(suppliedState) &&
      (suppliedState.version !== STATE_VERSION || suppliedState.schemaVersion !== NATIVE_SCHEMA_VERSION || suppliedState.threadId !== threadId);
    if (rejectedState && state.gaps.length > 0) unreportedGaps.push(clone(state.gaps[state.gaps.length - 1]));
    var requestedStartTurnId = isNonEmptyString(options.startTurnId) ? options.startTurnId : state.startTurnId;
    if (state.startTurnId && requestedStartTurnId && state.startTurnId !== requestedStartTurnId) {
      var scopeGap = gapRecord('state-scope-mismatch', 'restore', {});
      state.gaps.push(scopeGap);
      if (state.gaps.length > MAX_GAPS) state.gaps = state.gaps.slice(-MAX_GAPS);
      unreportedGaps.push(clone(scopeGap));
      state.baselineFound = false;
    }
    state.startTurnId = requestedStartTurnId || null;
    var pendingChanges = state.pendingChanges.map(function (descriptor) { return clone(descriptor); });
    var inFlightPoll = null;

    function addGap(gap) {
      state.gaps.push(gap);
      if (state.gaps.length > MAX_GAPS) state.gaps = state.gaps.slice(-MAX_GAPS);
      unreportedGaps.push(clone(gap));
    }

    function drainGaps() {
      return unreportedGaps.splice(0, unreportedGaps.length);
    }

    function checkpoint() {
      return {
        threadId: threadId,
        status: state.thread.status,
        updatedAt: state.thread.updatedAt
      };
    }

    function pendingDescriptor(change) {
      var descriptor = {
        kind: change.kind,
        change: change.change,
        source: sourceRef(threadId, change.source.turnId, change.source.itemId),
        metadata: safeItemMetadata(change.metadata || {}, change.metadata && change.metadata.type ? change.metadata.type : 'unknown')
      };
      if (change.kind === 'turn') descriptor.metadata = {
        status: safeStatus(change.metadata && change.metadata.status),
        startedAt: safeTimestamp(change.metadata && change.metadata.startedAt),
        completedAt: safeTimestamp(change.metadata && change.metadata.completedAt),
        durationMs: numberOrNull(change.metadata && change.metadata.durationMs),
        errorPresent: !!(change.metadata && change.metadata.errorPresent)
      };
      if (change.schemaIssue) descriptor.schemaIssue = change.schemaIssue;
      return descriptor;
    }

    function enqueue(change) {
      pendingChanges.push(change);
      state.pendingChanges.push(pendingDescriptor(change));
    }

    function drainChanges() {
      var output = pendingChanges.splice(0, maxChanges);
      state.pendingChanges.splice(0, output.length);
      return output;
    }

    function cleanItemState(item, hash) {
      var metadata = safeItemMetadata(item, item.type);
      return {
        id: item.id,
        type: item.type,
        hash: hash,
        phase: typeof metadata.phase === 'string' ? metadata.phase : null,
        status: typeof metadata.status === 'string' ? metadata.status : null,
        exitCode: typeof metadata.exitCode === 'number' ? metadata.exitCode : null,
        durationMs: typeof metadata.durationMs === 'number' ? metadata.durationMs : null
      };
    }

    function itemChange(kind, turn, item, schemaIssue) {
      var change = {
        kind: 'item',
        change: kind,
        source: sourceRef(threadId, turn.id, item.id),
        metadata: safeItemMetadata(item, item.type)
      };
      if (item.type === 'agentMessage' && typeof item.text === 'string') {
        var excerpt = boundedText(item.text, maxTextChars);
        if (excerpt) change.excerpt = excerpt;
      }
      if (schemaIssue) change.schemaIssue = schemaIssue;
      return change;
    }

    function turnChange(kind, turn, metadata) {
      return {
        kind: 'turn',
        change: kind,
        source: sourceRef(threadId, turn.id),
        metadata: {
          status: metadata.status,
          startedAt: metadata.startedAt,
          completedAt: metadata.completedAt,
          durationMs: metadata.durationMs,
          errorPresent: metadata.errorPresent
        }
      };
    }

    function processTurn(turn) {
      if (!validateTurn(turn)) {
        addGap(gapRecord('turn-schema-error', 'readThread', {}));
        return { valid: false, changed: false, stableTerminal: false };
      }
      var previous = state.turns[turn.id];
      var metadata = safeTurnMetadata(turn);
      var itemHashes = {};
      var cleanItems = {};
      var itemChanged = false;
      var seenIds = {};

      for (var index = 0; index < turn.items.length; index += 1) {
        var item = turn.items[index];
        if (!validateItem(item)) {
          addGap(gapRecord('item-schema-error', 'readThread', { turnId: turn.id }));
          continue;
        }
        if (seenIds[item.id]) {
          addGap(gapRecord('duplicate-item-id', 'readThread', { turnId: turn.id }));
          continue;
        }
        seenIds[item.id] = true;
        var issue = itemSchemaIssue(item);
        if (issue) addGap(gapRecord(issue, 'readThread', { turnId: turn.id }));
        var hash = fingerprint(item);
        itemHashes[item.id] = hash;
        var oldItem = previous && previous.items ? previous.items[item.id] : null;
        var kind = oldItem ? (oldItem.hash === hash ? null : 'changed') : 'added';
        var metadataOnlyType = item.type === 'reasoning' || OBSERVED_EVENT_TYPES[item.type];
        if (kind && metadataOnlyType) {
          itemChanged = true;
          if (OBSERVED_EVENT_TYPES[item.type]) enqueue(itemChange(kind, turn, item, issue));
        } else if (kind) {
          itemChanged = true;
          enqueue(itemChange(kind, turn, item, issue));
        }
        cleanItems[item.id] = cleanItemState(item, hash);
      }

      var cleanTurn = {
        id: turn.id,
        status: metadata.status,
        startedAt: metadata.startedAt,
        completedAt: metadata.completedAt,
        durationMs: metadata.durationMs,
        errorPresent: metadata.errorPresent,
        fingerprint: fingerprint({ metadata: metadata, itemHashes: itemHashes }),
        items: cleanItems
      };

      var turnChanged = !previous || previous.fingerprint !== cleanTurn.fingerprint;
      var isEmpty = turn.items.length === 0;
      if (isEmpty && (!previous || turnChanged)) enqueue(turnChange(previous ? 'changed' : 'added', turn, metadata));
      if (!itemChanged && previous && turnChanged && !isEmpty) enqueue(turnChange('changed', turn, metadata));
      state.turns[turn.id] = cleanTurn;

      var stableTerminal = !!previous && isTerminalStatus(turn.status) && !turnChanged;
      return { valid: true, changed: itemChanged || turnChanged, stableTerminal: stableTerminal };
    }

    async function readPage(cursor, outputChars) {
      var input = {
        threadId: threadId,
        turnLimit: DEFAULT_TURN_LIMIT,
        includeOutputs: true,
        maxOutputCharsPerItem: outputChars
      };
      if (typeof cursor === 'string' && cursor.length > 0) input.cursor = cursor;
      try {
        var raw = await readThread(input);
        var parsed = nativePayload(raw);
        if (parsed.kind !== 'value') {
          var errorCode = classifyError(parsed.raw, parsed.kind === 'empty' ? 'empty-response' : 'native-access-error');
          return { ok: false, code: errorCode };
        }
        var checked = validatePayload(parsed.value, threadId);
        if (!checked.ok) return { ok: false, code: checked.code };
        return { ok: true, payload: parsed.value };
      } catch (error) {
        return { ok: false, code: classifyError(error, 'native-access-error') };
      }
    }

    async function scanPages() {
      var cursor = typeof state.backlogCursor === 'string' ? state.backlogCursor : null;
      var pagesRead = 0;
      var boundary = false;
      var lastPage = null;
      var scanError = null;

      while (pagesRead < maxPages) {
        var pageResult = await readPage(cursor, 120);
        if (!pageResult.ok) {
          scanError = pageResult.code;
          addGap(gapRecord(pageResult.code, 'readThread', cursor ? { cursor: cursor } : {}));
          if (pageResult.code === 'cursor-invalidated') state.backlogCursor = null;
          break;
        }
        pagesRead += 1;
        var payload = pageResult.payload;
        state.thread = safeThreadMetadata(payload.thread, threadId);
        var threadStatusType = lowerStatus(state.thread.status);
        if (!threadStatusType || threadStatusType === 'notloaded') {
          addGap(gapRecord('thread-status-unavailable', 'readThread', {}));
        }
        lastPage = payload.page;
        var pageHadStableBoundary = false;
        for (var turnIndex = 0; turnIndex < payload.turns.length; turnIndex += 1) {
          var result = processTurn(payload.turns[turnIndex]);
          var reachedBaseline = state.startTurnId && payload.turns[turnIndex].id === state.startTurnId;
          if (result.stableTerminal || reachedBaseline) {
            pageHadStableBoundary = true;
          }
          if (reachedBaseline) {
            state.baselineFound = true;
            break;
          }
        }
        if (pageHadStableBoundary) {
          boundary = true;
          break;
        }
        if (!payload.page.hasMore) {
          state.backlogCursor = null;
          break;
        }
        cursor = payload.page.nextCursor;
        if (pagesRead >= maxPages) {
          state.backlogCursor = cursor;
          addGap(gapRecord('history-incomplete', 'readThread', { cursor: cursor }));
          break;
        }
      }

      if (scanError && scanError === 'cursor-invalidated') state.backlogCursor = null;
      if (boundary) state.backlogCursor = null;
      if (state.startTurnId && !state.baselineFound && lastPage && (!lastPage.hasMore || boundary) && !scanError) {
        addGap(gapRecord('baseline-not-found', 'readThread', {}));
      }
      if (lastPage && lastPage.hasMore && pagesRead >= maxPages && !boundary && !scanError) {
        state.backlogCursor = lastPage.nextCursor;
      }
      return {
        pagesRead: pagesRead,
        boundary: boundary,
        incomplete: !!(lastPage && lastPage.hasMore && !boundary),
        scanError: scanError
      };
    }

    function pendingPollResult() {
      var pendingOutput = drainChanges();
      return {
        changed: pendingOutput.length > 0,
        changes: pendingOutput,
        checkpoint: checkpoint(),
        gaps: drainGaps(),
        backlog: state.backlogCursor ? { cursor: state.backlogCursor, resumable: true } : null,
        pending: pendingChanges.length
      };
    }

    async function poll() {
      if (!inFlightPoll && pendingChanges.length > 0) {
        return pendingPollResult();
      }
      if (inFlightPoll) return inFlightPoll;
      inFlightPoll = (async function () {
        try {
          await scanPages();
          var output = drainChanges();
          return {
            changed: output.length > 0,
            changes: output,
            checkpoint: checkpoint(),
            gaps: drainGaps(),
            backlog: state.backlogCursor ? { cursor: state.backlogCursor, resumable: true } : null,
            pending: pendingChanges.length
          };
        } finally {
          inFlightPoll = null;
        }
      })();
      return inFlightPoll;
    }

    function waitCursorFrom(value) {
      if (!isObject(value)) return null;
      var candidates = [value.cursor, value.afterCursor];
      if (Array.isArray(value.polls) && value.polls.length > 0 && isObject(value.polls[0])) {
        candidates.push(value.polls[0].cursor, value.polls[0].afterCursor);
      }
      if (Array.isArray(value.targets) && value.targets.length > 0 && isObject(value.targets[0])) {
        candidates.push(value.targets[0].cursor, value.targets[0].afterCursor);
      }
      if (Array.isArray(value.results) && value.results.length > 0 && isObject(value.results[0])) {
        candidates.push(value.results[0].cursor, value.results[0].afterCursor);
      }
      for (var i = 0; i < candidates.length; i += 1) if (typeof candidates[i] === 'string' && candidates[i].length > 0) return candidates[i];
      return null;
    }

    function validateWaitPayload(value, expectedThreadId) {
      if (!isObject(value) || !Array.isArray(value.polls) || typeof value.timedOut !== 'boolean') {
        return { ok: false, code: 'wait-schema-error' };
      }
      if (own(value, 'errors') && !Array.isArray(value.errors)) return { ok: false, code: 'wait-schema-error' };
      if (own(value, 'cursor') && typeof value.cursor !== 'string') return { ok: false, code: 'wait-schema-error' };
      if (Array.isArray(value.errors) && value.errors.length > 0) {
        var firstError = isObject(value.errors[0]) ? value.errors[0] : null;
        var errorCode = classifyError(firstError, 'native-access-error');
        return { ok: false, code: errorCode === 'cursor-invalidated' ? errorCode : 'native-access-error' };
      }
      for (var index = 0; index < value.polls.length; index += 1) {
        var poll = value.polls[index];
        if (!isObject(poll) || (own(poll, 'schemaVersion') && poll.schemaVersion !== NATIVE_SCHEMA_VERSION)) {
          return { ok: false, code: 'wait-schema-error' };
        }
        if (own(poll, 'cursor') && typeof poll.cursor !== 'string') return { ok: false, code: 'wait-schema-error' };
        if (own(poll, 'thread') && (!isObject(poll.thread) || poll.thread.id !== expectedThreadId)) return { ok: false, code: 'thread-mismatch' };
      }
      if (own(value, 'thread') && (!isObject(value.thread) || value.thread.id !== expectedThreadId)) return { ok: false, code: 'thread-mismatch' };
      if (value.polls.length === 0 && value.timedOut !== true) return { ok: false, code: 'wait-empty-response' };
      return { ok: true, timedOut: value.timedOut === true };
    }

    async function waitOnce(timeoutMs) {
      var target = { threadId: threadId };
      if (state.waitCursor) target.afterCursor = state.waitCursor;
      var request = { targets: [target], timeoutMs: Math.min(60000, Math.max(0, timeoutMs)) };
      try {
        var raw = await waitThreads(request);
        var parsed = nativePayload(raw);
        if (parsed.kind === 'value') {
          var checked = validateWaitPayload(parsed.value, threadId);
          if (!checked.ok) {
            var waitSchemaGap = gapRecord(checked.code, 'waitThreads', {});
            addGap(waitSchemaGap);
            return { ok: false, woke: false, code: checked.code, gap: waitSchemaGap };
          }
          var cursor = waitCursorFrom(parsed.value);
          if (cursor) state.waitCursor = cursor;
          return { ok: true, woke: !checked.timedOut, timedOut: checked.timedOut };
        }
        var code = parsed.kind === 'empty' ? 'wait-response-missing' : classifyError(parsed.raw, 'native-access-error');
        var emptyResponseGap = gapRecord(code, 'waitThreads', {});
        addGap(emptyResponseGap);
        return { ok: false, woke: false, code: code, gap: emptyResponseGap };
      } catch (error) {
        var errorCode = classifyError(error, 'native-access-error');
        var nativeWaitGap = gapRecord(errorCode, 'waitThreads', {});
        addGap(nativeWaitGap);
        return { ok: false, woke: false, code: errorCode, gap: nativeWaitGap };
      }
    }

    function isFatalGap(gap) {
      if (!gap || typeof gap.code !== 'string') return false;
      return gap.code === 'schema-error' || gap.code === 'wait-schema-error' || gap.code === 'native-access-error' ||
        gap.code === 'wait-response-missing' || gap.code === 'wait-empty-response' ||
        gap.code === 'cursor-invalidated' || gap.code === 'thread-mismatch' || gap.code === 'thread-status-unavailable';
    }

    async function watch(watchOptions) {
      watchOptions = isObject(watchOptions) ? watchOptions : {};
      var maxWaits = clampInteger(watchOptions.maxWaits, 3, 0, 50);
      var timeoutMs = clampInteger(watchOptions.timeoutMs, DEFAULT_WAIT_TIMEOUT_MS, 0, 60000);
      var waits = 0;
      var watchGaps = [];
      var initial = await poll();
      watchGaps = watchGaps.concat(initial.gaps);
      if (initial.changed || isTerminalOrAttention(initial.checkpoint.status)) {
        return {
          kind: 'checkpoint',
          changed: initial.changed,
          changes: initial.changes,
          checkpoint: initial.checkpoint,
          gaps: watchGaps,
          waits: waits,
          pending: initial.pending,
          backlog: initial.backlog
        };
      }
      if (watchGaps.some(isFatalGap)) {
        return {
          kind: 'checkpoint',
          changed: false,
          changes: [],
          checkpoint: initial.checkpoint,
          gaps: watchGaps,
          waits: waits,
          pending: initial.pending,
          backlog: initial.backlog
        };
      }

      while (waits < maxWaits) {
        waits += 1;
        var waited = await waitOnce(timeoutMs);
        var result = await poll();
        watchGaps = watchGaps.concat(result.gaps);
        if (result.changed || isTerminalOrAttention(result.checkpoint.status)) {
          return {
            kind: 'checkpoint',
            changed: result.changed,
            changes: result.changes,
            checkpoint: result.checkpoint,
            gaps: watchGaps,
            waits: waits,
            pending: result.pending,
            backlog: result.backlog
          };
        }
        if (waited.gap && isFatalGap(waited.gap)) {
          return {
            kind: 'checkpoint',
            changed: false,
            changes: [],
            checkpoint: result.checkpoint,
            gaps: watchGaps,
            waits: waits,
            pending: result.pending,
            backlog: result.backlog
          };
        }
        if (result.gaps.some(isFatalGap)) {
          return {
            kind: 'checkpoint',
            changed: false,
            changes: [],
            checkpoint: result.checkpoint,
            gaps: watchGaps,
            waits: waits,
            pending: result.pending,
            backlog: result.backlog
          };
        }
      }

      return {
        kind: watchGaps.length > 0 ? 'checkpoint' : 'quiet-timeout',
        changed: false,
        changes: [],
        checkpoint: checkpoint(),
        gaps: watchGaps,
        waits: waits,
        pending: pendingChanges.length,
        backlog: state.backlogCursor ? { cursor: state.backlogCursor, resumable: true } : null
      };
    }

    function evidenceText(item) {
      if (item.type === 'agentMessage' && typeof item.text === 'string') return item.text;
      if (item.type === 'commandExecution' && typeof item.output === 'string') return item.output;
      if (item.type === 'commandExecution' && typeof item.aggregatedOutput === 'string') return item.aggregatedOutput;
      if (item.type === 'mcpToolCall') {
        if (typeof item.output === 'string') return item.output;
        if (typeof item.result === 'string') return item.result;
        var content = Array.isArray(item.content) ? item.content : (isObject(item.result) && Array.isArray(item.result.content) ? item.result.content : null);
        if (content) {
          var textParts = content.filter(function (part) { return isObject(part) && part.type === 'text' && typeof part.text === 'string'; }).map(function (part) { return part.text; });
          if (textParts.length > 0) return textParts.join('\n');
        }
      }
      return null;
    }

    async function evidence(evidenceOptions) {
      evidenceOptions = isObject(evidenceOptions) ? evidenceOptions : {};
      var turnId = evidenceOptions.turnId;
      var itemId = evidenceOptions.itemId;
      var ref = sourceRef(threadId, turnId, itemId);
      if (!isNonEmptyString(turnId) || !isNonEmptyString(itemId)) {
        return { ok: false, error: { code: 'invalid-reference' }, source: ref };
      }
      var maxChars = clampInteger(evidenceOptions.maxChars, maxTextChars, 1, MAX_TEXT_CHARS);
      var knownTurn = state.turns[turnId];
      var knownItem = knownTurn && knownTurn.items ? knownTurn.items[itemId] : null;
      if (knownItem && knownItem.type === 'reasoning') {
        return { ok: false, error: { code: 'reasoning-content-denied' }, source: ref };
      }

      var cursor = null;
      var pagesRead = 0;
      while (pagesRead < MAX_EVIDENCE_PAGES) {
        var pageResult = await readPage(cursor, Math.max(120, maxChars));
        if (!pageResult.ok) {
          addGap(gapRecord(pageResult.code, 'evidence', cursor ? { cursor: cursor } : {}));
          return { ok: false, error: { code: pageResult.code }, source: ref };
        }
        pagesRead += 1;
        var payload = pageResult.payload;
        for (var turnIndex = 0; turnIndex < payload.turns.length; turnIndex += 1) {
          var turn = payload.turns[turnIndex];
          if (!validateTurn(turn) || turn.id !== turnId) continue;
          for (var itemIndex = 0; itemIndex < turn.items.length; itemIndex += 1) {
            var item = turn.items[itemIndex];
            if (!validateItem(item) || item.id !== itemId) continue;
            var issue = itemSchemaIssue(item);
            if (issue) {
              addGap(gapRecord(issue, 'evidence', { turnId: turnId }));
              return { ok: false, error: { code: issue }, source: ref };
            }
            if (item.type === 'reasoning') return { ok: false, error: { code: 'reasoning-content-denied' }, source: ref };
            if (item.type === 'userMessage') return { ok: false, error: { code: 'user-message-content-denied' }, source: ref };
            var result = {
              ok: true,
              source: ref,
              metadata: safeItemMetadata(item, item.type)
            };
            var requestedText = evidenceText(item);
            if (requestedText !== null) result.excerpt = boundedText(requestedText, maxChars);
            return result;
          }
        }
        if (!payload.page.hasMore) break;
        cursor = payload.page.nextCursor;
      }
      if (pagesRead >= MAX_EVIDENCE_PAGES) {
        addGap(gapRecord('evidence-incomplete', 'evidence', { cursor: cursor }));
        return { ok: false, error: { code: 'evidence-incomplete' }, source: ref };
      }
      return { ok: false, error: { code: 'not-found' }, source: ref };
    }

    function getState() {
      return clone(state);
    }

    return {
      poll: poll,
      watch: watch,
      evidence: evidence,
      getState: getState
    };
  }

  var api = { createObserver: createObserver };
  if (typeof module === 'object' && module !== null && module.exports) module.exports = api;
  return api;
}())
