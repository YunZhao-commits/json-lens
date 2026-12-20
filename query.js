/* 路径：$.store.book[0].title、$['a.b']、$..name、$.items[*].id */
(function (root) {
  function parsePath(path) {
    const src = String(path || "").trim();
    if (!src || src === "$") return [];
    if (src[0] !== "$") throw new Error("路径要以 $ 开头");
    const steps = [];
    let i = 1;
    while (i < src.length) {
      if (src.startsWith("..", i)) {
        i += 2;
        const m = src.slice(i).match(/^[A-Za-z_\u4e00-\u9fff][\w\u4e00-\u9fff]*/);
        if (!m) throw new Error(".. 后面要写键名");
        steps.push({ type: "descend", key: m[0] });
        i += m[0].length;
        continue;
      }
      if (src[i] === ".") {
        i += 1;
        const m = src.slice(i).match(/^[A-Za-z_\u4e00-\u9fff][\w\u4e00-\u9fff]*/);
        if (!m) throw new Error("点后面要写键名");
        steps.push({ type: "key", key: m[0] });
        i += m[0].length;
        continue;
      }
      if (src[i] === "[") {
        const end = src.indexOf("]", i);
        if (end < 0) throw new Error("方括号没有闭合");
        const inner = src.slice(i + 1, end).trim();
        if (inner === "*") steps.push({ type: "wild" });
        else if (/^\d+$/.test(inner)) steps.push({ type: "index", index: Number(inner) });
        else if ((inner.startsWith("'") && inner.endsWith("'")) || (inner.startsWith('"') && inner.endsWith('"'))) {
          steps.push({ type: "key", key: inner.slice(1, -1) });
        } else throw new Error("方括号里只能是序号、* 或带引号的键");
        i = end + 1;
        continue;
      }
      throw new Error("路径在这里读不下去：" + src.slice(i));
    }
    return steps;
  }

  function collectKey(value, key, out) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      for (const item of value) collectKey(item, key, out);
      return;
    }
    if (Object.prototype.hasOwnProperty.call(value, key)) out.push(value[key]);
    for (const child of Object.values(value)) collectKey(child, key, out);
  }

  function query(value, path) {
    const steps = parsePath(path);
    let current = [value];
    for (const step of steps) {
      const next = [];
      for (const item of current) {
        if (step.type === "key") {
          if (item && typeof item === "object" && !Array.isArray(item) && Object.prototype.hasOwnProperty.call(item, step.key)) next.push(item[step.key]);
        } else if (step.type === "index") {
          if (Array.isArray(item) && step.index < item.length) next.push(item[step.index]);
        } else if (step.type === "wild") {
          if (Array.isArray(item)) next.push(...item);
          else if (item && typeof item === "object") next.push(...Object.values(item));
        } else if (step.type === "descend") {
          collectKey(item, step.key, next);
        }
      }
      current = next;
    }
    return current;
  }

  const api = { parsePath, query };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JsonQuery = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
