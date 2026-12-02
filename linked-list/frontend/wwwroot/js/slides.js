(function () {
  "use strict";
  var root = document.getElementById("slides_root");
  if (!root) return;
  var uid = 0;
  var state = { head: null, nodes: [], cur: null };
  var status = "loaded";
  var timer = null;
  var dirty = false;

  function make() { return { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + (uid++), title: "", body: "", next: null }; }
  function get(id) { for (var i = 0; i < state.nodes.length; i++) if (state.nodes[i].id === id) return state.nodes[i]; return null; }
  function walk() { var out = [], n = state.head ? get(state.head) : null; while (n && out.indexOf(n) === -1) { out.push(n); n = n.next ? get(n.next) : null; } return out; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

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
    state.cur = p ? p.id : state.head;
  }

  function payload() {
    var list = walk();
    return JSON.stringify({ head: state.head, nodes: list.map(function (n) { return { id: n.id, title: n.title, body: n.body, next: n.next }; }) });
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

  function render() {
    var list = walk();
    if (!list.length) {
      root.innerHTML = '<div class="sl_empty"><div class="sl_empty_icon" aria-hidden="true">+</div><h2>No Slides Yet</h2><p>Add a slide to start your deck.</p><button type="button" class="btn btn_primary" data-act="add">Add Slide</button></div>';
      return;
    }
    var cur = get(state.cur) || list[0];
    state.cur = cur.id;
    var idx = list.indexOf(cur);
    var chain = "";
    list.forEach(function (n, i) {
      var title = n.title.trim();
      var body = n.body.trim();
      chain += '<button type="button" class="sl_node" data-id="' + n.id + '"' + (n === cur ? ' aria-current="true"' : "") + '><span class="sl_data"><span class="sl_idx">' + (i + 1) + '</span><span class="sl_name' + (title ? "" : " sl_blank") + '">' + esc(title || "Untitled") + '</span><span class="sl_snip' + (body ? "" : " sl_blank") + '">' + esc(body || "Empty slide") + '</span></span><span class="sl_next">&bull;</span></button>' + (i < list.length - 1 ? '<span class="sl_arrow">&rarr;</span>' : "");
    });
    chain += '<button type="button" class="sl_add_card" data-act="add-end" aria-label="Add slide at end">+</button>';
    root.innerHTML =
      '<div class="sl_chain" aria-label="Slides">' + chain + '</div>' +
      '<section class="sl_panel">' +
      '<div class="sl_head"><span class="sl_info">Slide ' + (idx + 1) + ' of ' + list.length + '</span><span class="sl_status" data-state="' + status + '"></span><button type="button" class="btn btn_secondary sl_present" data-act="present">Present</button></div>' +
      '<div class="sl_stage" id="sl_stage"><div class="sl_title" id="sl_title" contenteditable="plaintext-only" data-ph="Click to add title">' + esc(cur.title) + '</div><div class="sl_body" id="sl_body" contenteditable="plaintext-only" data-ph="Click to add text">' + esc(cur.body) + '</div><span class="sl_num">' + (idx + 1) + '</span></div>' +
      '<div class="sl_bar">' +
      '<button type="button" class="btn btn_secondary" data-act="prev"' + (idx === 0 ? " disabled" : "") + '>Prev</button>' +
      '<button type="button" class="btn btn_secondary" data-act="next"' + (!cur.next ? " disabled" : "") + '>Next</button>' +
      '<button type="button" class="btn btn_primary" data-act="add">Add</button>' +
      '<button type="button" class="btn btn_danger" data-act="remove">Remove</button>' +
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

  function go(id) { if (id && get(id)) { state.cur = id; render(); } }

  root.addEventListener("click", function (e) {
    var node = e.target.closest(".sl_node");
    if (node) return go(node.getAttribute("data-id"));
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    if (act === "retry") return load();
    var cur = get(state.cur);
    if (act === "next") go(cur.next);
    else if (act === "prev") { var p = prevOf(cur); if (p) go(p.id); }
    else if (act === "add" || act === "add-end") {
      var list = walk();
      insertAfter(act === "add-end" ? list[list.length - 1] : (list.length ? cur : null));
      save(); render();
      var t = document.getElementById("sl_title"); if (t) t.focus();
    }
    else if (act === "remove") { removeNode(cur); save(); render(); }
    else if (act === "present") { if (root.requestFullscreen) root.requestFullscreen(); }
  });

  document.addEventListener("keydown", function (e) {
    if (!document.fullscreenElement || e.target.isContentEditable) return;
    var cur = get(state.cur);
    if (!cur) return;
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); if (cur.next) { state.cur = cur.next; render(); } }
    else if (e.key === "ArrowLeft") { var p = prevOf(cur); if (p) { state.cur = p.id; render(); } }
  });

  function load() {
    root.innerHTML = '<div class="sl_empty"><p>Loading…</p></div>';
    fetch("/api/slides", { credentials: "same-origin", headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (data) {
        state.nodes = (data.nodes || []).map(function (n) { return { id: n.id, title: n.title || "", body: n.body || "", next: n.next || null }; });
        state.head = data.head && get(data.head) ? data.head : (state.nodes[0] ? state.nodes[0].id : null);
        state.cur = state.head;
        render();
      })
      .catch(function () {
        root.innerHTML = '<div class="sl_empty"><h2>Could Not Load Slides</h2><p>Check your connection and try again.</p><button type="button" class="btn btn_primary" data-act="retry">Retry</button></div>';
      });
  }

  load();
})();
