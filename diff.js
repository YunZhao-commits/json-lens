/* 按路径比较两份 JSON。数组按下标比，对象按键比。 */
(function (root) {
  function kind(value) {
    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    return typeof value;
  }

  function show(value) {
    const text = JSON.stringify(value);
    return text.length > 120 ? text.slice(0, 117) + "..." : text;
  }

  function walk(a, b, path, out) {
    if (kind(a) !== kind(b)) {
      out.push({ path, kind: "changed", before: show(a), after: show(b) });
      return;
    }
    if (kind(a) === "array") {
      const n = Math.max(a.length, b.length);
      for (let i = 0; i < n; i++) {
        const next = path + "[" + i + "]";
        if (i >= a.length) out.push({ path: next, kind: "added", after: show(b[i]) });
        else if (i >= b.length) out.push({ path: next, kind: "removed", before: show(a[i]) });
        else walk(a[i], b[i], next, out);
      }
      return;
    }
    if (kind(a) === "object") {
      const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
      for (const key of keys) {
        const next = /^[A-Za-z_\u4e00-\u9fff][\w\u4e00-\u9fff]*$/.test(key) ? path + "." + key : path + "[" + JSON.stringify(key) + "]";
        if (!(key in a)) out.push({ path: next, kind: "added", after: show(b[key]) });
        else if (!(key in b)) out.push({ path: next, kind: "removed", before: show(a[key]) });
        else walk(a[key], b[key], next, out);
      }
      return;
    }
    if (a !== b) out.push({ path, kind: "changed", before: show(a), after: show(b) });
  }

  function diffJson(a, b) {
    const out = [];
    walk(a, b, "$", out);
    return out;
  }

  function toTable(value) {
    if (!Array.isArray(value) || value.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
      throw new Error("只有「对象组成的数组」能转成表格");
    }
    const keys = [];
    for (const row of value) {
      for (const key of Object.keys(row)) if (!keys.includes(key)) keys.push(key);
    }
    const rows = [keys];
    for (const row of value) {
      rows.push(keys.map((key) => {
        const cell = row[key];
        if (cell == null) return "";
        return typeof cell === "object" ? JSON.stringify(cell) : String(cell);
      }));
    }
    return rows;
  }

  function csvEscape(value) {
    const s = String(value);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function tableToCsv(rows) {
    return rows.map((row) => row.map(csvEscape).join(",")).join("\r\n") + "\r\n";
  }

  const api = { diffJson, toTable, tableToCsv };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JsonDiff = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
