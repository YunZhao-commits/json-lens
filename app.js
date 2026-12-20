(function () {
  const src = document.getElementById("src");
  const msg = document.getElementById("msg");
  const view = document.getElementById("view");
  let last = null;
  let tableRows = null;

  const sample = {
    store: {
      book: [
        { title: "海边的房间", price: 32 },
        { title: "夜航", price: 28 },
      ],
    },
    "a.b": "键名里有点",
  };

  function setMsg(text, bad) {
    msg.textContent = text || "";
    msg.className = bad ? "msg bad" : "msg";
  }

  function read() {
    const r = JsonParse.parseJson(src.value);
    if (!r.ok) {
      last = null;
      setMsg(r.error.message, true);
      view.textContent = "";
      return null;
    }
    last = r.value;
    const warn = r.warnings.length ? " " + r.warnings.join(" ") : "";
    setMsg("可以读取。" + warn, false);
    return r;
  }

  function showTab(name) {
    for (const id of ["view", "query", "diff", "table"]) {
      document.getElementById(id).hidden = id !== name;
    }
    document.querySelectorAll(".tabs button").forEach((btn) => {
      btn.classList.toggle("on", btn.dataset.tab === name);
    });
  }

  document.getElementById("check").addEventListener("click", () => {
    const r = read();
    if (r) view.textContent = JsonParse.formatJson(r.value);
  });
  document.getElementById("pretty").addEventListener("click", () => {
    const r = read();
    if (!r) return;
    src.value = JsonParse.formatJson(r.value);
    view.textContent = src.value;
  });
  document.getElementById("mini").addEventListener("click", () => {
    const r = read();
    if (!r) return;
    src.value = JSON.stringify(r.value);
    view.textContent = src.value;
  });
  document.getElementById("sample").addEventListener("click", () => {
    src.value = JsonParse.formatJson(sample);
    document.getElementById("other").value = JsonParse.formatJson({
      store: { book: [{ title: "海边的房间", price: 36 }] },
      "a.b": "键名里有点",
      extra: true,
    });
    read();
    view.textContent = src.value;
  });
  document.getElementById("file").addEventListener("change", async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    src.value = await f.text();
    document.getElementById("check").click();
  });
  document.querySelectorAll(".tabs button").forEach((btn) => {
    btn.addEventListener("click", () => showTab(btn.dataset.tab));
  });
  document.getElementById("runq").addEventListener("click", () => {
    if (!read()) return;
    try {
      const hits = JsonQuery.query(last, document.getElementById("path").value);
      document.getElementById("qout").textContent = hits.length ? JsonParse.formatJson(hits) : "没有命中。";
    } catch (err) {
      document.getElementById("qout").textContent = err.message;
    }
  });
  document.getElementById("rund").addEventListener("click", () => {
    if (!read()) return;
    const other = JsonParse.parseJson(document.getElementById("other").value);
    if (!other.ok) {
      document.getElementById("dout").textContent = "另一份：" + other.error.message;
      return;
    }
    const changes = JsonDiff.diffJson(last, other.value);
    document.getElementById("dout").textContent = changes.length
      ? changes.map((c) => c.kind + " " + c.path + (c.before ? "  " + c.before : "") + (c.after ? " -> " + c.after : "")).join("\n")
      : "两份内容相同。";
  });
  document.querySelector('[data-tab="table"]').addEventListener("click", () => {
    if (!read()) return;
    try {
      tableRows = JsonDiff.toTable(last);
      const table = document.getElementById("tbl");
      table.innerHTML = tableRows.map((row, i) => {
        const tag = i === 0 ? "th" : "td";
        return "<tr>" + row.map((cell) => "<" + tag + ">" + cell.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch])) + "</" + tag + ">").join("") + "</tr>";
      }).join("");
      setMsg("已转成表格。", false);
    } catch (err) {
      tableRows = null;
      document.getElementById("tbl").innerHTML = "";
      setMsg(err.message, true);
    }
  });
  document.getElementById("csv").addEventListener("click", () => {
    if (!tableRows) return;
    const blob = new Blob([JsonDiff.tableToCsv(tableRows)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "json-table.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });
})();
