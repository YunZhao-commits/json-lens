const test = require("node:test");
const assert = require("node:assert/strict");
const { parseJson, formatJson } = require("./parse.js");
const { query } = require("./query.js");
const { diffJson, toTable, tableToCsv } = require("./diff.js");

test("reads objects, arrays, escapes and unicode", () => {
  const r = parseJson('{"a":[1, true, null, "\\u4e2d\\n"]}');
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, { a: [1, true, null, "中\n"] });
});

test("reports line and column for trailing comma", () => {
  const r = parseJson('{\n  "a": 1,\n}');
  assert.equal(r.ok, false);
  assert.equal(r.error.line, 3);
  assert.match(r.error.message, /多了逗号/);
});

test("rejects leading zero and leftover text", () => {
  assert.equal(parseJson("01").ok, false);
  assert.equal(parseJson('{"a":1} 2').ok, false);
});

test("warns on duplicate keys and keeps the last", () => {
  const r = parseJson('{"a":1,"a":2}');
  assert.equal(r.ok, true);
  assert.equal(r.value.a, 2);
  assert.equal(r.warnings.length, 1);
});

test("formats with two spaces", () => {
  assert.equal(formatJson({ a: 1 }), '{\n  "a": 1\n}');
});

test("query supports index, quoted key and descent", () => {
  const data = { store: { book: [{ title: "甲" }, { title: "乙" }] }, "a.b": 3, nested: { title: "丙" } };
  assert.deepEqual(query(data, "$.store.book[1].title"), ["乙"]);
  assert.deepEqual(query(data, "$['a.b']"), [3]);
  assert.deepEqual(query(data, "$..title"), ["甲", "乙", "丙"]);
  assert.deepEqual(query(data, "$.store.book[*].title"), ["甲", "乙"]);
});

test("diff reports added removed and changed paths", () => {
  const changes = diffJson({ a: 1, b: [1, 2], c: 3 }, { a: 2, b: [1], d: 4 });
  const paths = changes.map((c) => c.kind + " " + c.path);
  assert.deepEqual(paths, ["changed $.a", "removed $.b[1]", "removed $.c", "added $.d"]);
});

test("array of objects becomes csv", () => {
  const rows = toTable([{ name: "甲", n: 1 }, { name: "乙,丙", n: 2 }]);
  const csv = tableToCsv(rows);
  assert.match(csv, /"乙,丙"/);
});

test("table conversion rejects non objects", () => {
  assert.throws(() => toTable([1, 2]));
});
