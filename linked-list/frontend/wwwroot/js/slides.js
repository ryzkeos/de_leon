(function () {
  "use strict";
  var root = document.getElementById("slides_root");
  if (!root) return;
  var SPORTS = ["Basketball", "Football", "Volleyball", "Swimming", "Tennis", "Athletics", "Other"];
  var LAYOUTS = { facts: "Facts", stats: "Stats", roster: "Players", schedule: "Schedule" };
  var HINTS = { facts: "One fact per line", stats: "Points: 24", roster: "Name: position", schedule: "Dec 12: finals" };
  var STATUS = { pending: "Pending", approved: "Approved", rejected: "Rejected" };
  var is_admin = root.getAttribute("data-admin") === "true";
  var uid = 0;
  var state = { head: null, nodes: [], cur: null };
  var view = "deck";
  var queue = [];
  var presenting = false;
  var status = "loaded";
  var timer = null;
  var dirty = false;

  function make() { return { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + (uid++), title: "", body: "", sport: SPORTS[0], layout: "facts", status: is_admin ? "approved" : "pending", next: null }; }
  function get(id) { for (var i = 0; i < state.nodes.length; i++) if (state.nodes[i].id === id) return state.nodes[i]; return null; }
  function walk() { var out = [], n = state.head ? get(state.head) : null; while (n && out.indexOf(n) === -1) { out.push(n); n = n.next ? get(n.next) : null; } return out; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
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

  function request(url, options) {
    var o = options || {};
    o.credentials = "same-origin";
    o.headers = { Accept: "application/json", "Content-Type": "application/json" };
    return fetch(url, o).then(function (r) { if (!r.ok) throw r; return r.status === 204 ? null : r.json(); });
  }

  function toast(message, type) { if (window.showToast) window.showToast(message, type); }

  function payload() {
    return JSON.stringify({ head: state.head, nodes: walk().map(function (n) { return { id: n.id, title: n.title, body: n.body, sport: n.sport, layout: n.layout, next: n.next }; }) });
  }

  function setStatus(next) {
    status = next;
    var el = root.querySelector(".sl_status");
    if (el) { el.textContent = next === "saving" ? "Saving…" : next === "error" ? "Not Saved" : "Saved"; el.setAttribute("data-state", next); }
  }

  function flush(keep) {
    clearTimeout(timer);
    if (!dirty) return Promise.resolve();
    dirty = false;
    setStatus("saving");
    return request("/api/slides", { method: "PUT", body: payload(), keepalive: !!keep })
      .then(function () { if (!dirty) setStatus("loaded"); })
      .catch(function () { dirty = true; setStatus("error"); toast("Could not save. Edit again to retry.", "error"); });
  }

  function save() { dirty = true; setStatus("saving"); clearTimeout(timer); timer = setTimeout(flush, 500); }

  window.addEventListener("pagehide", function () { flush(true); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flush(true); });

  function rows(body) {
    return String(body).split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var i = l.indexOf(":");
      return i < 0 ? [l, ""] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    });
  }

  function content(n) {
    var list = rows(n.body);
    if (!list.length) return '<p class="sl_none">No details yet</p>';
    if (n.layout === "stats") return '<div class="sl_tiles">' + list.map(function (r) { return '<div class="sl_tile"><b>' + esc(r[1] || r[0]) + '</b><span>' + esc(r[1] ? r[0] : "") + '</span></div>'; }).join("") + '</div>';
    if (n.layout === "roster") return '<div class="sl_cards">' + list.map(function (r) { return '<article class="sl_card"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></article>'; }).join("") + '</div>';
    if (n.layout === "schedule") return '<ol class="sl_line">' + list.map(function (r) { return '<li><time>' + esc(r[0]) + '</time><div><b>' + esc(r[1]) + '</b></div></li>'; }).join("") + '</ol>';
    return '<ul class="sl_facts">' + list.map(function (r) { return '<li>' + esc(r[1] ? r[0] + ": " + r[1] : r[0]) + '</li>'; }).join("") + '</ul>';
  }

  function slide(n) {
    return '<span class="sl_badge">' + esc(n.sport || "Other") + " · " + (LAYOUTS[n.layout] || LAYOUTS.facts) + '</span><h2 class="sl_title">' + esc(n.title.trim() || "Untitled") + '</h2><div class="sl_view">' + content(n) + '</div>';
  }

  function chip(s) { return '<span class="sl_chip" data-status="' + s + '">' + (STATUS[s] || STATUS.pending) + '</span>'; }

  function options(name, items, current) {
    return '<div class="sl_options" role="group" aria-label="' + name + '">' + items.map(function (i) {
      return '<button type="button" class="sl_option" data-' + name + '="' + i[0] + '" aria-pressed="' + (i[0] === current) + '">' + i[1] + '</button>';
    }).join("") + '</div>';
  }

  function tabs() {
    if (!is_admin) return "";
    return '<div class="sl_options" role="group" aria-label="View">' + [["deck", "My Deck"], ["review", "Review"]].map(function (t) {
      return '<button type="button" class="sl_option" data-view="' + t[0] + '" aria-pressed="' + (view === t[0]) + '">' + t[1] + '</button>';
    }).join("") + '</div>';
  }

  function empty(title, text, act, name) {
    return '<div class="sl_empty"><h2>' + title + '</h2><p>' + text + '</p>' + (act ? '<button type="button" class="btn btn_primary" data-act="' + act + '">' + name + '</button>' : "") + '</div>';
  }

  function renderReview() {
    root.innerHTML = tabs() + (queue.length ? '<div class="sl_queue">' + queue.map(function (q, i) {
      return '<article class="sl_review"><p class="sl_info">' + esc(q.owner) + '</p><div class="sl_stage">' + slide(q) + '</div><div class="sl_bar"><button type="button" class="btn btn_primary" data-act="approve" data-index="' + i + '">Approve</button><button type="button" class="btn btn_danger" data-act="reject" data-index="' + i + '">Reject</button></div></article>';
    }).join("") + '</div>' : empty("Nothing To Review", "New information will show here."));
  }

  function render() {
    if (view === "review") return renderReview();
    var list = walk();
    if (presenting) list = list.filter(function (n) { return n.status === "approved"; });
    if (!list.length) { root.innerHTML = tabs() + empty("No Slides Yet", "Add sports information to start your deck.", "add", "Add Slide"); return; }
    var cur = list.filter(function (n) { return n.id === state.cur; })[0] || list[0];
    state.cur = cur.id;
    var idx = list.indexOf(cur);
    var chain = list.map(function (n, i) {
      return '<button type="button" class="sl_node" data-id="' + n.id + '"' + (n === cur ? ' aria-current="true"' : "") + '><span class="sl_data"><span class="sl_idx">' + (i + 1) + " · " + esc(n.sport || "Other") + '</span><span class="sl_name">' + esc(n.title.trim() || "Untitled") + '</span>' + chip(n.status) + '</span><span class="sl_next">&bull;</span></button>';
    }).join('<span class="sl_arrow">&rarr;</span>');
    root.innerHTML = tabs() +
      '<div class="sl_chain" aria-label="Slides">' + chain + '<button type="button" class="sl_add_card" data-act="add-end" aria-label="Add slide at end">+</button></div>' +
      '<section class="sl_panel">' +
      '<div class="sl_head"><span class="sl_info">Slide ' + (idx + 1) + ' of ' + list.length + '</span><span class="sl_status" data-state="' + status + '"></span><button type="button" class="btn btn_secondary sl_present" data-act="present">Present</button></div>' +
      '<div class="sl_stage" id="sl_stage">' + slide(cur) + '<span class="sl_num">' + (idx + 1) + '</span></div>' +
      '<div class="sl_form">' +
      options("sport", SPORTS.map(function (s) { return [s, s]; }), cur.sport) +
      options("layout", Object.keys(LAYOUTS).map(function (k) { return [k, LAYOUTS[k]]; }), cur.layout) +
      '<label class="sl_field"><input id="sl_title" maxlength="200" placeholder=" " value="' + esc(cur.title) + '"><span>Title</span></label>' +
      '<label class="sl_field"><textarea id="sl_body" rows="5" maxlength="4000" placeholder=" ">' + esc(cur.body) + '</textarea><span>Details</span></label>' +
      '<p class="sl_info" id="sl_hint">' + HINTS[cur.layout] + '</p></div>' +
      '<div class="sl_bar">' +
      '<button type="button" class="btn btn_secondary" data-act="prev"' + (idx === 0 ? " disabled" : "") + '>Prev</button>' +
      '<button type="button" class="btn btn_secondary" data-act="next"' + (idx === list.length - 1 ? " disabled" : "") + '>Next</button>' +
      '<button type="button" class="btn btn_primary" data-act="add">Add</button>' +
      '<button type="button" class="btn btn_danger" data-act="remove" data-confirm="Delete this slide?" data-confirm-action="Delete">Delete</button>' +
      '</div></section>';
    setStatus(status);
    var active = root.querySelector('.sl_node[aria-current="true"]');
    if (active) active.scrollIntoView({ block: "nearest", inline: "center" });
  }

  function changed(node) {
    node.status = is_admin ? "approved" : "pending";
    save();
    var stage = document.getElementById("sl_stage");
    var num = stage.querySelector(".sl_num").outerHTML;
    stage.innerHTML = slide(node) + num;
    var card = root.querySelector('.sl_node[aria-current="true"]');
    card.querySelector(".sl_idx").textContent = card.querySelector(".sl_idx").textContent.split(" · ")[0] + " · " + node.sport;
    card.querySelector(".sl_name").textContent = node.title.trim() || "Untitled";
    card.querySelector(".sl_chip").outerHTML = chip(node.status);
  }

  root.addEventListener("input", function (e) {
    var cur = get(state.cur);
    if (!cur) return;
    if (e.target.id === "sl_title") cur.title = e.target.value;
    else if (e.target.id === "sl_body") cur.body = e.target.value;
    else return;
    changed(cur);
  });

  function step(d) {
    var l = walk();
    if (presenting) l = l.filter(function (n) { return n.status === "approved"; });
    var n = l[l.indexOf(get(state.cur)) + d];
    if (n) { state.cur = n.id; render(); }
  }

  function decide(btn) {
    var q = queue[+btn.getAttribute("data-index")];
    var approve = btn.getAttribute("data-act") === "approve";
    var buttons = btn.parentNode.querySelectorAll("button");
    buttons.forEach(function (b) { b.disabled = true; });
    btn.setAttribute("data-loading", "true");
    request("/api/slides/review", { method: "POST", body: JSON.stringify({ userId: q.userId, id: q.id, approve: approve, title: q.title, body: q.body, sport: q.sport, layout: q.layout }) })
      .then(function () { toast(approve ? "Approved and saved." : "Rejected.", "success"); loadReview(); })
      .catch(function (r) {
        toast(r.status === 409 || r.status === 404 ? "This slide changed. List refreshed." : "Could not send your decision.", "error");
        loadReview();
      });
  }

  root.addEventListener("click", function (e) {
    var node = e.target.closest(".sl_node");
    if (node) { state.cur = node.getAttribute("data-id"); return render(); }
    var tab = e.target.closest("[data-view]");
    if (tab) {
      view = tab.getAttribute("data-view");
      return view === "review" ? flush().then(loadReview) : load();
    }
    var cur = get(state.cur);
    var pick = e.target.closest("[data-sport], [data-layout]");
    if (pick && cur) {
      var key = pick.hasAttribute("data-sport") ? "sport" : "layout";
      cur[key] = pick.getAttribute("data-" + key);
      pick.parentNode.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === pick)); });
      document.getElementById("sl_hint").textContent = HINTS[cur.layout];
      return changed(cur);
    }
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    if (btn.hasAttribute("data-confirm") && e.isTrusted) return;
    var act = btn.getAttribute("data-act");
    if (act === "retry") view === "review" ? loadReview() : load();
    else if (act === "approve" || act === "reject") decide(btn);
    else if (act === "next") step(1);
    else if (act === "prev") step(-1);
    else if (act === "add" || act === "add-end") {
      var notes = walk();
      insertAfter(act === "add-end" || !cur ? notes[notes.length - 1] : cur);
      save(); render();
      document.getElementById("sl_title").focus();
    }
    else if (act === "remove" && cur) { removeNode(cur); save(); render(); }
    else if (act === "present") {
      if (!walk().some(function (n) { return n.status === "approved"; })) return toast("No approved slides to present yet.", "error");
      if (root.requestFullscreen) root.requestFullscreen().then(function () { presenting = true; render(); });
    }
  });

  document.addEventListener("fullscreenchange", function () {
    if (!document.fullscreenElement && presenting) { presenting = false; render(); }
  });

  document.addEventListener("keydown", function (e) {
    if (!presenting) return;
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") step(-1);
  });

  function failed() { root.innerHTML = tabs() + empty("Could Not Load", "Check your connection and try again.", "retry", "Retry"); }

  function loading() { root.innerHTML = tabs() + empty("Loading…", ""); }

  function loadReview() {
    loading();
    request("/api/slides/review").then(function (r) { queue = r; if (view === "review") render(); }).catch(failed);
  }

  function load() {
    if (dirty) return render();
    loading();
    request("/api/slides").then(function (data) {
      state.nodes = (data.nodes || []).map(function (n) { return { id: n.id, title: n.title || "", body: n.body || "", sport: n.sport || "Other", layout: LAYOUTS[n.layout] ? n.layout : "facts", status: n.status || "pending", next: n.next || null }; });
      state.head = data.head && get(data.head) ? data.head : (state.nodes[0] ? state.nodes[0].id : null);
      if (!get(state.cur)) state.cur = state.head;
      if (view === "deck") render();
    }).catch(failed);
  }

  load();
})();
