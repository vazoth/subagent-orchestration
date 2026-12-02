const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
const assignmentTypes = readJson("assignment-types.json").assignment_types;
const example = readJson("models.example.json");

test("every assignment type belongs to an existing worker role", () => {
  for (const [name, type] of Object.entries(assignmentTypes)) {
    assert.equal(name.split(".")[0], type.role, name);
    assert.notEqual(type.role, "coordinator", name);
    assert.ok(fs.existsSync(path.join(root, "roles", `${type.role}.md`)), name);
    assert.ok(type.use_when, name);
  }
});

test("the example models file covers exactly the defined assignment types", () => {
  assert.deepEqual(Object.keys(example.model_lists).sort(), Object.keys(assignmentTypes).sort());
});

const effortOrder = ["none", "minimal", "low", "medium", "high", "xhigh", "max", "ultra"];

test("every example entry names a listed provider, a model and an effort within its range", () => {
  const lists = { default: example.default, ...example.model_lists };
  for (const [name, list] of Object.entries(lists)) {
    assert.ok(list.length > 0, name);
    for (const entry of list) {
      assert.ok(entry.provider in example.providers, `${name}: ${entry.provider}`);
      assert.equal(typeof entry.model, "string", name);
      const effort = effortOrder.indexOf(entry.reasoning_effort);
      assert.ok(effort >= 0, `${name}: ${entry.reasoning_effort}`);
      const lowest = entry.min_reasoning_effort ?? entry.reasoning_effort;
      const highest = entry.max_reasoning_effort ?? entry.reasoning_effort;
      assert.ok(effortOrder.indexOf(lowest) >= 0 && effortOrder.indexOf(lowest) <= effort, `${name}: ${lowest}`);
      assert.ok(effortOrder.indexOf(highest) >= effort, `${name}: ${highest}`);
    }
  }
});
