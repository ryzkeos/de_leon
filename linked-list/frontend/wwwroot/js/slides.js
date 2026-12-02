(function () {
  "use strict";
  var root = document.getElementById("slides_root");
  if (!root) return;
  var TPLS = [{ id: "aurora", name: "Aurora" }, { id: "court", name: "Court" }, { id: "noir", name: "Noir" }];
  var customs = [];
  var tpl_form = false;
  try { customs = JSON.parse(localStorage.getItem("sl_tpls") || "[]").filter(function (c) { return parseTpl(c); }); } catch (e) { customs = []; }
  var STATUS = { pending: "Pending", approved: "Approved", rejected: "Rejected" };
  var tabs_el = document.getElementById("slides_tabs");
  var nav_el = document.getElementById("nav_tree");
  var shut = {};
  var loaded = false;
  var is_admin = root.getAttribute("data-admin") === "true";
  var uid = 0;
  var state = { head: null, nodes: [], cur: null };
  var view = "deck";
  var queue = [];
  var presenting = false;
  var status = "loaded";
  var timer = null;
  var dirty = false;

  function make() { return { id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + (uid++), title: "", body: "", sport: "", layout: "aurora", status: is_admin ? "approved" : "pending", next: null }; }
  function fit() {
    root.querySelectorAll(".sl_grid").forEach(function (g) {
      var cells = Array.prototype.slice.call(g.querySelectorAll(".sl_cell"));
      function build(parts) {
        g.textContent = "";
        parts.forEach(function (part) { var row = document.createElement("div"); row.className = "sl_gr"; part.forEach(function (c) { row.appendChild(c); }); g.appendChild(row); });
      }
      g.removeAttribute("data-split");
      build([cells]);
      var over = cells.some(function (c) { return Array.prototype.some.call(c.children, function (el) { return el.scrollWidth > el.clientWidth + 1; }); });
      if (over && cells.length > 1) {
        var half = Math.ceil(cells.length / 2);
        g.setAttribute("data-split", "2");
        build([cells.slice(0, half), cells.slice(half)]);
      }
    });
  }
  var ICON_EDIT = '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>';
  var ICON_TRASH = '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>';
  function icon(path) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + path + '</svg>'; }
  function lum(h) { var n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
  function parseTpl(id) {
    for (var i = 0; i < TPLS.length; i++) if (TPLS[i].id === id) return TPLS[i];
    var p = String(id || "").split(":");
    if (p[0] !== "c" || !/^[0-9a-f]{6}$/i.test(p[1] || "") || !/^[0-9a-f]{6}$/i.test(p[2] || "")) return null;
    return { id: id, name: p.slice(3).join(":") || "Custom", bg: "#" + p[1], accent: "#" + p[2] };
  }
  var KINDS = [["cover", "Cover"], ["list", "Info"], ["grid", "Grid"], ["sum", "Summary"]];
  function tid(l) { return String(l || "").split("/")[0]; }
  function kind(l) { var k = String(l || "").split("/")[1]; return k === "cover" || k === "grid" || k === "sum" ? k : "list"; }
  function join(t, k) { var v = t + "/" + k; return v.length > 40 ? t.slice(0, 39 - k.length) + "/" + k : v; }
  function tplAttr(id) {
    var t = parseTpl(tid(id)) || TPLS[0];
    if (!t.bg) return ' data-tpl="' + t.id + '"';
    return ' data-tpl="custom" style="--t_bg:' + t.bg + ";--t_fg:" + (lum(t.bg) > 0.5 ? "#111111" : "#f8f8f8") + ";--t_accent:" + t.accent + ";--t_on:" + (lum(t.accent) > 0.5 ? "#111111" : "#ffffff") + '"';
  }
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
    if (node) { fresh.sport = node.sport; fresh.layout = join(tid(node.layout), "list"); fresh.next = node.next; node.next = fresh.id; } else { state.head = fresh.id; }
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
    var list = rows(n.body), k = kind(n.layout);
    if (!list.length) return k === "cover" ? "" : '<p class="sl_none">No details yet</p>';
    if (k === "cover") return '<p class="sl_sub">' + esc(list[0][1] ? list[0][0] + ": " + list[0][1] : list[0][0]) + '</p>';
    if (k === "sum") return '<div class="sl_sum">' + String(n.body).split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("") + '</div>';
    if (k === "grid") return '<div class="sl_grid"><div class="sl_gr">' + list.map(function (r) { return '<div class="sl_cell"><b>' + esc(r[1] || r[0]) + '</b><span>' + esc(r[1] ? r[0] : "") + '</span></div>'; }).join("") + '</div></div>';
    return '<ul class="sl_facts">' + list.map(function (r) { return '<li>' + (r[1] ? "<b>" + esc(r[0]) + "</b> " + esc(r[1]) : esc(r[0])) + '</li>'; }).join("") + '</ul>';
  }

  function slide(n) {
    var sp = (n.sport || "").trim();
    return (sp ? '<span class="sl_badge">' + esc(sp) + '</span>' : "") + '<h2 class="sl_title">' + esc(n.title.trim() || "Untitled") + '</h2><div class="sl_view">' + content(n) + '</div>';
  }

  function stage(n, id, num) {
    return '<div class="sl_stage"' + (id ? ' id="' + id + '"' : "") + ' data-kind="' + kind(n.layout) + '"' + tplAttr(n.layout) + '>' + slide(n) + (num ? '<span class="sl_num">' + num + '</span>' : "") + '</div>';
  }

  function tpls(cur) {
    var all = TPLS.concat(customs.map(parseTpl)), cid = tid(cur.layout), ck = kind(cur.layout);
    var t = parseTpl(cid);
    if (t && !all.some(function (x) { return x.id === t.id; })) all.push(t);
    return '<div class="sl_options" role="group" aria-label="Layout">' + KINDS.map(function (k) {
      return '<button type="button" class="sl_option" data-lay="' + k[0] + '" aria-pressed="' + (k[0] === ck) + '">' + k[1] + '</button>';
    }).join("") + '</div><div class="sl_tpls" role="group" aria-label="Template">' + all.map(function (x) {
      return '<button type="button" class="sl_tpl" data-pick="' + esc(x.id) + '" aria-pressed="' + (x.id === cid) + '"' + tplAttr(x.id) + '><span>' + esc(x.name) + '</span></button>';
    }).join("") + (is_admin ? '<button type="button" class="sl_tpl sl_tpl_add" data-act="tpl-add" aria-label="Add template">+</button>' : "") +
      (is_admin && tpl_form ? '<div class="sl_tpl_form"><label class="sl_field"><input id="sl_tpl_name" maxlength="12" placeholder=" "><span>Name</span></label><input type="color" id="sl_tpl_bg" value="#0b1020" aria-label="Background"><input type="color" id="sl_tpl_accent" value="#5eead4" aria-label="Accent"><button type="button" class="btn btn_primary" data-act="tpl-save">Save</button></div>' : "") + '</div>';
  }

  function chip(s) { return '<span class="sl_chip" data-status="' + s + '">' + (STATUS[s] || STATUS.pending) + '</span>'; }

  function options(name, items, current) {
    return '<div class="sl_options" role="group" aria-label="' + name + '">' + items.map(function (i) {
      return '<button type="button" class="sl_option" data-' + name + '="' + i[0] + '" aria-pressed="' + (i[0] === current) + '">' + i[1] + '</button>';
    }).join("") + '</div>';
  }

  function tabs() {
    if (!is_admin) return "";
    var h = '<div class="sl_options sl_tabs" role="group" aria-label="View">' + [["deck", "My Deck"], ["review", "Review"]].map(function (t) {
      return '<button type="button" class="sl_option" data-view="' + t[0] + '" aria-pressed="' + (view === t[0]) + '">' + t[1] + '</button>';
    }).join("") + '</div>';
    if (tabs_el) { tabs_el.innerHTML = h; return ""; }
    return h;
  }

  function empty(title, text, act, name) {
    return '<div class="sl_empty"><h2>' + title + '</h2><p>' + text + '</p>' + (act ? '<button type="button" class="btn btn_primary" data-act="' + act + '">' + name + '</button>' : "") + '</div>';
  }

  function renderReview() {
    var topics = {};
    state.nodes.forEach(function (n) { var k = (n.sport || "").trim().toLowerCase(); if (k) topics[k] = true; });
    var shown = queue.map(function (q, i) { return [q, i]; }).filter(function (x) { return topics[(x[0].sport || "").trim().toLowerCase()]; });
    root.innerHTML = tabs() + (shown.length ? '<div class="sl_queue">' + shown.map(function (x) {
      var q = x[0], i = x[1];
      return '<article class="sl_review"><p class="sl_info">' + esc(q.owner) + ' · ' + esc(q.sport.trim()) + ' deck</p>' + stage(q) + '<div class="sl_bar"><button type="button" class="btn btn_primary" data-act="approve" data-index="' + i + '">Approve</button><button type="button" class="btn btn_danger" data-act="reject" data-index="' + i + '">Reject</button></div></article>';
    }).join("") + '</div>' : empty("Nothing To Review", "New information will show here."));
    fit();
  }

  function paint_nav(list, cur) {
    if (!nav_el) return;
    var groups = [], map = {};
    list.forEach(function (n, i) {
      var k = (n.sport || "").trim() || "No Topic";
      if (!map[k]) { map[k] = { name: k, items: [] }; groups.push(map[k]); }
      map[k].items.push([n, i]);
    });
    nav_el.innerHTML = groups.map(function (g) {
      var has = g.items.some(function (x) { return x[0] === cur; });
      var open = has || !shut[g.name];
      return '<div class="nt_topic"><button type="button" class="nt_head" data-act="topic" data-topic="' + esc(g.name) + '" aria-expanded="' + open + '"><span class="nt_caret" aria-hidden="true"></span><span class="sl_name">' + esc(g.name) + '</span><span class="nt_count">' + g.items.length + '</span></button>' +
        (open ? '<ol class="sl_tree" aria-label="' + esc(g.name) + '">' + g.items.map(function (x) {
          var n = x[0], on = n === cur ? ' aria-current="true"' : "";
          return '<li class="sl_item"' + on + '><button type="button" class="sl_node" data-id="' + n.id + '"' + on + '><span class="sl_data"><span class="sl_idx">' + (x[1] + 1) + '</span><span class="sl_name">' + esc(n.title.trim() || "Untitled") + '</span>' + (n.status === "approved" ? "" : chip(n.status)) + '</span></button>' +
            '<div class="sl_acts"><button type="button" class="sl_icon" data-act="edit" data-id="' + n.id + '" aria-label="Edit slide">' + icon(ICON_EDIT) + '</button>' +
            '<button type="button" class="sl_icon sl_icon_danger" data-act="remove" data-id="' + n.id + '" data-confirm="Delete this slide?" data-confirm-action="Delete" aria-label="Delete slide">' + icon(ICON_TRASH) + '</button></div></li>';
        }).join("") + '</ol>' : "") + '</div>';
    }).join("") + '<button type="button" class="sl_add_card" data-act="add-end" aria-label="Add slide at end">+ Add Slide</button>';
    var active = nav_el.querySelector('.sl_node[aria-current="true"]');
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  function render() {
    if (view === "review") return renderReview();
    var list = walk();
    if (presenting) list = list.filter(function (n) { return n.status === "approved"; });
    if (!list.length) { if (nav_el) nav_el.innerHTML = ""; root.innerHTML = tabs() + empty("No Slides Yet", "Add sports information to start your deck.", "add", "Add Slide"); return; }
    var cur = list.filter(function (n) { return n.id === state.cur; })[0] || list[0];
    state.cur = cur.id;
    var idx = list.indexOf(cur);
    paint_nav(list, cur);
    root.innerHTML = tabs() +
            '<section class="sl_panel">' +
      '<div class="sl_head"><span class="sl_info">Slide ' + (idx + 1) + ' of ' + list.length + '</span><span class="sl_status" data-state="' + status + '"></span><button type="button" class="btn btn_secondary sl_present" data-act="present">Present</button></div>' +
      stage(cur, "sl_stage", idx + 1) +
      '<div class="sl_form">' + tpls(cur) +
      '<label class="sl_field"><input id="sl_sport" maxlength="40" placeholder=" " value="' + esc(cur.sport) + '"><span>Sport</span></label>' +
      '<label class="sl_field"><input id="sl_title" maxlength="200" placeholder=" " value="' + esc(cur.title) + '"><span>Title</span></label>' +
      '<label class="sl_field"><textarea id="sl_body" rows="5" maxlength="4000" placeholder=" ">' + esc(cur.body) + '</textarea><span>Details</span></label></div>' +
      '<div class="sl_bar">' +
      '<button type="button" class="btn btn_secondary" data-act="prev"' + (idx === 0 ? " disabled" : "") + '>Prev</button>' +
      '<button type="button" class="btn btn_secondary" data-act="next"' + (idx === list.length - 1 ? " disabled" : "") + '>Next</button>' +
      '<button type="button" class="btn btn_primary" data-act="add">Add</button>' +
      '<button type="button" class="btn btn_danger" data-act="remove" data-confirm="Delete this slide?" data-confirm-action="Delete">Delete</button>' +
      '</div></section>';
    setStatus(status);
    fit();
  }

  function changed(node) {
    node.status = is_admin ? "approved" : "pending";
    save();
    var el = document.getElementById("sl_stage");
    var num = el.querySelector(".sl_num").outerHTML;
    el.innerHTML = slide(node) + num;
    fit();
    var card = (nav_el || root).querySelector('.sl_node[aria-current="true"]');
    card.querySelector(".sl_name").textContent = node.title.trim() || "Untitled";
    var old = card.querySelector(".sl_chip");
    if (old) old.remove();
    if (node.status !== "approved") card.querySelector(".sl_data").insertAdjacentHTML("beforeend", chip(node.status));
  }

  root.addEventListener("input", function (e) {
    var cur = get(state.cur);
    if (!cur) return;
    if (e.target.id === "sl_title") cur.title = e.target.value;
    else if (e.target.id === "sl_sport") cur.sport = e.target.value;
    else if (e.target.id === "sl_body") cur.body = e.target.value;
    else return;
    changed(cur);
  });

  root.addEventListener("change", function (e) { if (e.target.id === "sl_sport") render(); });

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

  function on_click(e) {
    var node = e.target.closest(".sl_node");
    if (node) { state.cur = node.getAttribute("data-id"); var sc = document.getElementById("side_scrim"); if (sc && !sc.hidden) sc.click(); return render(); }
    var th = e.target.closest('[data-act="topic"]');
    if (th) { var tn = th.getAttribute("data-topic"); shut[tn] = th.getAttribute("aria-expanded") === "true"; return render(); }
    var tab = e.target.closest("[data-view]");
    if (tab) {
      view = tab.getAttribute("data-view");
      return view === "review" ? flush().then(loadReview) : load();
    }
    var cur = get(state.cur);
    var lp = e.target.closest("[data-lay]");
    if (lp && cur) { cur.layout = join(tid(cur.layout), lp.getAttribute("data-lay")); cur.status = is_admin ? "approved" : "pending"; save(); return render(); }
    var tp = e.target.closest("[data-pick]");
    if (tp && cur) { cur.layout = join(tp.getAttribute("data-pick"), kind(cur.layout)); cur.status = is_admin ? "approved" : "pending"; save(); return render(); }
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    if (btn.hasAttribute("data-confirm") && e.isTrusted) return;
    var act = btn.getAttribute("data-act");
    if (act === "retry") view === "review" ? loadReview() : load();
    else if (act === "approve" || act === "reject") decide(btn);
    else if (act === "tpl-add" && is_admin) { tpl_form = !tpl_form; render(); }
    else if (act === "tpl-save" && is_admin && cur) {
      var nm = (document.getElementById("sl_tpl_name").value || "Custom").replace(/[:\/]/g, "").trim().slice(0, 12) || "Custom";
      var id = "c:" + document.getElementById("sl_tpl_bg").value.slice(1) + ":" + document.getElementById("sl_tpl_accent").value.slice(1) + ":" + nm;
      if (customs.indexOf(id) < 0) customs.push(id);
      try { localStorage.setItem("sl_tpls", JSON.stringify(customs)); } catch (x) {}
      tpl_form = false; cur.layout = join(id, kind(cur.layout)); cur.status = "approved"; save(); render();
    }
    else if (act === "next") step(1);
    else if (act === "prev") step(-1);
    else if (act === "add" || act === "add-end") {
      var notes = walk();
      insertAfter(act === "add-end" || !cur ? notes[notes.length - 1] : cur);
      save(); render();
      document.getElementById("sl_title").focus();
    }
    else if (act === "edit") {
      state.cur = btn.getAttribute("data-id"); render();
      var t = document.getElementById("sl_title");
      if (t) t.focus();
    }
    else if (act === "remove" && cur) {
      var tgt = get(btn.getAttribute("data-id")) || cur;
      var keep = tgt === cur ? null : cur;
      removeNode(tgt);
      if (keep) state.cur = keep.id;
      save(); render();
    }
    else if (act === "present") {
      if (!walk().some(function (n) { return n.status === "approved"; })) return toast("No approved slides to present yet.", "error");
      if (root.requestFullscreen) root.requestFullscreen().then(function () { presenting = true; render(); });
    }
  }
  root.addEventListener("click", on_click);
  if (nav_el) nav_el.addEventListener("click", on_click);

  if (tabs_el) tabs_el.addEventListener("click", function (e) {
    var tab = e.target.closest("[data-view]");
    if (!tab) return;
    view = tab.getAttribute("data-view");
    return view === "review" ? flush().then(loadReview) : load();
  });

  var rz;
  window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(fit, 150); });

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
    (loaded ? Promise.resolve() : fetch_deck()).then(function () { return request("/api/slides/review"); }).then(function (r) { queue = r; if (view === "review") render(); }).catch(failed);
  }

  function fetch_deck() {
    return request("/api/slides").then(function (data) {
      state.nodes = (data.nodes || []).map(function (n) { return { id: n.id, title: n.title || "", body: n.body || "", sport: n.sport || "", layout: parseTpl(tid(n.layout)) ? n.layout : "aurora", status: n.status || "pending", next: n.next || null }; });
      state.head = data.head && get(data.head) ? data.head : (state.nodes[0] ? state.nodes[0].id : null);
      if (!get(state.cur)) state.cur = state.head;
      loaded = true;
    });
  }

  function load() {
    if (dirty) return render();
    loading();
    fetch_deck().then(function () { if (view === "deck") render(); }).catch(failed);
  }

  load();
})();
