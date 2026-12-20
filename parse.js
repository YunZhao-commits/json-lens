/* 自己读 JSON，出错时给出行号和列号。重复的键保留最后一个，并给出警告。 */
(function (root) {
  function parseJson(text) {
    const src = String(text == null ? "" : text);
    let i = 0;
    const warnings = [];

    function pos(at) {
      let line = 1, column = 1;
      const end = at == null ? i : at;
      for (let k = 0; k < end && k < src.length; k++) {
        if (src[k] === "\n") { line += 1; column = 1; }
        else column += 1;
      }
      return { line, column, index: end };
    }

    function fail(message, at) {
      const p = pos(at);
      const err = new Error(message + "（第 " + p.line + " 行，第 " + p.column + " 列）");
      err.line = p.line;
      err.column = p.column;
      err.index = p.index;
      throw err;
    }

    function peek() { return src[i]; }
    function skip() {
      while (i < src.length && (src[i] === " " || src[i] === "\t" || src[i] === "\n" || src[i] === "\r")) i += 1;
    }

    function parseString() {
      if (peek() !== '"') fail("这里应该是字符串");
      i += 1;
      let out = "";
      while (i < src.length) {
        const ch = src[i];
        if (ch === '"') { i += 1; return out; }
        if (ch === "\\") {
          const esc = src[i + 1];
          const map = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
          if (esc === "u") {
            const hex = src.slice(i + 2, i + 6);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("\\u 后面要跟 4 位十六进制", i);
            out += String.fromCharCode(parseInt(hex, 16));
            i += 6;
            continue;
          }
          if (!(esc in map)) fail("不认识的转义", i);
          out += map[esc];
          i += 2;
          continue;
        }
        if (ch.charCodeAt(0) < 0x20) fail("字符串里不能直接写控制字符", i);
        out += ch;
        i += 1;
      }
      fail("字符串没有结束", i);
    }

    function parseNumber() {
      const start = i;
      if (peek() === "-") i += 1;
      if (peek() === "0") i += 1;
      else if (peek() >= "1" && peek() <= "9") { while (peek() >= "0" && peek() <= "9") i += 1; }
      else fail("数字写法不对", start);
      if (peek() === ".") {
        i += 1;
        if (!(peek() >= "0" && peek() <= "9")) fail("小数点后面要有数字", i);
        while (peek() >= "0" && peek() <= "9") i += 1;
      }
      if (peek() === "e" || peek() === "E") {
        i += 1;
        if (peek() === "+" || peek() === "-") i += 1;
        if (!(peek() >= "0" && peek() <= "9")) fail("指数后面要有数字", i);
        while (peek() >= "0" && peek() <= "9") i += 1;
      }
      const raw = src.slice(start, i);
      const n = Number(raw);
      if (!Number.isFinite(n)) fail("数字超出范围", start);
      return n;
    }

    function parseValue() {
      skip();
      const ch = peek();
      if (ch === '"') return parseString();
      if (ch === "{") return parseObject();
      if (ch === "[") return parseArray();
      if (ch === "-" || (ch >= "0" && ch <= "9")) return parseNumber();
      if (src.startsWith("true", i)) { i += 4; return true; }
      if (src.startsWith("false", i)) { i += 5; return false; }
      if (src.startsWith("null", i)) { i += 4; return null; }
      if (i >= src.length) fail("内容提前结束");
      fail("这里不是合法的 JSON 值");
    }

    function parseArray() {
      i += 1;
      const arr = [];
      skip();
      if (peek() === "]") { i += 1; return arr; }
      while (i < src.length) {
        arr.push(parseValue());
        skip();
        if (peek() === "]") { i += 1; return arr; }
        if (peek() !== ",") fail("数组元素之间要有逗号");
        i += 1;
        skip();
        if (peek() === "]") fail("数组末尾多了逗号");
      }
      fail("数组没有结束");
    }

    function parseObject() {
      i += 1;
      const obj = {};
      const seen = new Set();
      skip();
      if (peek() === "}") { i += 1; return obj; }
      while (i < src.length) {
        skip();
        if (peek() !== '"') fail("对象的键必须是字符串");
        const keyAt = i;
        const key = parseString();
        if (seen.has(key)) warnings.push("键 " + key + " 出现了不止一次，保留最后一次（第 " + pos(keyAt).line + " 行）");
        seen.add(key);
        skip();
        if (peek() !== ":") fail("键后面要有冒号");
        i += 1;
        obj[key] = parseValue();
        skip();
        if (peek() === "}") { i += 1; return obj; }
        if (peek() !== ",") fail("对象成员之间要有逗号");
        i += 1;
        skip();
        if (peek() === "}") fail("对象末尾多了逗号");
      }
      fail("对象没有结束");
    }

    try {
      if (!src.trim()) return { ok: false, error: { message: "先贴一段 JSON。", line: 1, column: 1 } };
      const value = parseValue();
      skip();
      if (i < src.length) fail("后面还有多余内容");
      return { ok: true, value, warnings };
    } catch (err) {
      return { ok: false, error: { message: err.message, line: err.line || 1, column: err.column || 1 } };
    }
  }

  function formatJson(value, indent) {
    return JSON.stringify(value, null, indent == null ? 2 : indent);
  }

  const api = { parseJson, formatJson };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.JsonParse = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
