(function () {
  "use strict";
  var root = document.getElementById("slides_root");
  if (!root) return;
  var KEY = "stt_slides";
  var uid = 0;

  function make(title, body) { return { id: "n" + Date.now().toString(36) + (uid++), title: title, body: body, next: null }; }

  function seed() {
    var a = make("Linked List", "A chain of nodes.\nEach node holds data and a pointer to the next node.");
    var b = make("Node", "data: the slide content\nnext: the following slide");
    var c = make("Head And Tail", "head: first node\ntail: last node, next is null");
    var d = make("Operations", "insert: relink next\nremove: skip the node\ntraverse: follow next");
    a.next = b.id; b.next = c.id; c.next = d.id;
    return { head: a.id, nodes: [a, b, c, d], cur: a.id };
  }

  var state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || !state.head || !Array.isArray(state.nodes) || !state.nodes.length) state = seed();

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
  function get(id) { for (var i = 0; i < state.nodes.length; i++) if (state.nodes[i].id === id) return state.nodes[i]; return null; }
  function walk() { var out = [], n = get(state.head); while (n) { out.push(n); n = n.next ? get(n.next) : null; } return out; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function prevOf(node) {
    var n = get(state.head);
    if (!n || n.id === node.id) return null;
    while (n && n.next !== node.id) n = n.next ? get(n.next) : null;
    return n;
  }

  function insertAfter(node) {
    var fresh = make("New Slide", "");
    fresh.next = node.next;
    node.next = fresh.id;
    state.nodes.push(fresh);
    state.cur = fresh.id;
  }

  function removeNode(node) {
    var list = walk();
    if (list.length < 2) return;
    var p = prevOf(node);
    if (p) p.next = node.next; else state.head = node.next;
    state.nodes = state.nodes.filter(function (n) { return n.id !== node.id; });
    state.cur = p ? p.id : state.head;
  }

  function render(keepFocus) {
    var list = walk();
    var cur = get(state.cur) || list[0];
    state.cur = cur.id;
    var idx = list.indexOf(cur);
    var chain = '<span class="sl_tag">HEAD</span><span class="sl_arrow">&rarr;</span>';
    list.forEach(function (n, i) {
      chain += '<button type="button" class="sl_node" data-id="' + n.id + '"' + (n === cur ? ' aria-current="true"' : "") + '><span class="sl_data"><span class="sl_idx">' + i + '</span><span class="sl_name">' + esc(n.title || "Untitled") + '</span></span><span class="sl_next">&bull;</span></button><span class="sl_arrow">&rarr;</span>';
    });
    chain += '<span class="sl_tag">NULL</span>';
    var nextTitle = cur.next ? (get(cur.next).title || "Untitled") : "null";
    root.innerHTML =
      '<div class="sl_chain" aria-label="Linked list">' + chain + '</div>' +
      '<div class="sl_stage" id="sl_stage"><div class="sl_title" id="sl_title" contenteditable="plaintext-only" data-ph="Title">' + esc(cur.title) + '</div><div class="sl_body" id="sl_body" contenteditable="plaintext-only" data-ph="Add text">' + esc(cur.body) + '</div></div>' +
      '<div class="sl_info">Slide ' + (idx + 1) + ' of ' + list.length + ' &middot; next &rarr; ' + esc(nextTitle) + '</div>' +
      '<div class="sl_bar">' +
      '<button type="button" class="btn btn_secondary" data-act="prev"' + (idx === 0 ? " disabled" : "") + '>Prev</button>' +
      '<button type="button" class="btn btn_secondary" data-act="next"' + (!cur.next ? " disabled" : "") + '>Next</button>' +
      '<button type="button" class="btn btn_primary" data-act="add">Add</button>' +
      '<button type="button" class="btn btn_danger" data-act="remove"' + (list.length < 2 ? " disabled" : "") + '>Remove</button>' +
      '<button type="button" class="btn btn_secondary" data-act="present">Present</button>' +
      '</div>';
    save();
  }

  root.addEventListener("input", function (e) {
    var cur = get(state.cur);
    if (!cur) return;
    if (e.target.id === "sl_title") cur.title = e.target.textContent;
    else if (e.target.id === "sl_body") cur.body = e.target.innerText;
    else return;
    save();
    if (e.target.id === "sl_title") {
      var name = root.querySelector('.sl_node[aria-current="true"] .sl_name');
      if (name) name.textContent = cur.title || "Untitled";
    }
  });

  function go(id) { if (id && get(id)) { state.cur = id; render(); } }

  root.addEventListener("click", function (e) {
    var node = e.target.closest(".sl_node");
    if (node) return go(node.getAttribute("data-id"));
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var cur = get(state.cur);
    var act = btn.getAttribute("data-act");
    if (act === "next") go(cur.next);
    else if (act === "prev") { var p = prevOf(cur); if (p) go(p.id); }
    else if (act === "add") { insertAfter(cur); render(); var t = document.getElementById("sl_title"); if (t) t.focus(); }
    else if (act === "remove") removeNode(cur), render();
    else if (act === "present") { if (root.requestFullscreen) root.requestFullscreen(); }
  });

  document.addEventListener("keydown", function (e) {
    if (!document.fullscreenElement || e.target.isContentEditable) return;
    var cur = get(state.cur);
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); if (cur.next) { state.cur = cur.next; render(); } }
    else if (e.key === "ArrowLeft") { var p = prevOf(cur); if (p) { state.cur = p.id; render(); } }
  });

  render();
})();
