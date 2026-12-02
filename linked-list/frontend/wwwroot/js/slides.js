(function () {
  "use strict";
  var root = document.getElementById("slides_root");
  if (!root) return;
  var uid = 0;
  var state = { head: null, nodes: [], cur: null, data: [] };
  var status = "loaded";
  var timer = null;
  var dirty = false;

  function make() { return { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + (uid++), title: "", body: "", next: null }; }
  function get(id) { for (var i = 0; i < state.nodes.length; i++) if (state.nodes[i].id === id) return state.nodes[i]; return null; }
  function walk() { var out = [], n = state.head ? get(state.head) : null; while (n && out.indexOf(n) === -1) { out.push(n); n = n.next ? get(n.next) : null; } return out; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function label(s) { return String(s).replace(/([a-z])([A-Z])/g, "$1 $2"); }
  function day(s) { var d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }); }
  function late(t) { return t.status !== "Done" && new Date(t.dueAtUtc) < new Date(); }

  function deck() {
    var notes = walk().map(function (n) { return { id: n.id, cat: "note", node: n }; });
    return state.data.concat(notes);
  }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  function prevOf(node) {
    var n = state.head ? get(state.head) : null;
    if (!n || n.id === node.id) return null;
    while (n && n.next !== node.id) n = n.next ? get(n.next) : null;
    return n;
  }

  function insertAfter(node) {
    var fresh = make();
    if (node) { fresh.next = node.next; node.next = fresh.id; } else { state.head = fresh.id; }
    state.nodes.push(fresh);
    state.cur = fresh.id;
  }

  function removeNode(node) {
    var p = prevOf(node);
    if (p) p.next = node.next; else state.head = node.next;
    state.nodes = state.nodes.filter(function (n) { return n.id !== node.id; });
    state.cur = p ? p.id : (state.head || (state.data[0] && state.data[0].id));
  }

  function payload() {
    return JSON.stringify({ head: state.head, nodes: walk().map(function (n) { return { id: n.id, title: n.title, body: n.body, next: n.next }; }) });
  }

  function setStatus(next) {
    status = next;
    var el = root.querySelector(".sl_status");
    if (el) { el.textContent = next === "saving" ? "Saving…" : next === "error" ? "Not Saved" : "Saved"; el.setAttribute("data-state", next); }
  }

  function flush(keep) {
    clearTimeout(timer);
    if (!dirty) return;
    dirty = false;
    setStatus("saving");
    fetch("/api/slides", { method: "PUT", headers: { "Content-Type": "application/json" }, body: payload(), keepalive: !!keep, credentials: "same-origin" })
      .then(function (r) { if (!r.ok) throw new Error(); if (!dirty) setStatus("loaded"); })
      .catch(function () { dirty = true; setStatus("error"); });
  }

  function save() { dirty = true; setStatus("saving"); clearTimeout(timer); timer = setTimeout(flush, 500); }

  window.addEventListener("pagehide", function () { flush(true); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flush(true); });

  function taskRow(t) {
    return '<li class="sl_task"><span class="sl_dot" data-p="' + esc(t.priority) + '"></span><span class="sl_task_name">' + esc(t.title) + '</span><span class="sl_task_meta' + (late(t) ? " sl_late" : "") + '">' + esc(t.subjectCode || label(t.type)) + " · " + day(t.dueAtUtc) + '</span></li>';
  }

  function buildData(sum, tasks, subjects) {
    var out = [];
    if (sum) {
      var tiles = [["Total", sum.total], ["To Do", sum.todo], ["In Progress", sum.inProgress], ["Done", sum.done], ["Overdue", sum.overdue, "late"], ["Due Today", sum.dueToday], ["Due This Week", sum.dueThisWeek]];
      out.push({ id: "d_overview", cat: "overview", name: "Overview", html:
        '<div class="sl_tiles">' + tiles.map(function (t) { return '<div class="sl_tile' + (t[2] ? " sl_late" : "") + '"><b>' + t[1] + '</b><span>' + t[0] + '</span></div>'; }).join("") + '</div>' +
        '<div class="sl_meter" role="img" aria-label="' + sum.completionPercent + ' percent complete"><i style="width:' + sum.completionPercent + '%"></i></div><p class="sl_meter_text">' + sum.completionPercent + '% complete</p>' });
    }
    if (tasks) {
      var cols = [["Todo", "To Do"], ["InProgress", "In Progress"], ["Done", "Done"]];
      out.push({ id: "d_board", cat: "board", name: "Task Board", html:
        '<div class="sl_cols">' + cols.map(function (c) {
          var rows = tasks.filter(function (t) { return t.status === c[0]; });
          return '<section class="sl_col"><h3>' + c[1] + ' <span>' + rows.length + '</span></h3><ul>' + (rows.map(taskRow).join("") || '<li class="sl_none">None</li>') + '</ul></section>';
        }).join("") + '</div>' });
      var open = tasks.filter(function (t) { return t.status !== "Done"; });
      out.push({ id: "d_due", cat: "timeline", name: "Upcoming", html:
        '<ol class="sl_line">' + (open.map(function (t) {
          return '<li class="' + (late(t) ? "sl_late" : "") + '"><time>' + day(t.dueAtUtc) + '</time><div><b>' + esc(t.title) + '</b><span>' + esc(label(t.type)) + " · " + esc(t.priority) + (t.subjectCode ? " · " + esc(t.subjectCode) : "") + '</span></div></li>';
        }).join("") || '<li class="sl_none">Nothing Due</li>') + '</ol>' });
    }
    if (subjects) {
      out.push({ id: "d_subjects", cat: "subjects", name: "Subjects", html:
        '<div class="sl_cards">' + (subjects.map(function (s) {
          var n = tasks ? tasks.filter(function (t) { return t.subjectId === s.id; }).length : 0;
          return '<article class="sl_card" style="--c:' + esc(s.color) + '"><b>' + esc(s.code) + '</b><span>' + esc(s.name) + '</span><em>' + s.units + ' Units' + (tasks ? " · " + n + " Tasks" : "") + '</em></article>';
        }).join("") || '<p class="sl_none">No Subjects</p>') + '</div>' });
    }
    return out;
  }

  function render() {
    var list = deck();
    if (!list.length) {
      root.innerHTML = '<div class="sl_empty"><div class="sl_empty_icon" aria-hidden="true">+</div><h2>No Slides Yet</h2><p>Add a slide to start your deck.</p><button type="button" class="btn btn_primary" data-act="add">Add Slide</button></div>';
      return;
    }
    var cur = find(list, state.cur) || list[0];
    state.cur = cur.id;
    var idx = list.indexOf(cur);
    var chain = "";
    list.forEach(function (s, i) {
      var n = s.node, title = n ? n.title.trim() : s.name, body = n ? n.body.trim() : "";
      chain += '<button type="button" class="sl_node" data-id="' + s.id + '" data-cat="' + s.cat + '"' + (s === cur ? ' aria-current="true"' : "") + '><span class="sl_data"><span class="sl_idx">' + (i + 1) + " · " + (n ? "Note" : label(s.cat)) + '</span><span class="sl_name' + (title ? "" : " sl_blank") + '">' + esc(title || "Untitled") + '</span><span class="sl_snip' + (n && !body ? " sl_blank" : "") + '">' + esc(n ? (body || "Empty slide") : "From Database") + '</span></span><span class="sl_next">&bull;</span></button>' + (i < list.length - 1 ? '<span class="sl_arrow">&rarr;</span>' : "");
    });
    chain += '<button type="button" class="sl_add_card" data-act="add-end" aria-label="Add slide at end">+</button>';
    var stage = cur.node
      ? '<div class="sl_stage" data-cat="note" id="sl_stage"><div class="sl_title" id="sl_title" contenteditable="plaintext-only" data-ph="Click to add title">' + esc(cur.node.title) + '</div><div class="sl_body" id="sl_body" contenteditable="plaintext-only" data-ph="Click to add text">' + esc(cur.node.body) + '</div><span class="sl_num">' + (idx + 1) + '</span></div>'
      : '<div class="sl_stage" data-cat="' + cur.cat + '" id="sl_stage"><div class="sl_title">' + esc(cur.name) + '</div><div class="sl_view">' + cur.html + '</div><span class="sl_num">' + (idx + 1) + '</span></div>';
    root.innerHTML =
      '<div class="sl_chain" aria-label="Slides">' + chain + '</div>' +
      '<section class="sl_panel">' +
      '<div class="sl_head"><span class="sl_info">Slide ' + (idx + 1) + ' of ' + list.length + '</span><span class="sl_status" data-state="' + status + '"></span><button type="button" class="btn btn_secondary sl_present" data-act="present">Present</button></div>' +
      stage +
      '<div class="sl_bar">' +
      '<button type="button" class="btn btn_secondary" data-act="prev"' + (idx === 0 ? " disabled" : "") + '>Prev</button>' +
      '<button type="button" class="btn btn_secondary" data-act="next"' + (idx === list.length - 1 ? " disabled" : "") + '>Next</button>' +
      '<button type="button" class="btn btn_primary" data-act="add">Add</button>' +
      '<button type="button" class="btn btn_danger" data-act="remove"' + (cur.node ? "" : " disabled") + '>Remove</button>' +
      '</div></section>';
    setStatus(status);
    var active = root.querySelector('.sl_node[aria-current="true"]');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest", inline: "center" });
  }

  root.addEventListener("input", function (e) {
    var cur = get(state.cur);
    if (!cur) return;
    if (e.target.id === "sl_title") cur.title = e.target.textContent;
    else if (e.target.id === "sl_body") cur.body = e.target.innerText;
    else return;
    save();
    var node = root.querySelector('.sl_node[aria-current="true"]');
    if (!node) return;
    var name = node.querySelector(".sl_name");
    var snip = node.querySelector(".sl_snip");
    var t = cur.title.trim(), b = cur.body.trim();
    name.textContent = t || "Untitled"; name.classList.toggle("sl_blank", !t);
    snip.textContent = b || "Empty slide"; snip.classList.toggle("sl_blank", !b);
  });

  function go(id) { if (id && find(deck(), id)) { state.cur = id; render(); } }
  function step(d) { var l = deck(), i = l.indexOf(find(l, state.cur)) + d; if (l[i]) go(l[i].id); }

  root.addEventListener("click", function (e) {
    var node = e.target.closest(".sl_node");
    if (node) return go(node.getAttribute("data-id"));
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    if (act === "retry") return load();
    var cur = get(state.cur);
    if (act === "next") step(1);
    else if (act === "prev") step(-1);
    else if (act === "add" || act === "add-end") {
      var notes = walk();
      insertAfter(act === "add-end" || !cur ? notes[notes.length - 1] : cur);
      save(); render();
      var t = document.getElementById("sl_title"); if (t) t.focus();
    }
    else if (act === "remove" && cur) { removeNode(cur); save(); render(); }
    else if (act === "present") { if (root.requestFullscreen) root.requestFullscreen(); }
  });

  document.addEventListener("keydown", function (e) {
    if (!document.fullscreenElement || e.target.isContentEditable) return;
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") step(-1);
  });

  function api(url) {
    return fetch(url, { credentials: "same-origin", headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); });
  }
  function soft(p) { return p.catch(function () { return null; }); }

  function load() {
    root.innerHTML = '<div class="sl_empty"><p>Loading…</p></div>';
    Promise.all([api("/api/slides"), soft(api("/api/summary")), soft(api("/api/tasks")), soft(api("/api/subjects"))])
      .then(function (r) {
        var data = r[0];
        state.nodes = (data.nodes || []).map(function (n) { return { id: n.id, title: n.title || "", body: n.body || "", next: n.next || null }; });
        state.head = data.head && get(data.head) ? data.head : (state.nodes[0] ? state.nodes[0].id : null);
        state.data = buildData(r[1], r[2], r[3]);
        state.cur = state.data[0] ? state.data[0].id : state.head;
        render();
      })
      .catch(function () {
        root.innerHTML = '<div class="sl_empty"><h2>Could Not Load Slides</h2><p>Check your connection and try again.</p><button type="button" class="btn btn_primary" data-act="retry">Retry</button></div>';
      });
  }

  load();
})();
