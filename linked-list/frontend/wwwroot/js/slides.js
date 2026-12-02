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
  if (!state || !Array.isArray(state.nodes)) state = seed();

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
  function get(id) { for (var i = 0; i < state.nodes.length; i++) if (state.nodes[i].id === id) return state.nodes[i]; return null; }
  function walk() { var out = [], n = state.head ? get(state.head) : null; while (n) { out.push(n); n = n.next ? get(n.next) : null; } return out; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function prevOf(node) {
    var n = state.head ? get(state.head) : null;
    if (!n || n.id === node.id) return null;
    while (n && n.next !== node.id) n = n.next ? get(n.next) : null;
    return n;
  }

  function insertAfter(node) {
    var fresh = make("", "");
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

  function render() {
    var list = walk();
    if (!list.length) {
      root.innerHTML = '<div class="sl_empty"><div class="sl_empty_icon" aria-hidden="true">+</div><h2>No Slides Yet</h2><p>Add a slide to start your deck.</p><button type="button" class="btn btn_primary" data-act="add">Add Slide</button></div>';
      save();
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
      '<div class="sl_stage" id="sl_stage"><div class="sl_title" id="sl_title" contenteditable="plaintext-only" data-ph="Click to add title">' + esc(cur.title) + '</div><div class="sl_body" id="sl_body" contenteditable="plaintext-only" data-ph="Click to add text">' + esc(cur.body) + '</div></div>' +
      '<div class="sl_info">Slide ' + (idx + 1) + ' of ' + list.length + '</div>' +
      '<div class="sl_bar">' +
      '<button type="button" class="btn btn_secondary" data-act="prev"' + (idx === 0 ? " disabled" : "") + '>Prev</button>' +
      '<button type="button" class="btn btn_secondary" data-act="next"' + (!cur.next ? " disabled" : "") + '>Next</button>' +
      '<button type="button" class="btn btn_primary" data-act="add">Add</button>' +
      '<button type="button" class="btn btn_danger" data-act="remove">Remove</button>' +
      '<button type="button" class="btn btn_secondary" data-act="present">Present</button>' +
      '</div>';
    var active = root.querySelector('.sl_node[aria-current="true"]');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest", inline: "center" });
    save();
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
    var cur = get(state.cur);
    var act = btn.getAttribute("data-act");
    if (act === "next") go(cur.next);
    else if (act === "prev") { var p = prevOf(cur); if (p) go(p.id); }
    else if (act === "add" || act === "add-end") {
      var list = walk();
      insertAfter(act === "add-end" ? list[list.length - 1] : (list.length ? cur : null));
      render();
      var t = document.getElementById("sl_title"); if (t) t.focus();
    }
    else if (act === "remove") { removeNode(cur); render(); }
    else if (act === "present") { if (root.requestFullscreen) root.requestFullscreen(); }
  });

  document.addEventListener("keydown", function (e) {
    if (!document.fullscreenElement || e.target.isContentEditable) return;
    var cur = get(state.cur);
    if (!cur) return;
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); if (cur.next) { state.cur = cur.next; render(); } }
    else if (e.key === "ArrowLeft") { var p = prevOf(cur); if (p) { state.cur = p.id; render(); } }
  });

  render();
})();
