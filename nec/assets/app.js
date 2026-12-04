/* NEC Prep Nepal - single page app. All content comes from assets/data.js (+ assets/theory/*.js). */
(function () {
  "use strict";
  var NEC = window.NEC, CFG = NEC.config;
  var YEAR = new Date().getFullYear();
  var L = ["A", "B", "C", "D"];

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(s) { return esc(s).replace(/\{\^([^}]*)\}/g, "<sup>$1</sup>").replace(/\{_([^}]*)\}/g, "<sub>$1</sub>"); }
  var LS = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pad(n) { return String(n).padStart(2, "0"); }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

  var disc = function (id) { return NEC.disciplines.filter(function (d) { return d.id === id; })[0]; };
  var qsOf = function (id) { return NEC.questions[id] || []; };
  function findSec(d, sid) {
    for (var i = 0; i < d.units.length; i++) for (var j = 0; j < d.units[i].sections.length; j++)
      if (d.units[i].sections[j].id === sid) return { u: d.units[i], s: d.units[i].sections[j] };
    return null;
  }
  function allSecs(d) { var out = []; d.units.forEach(function (u) { u.sections.forEach(function (s) { out.push({ u: u, s: s }); }); }); return out; }
  function totals(d) {
    var secs = allSecs(d);
    return { units: d.units.length, secs: secs.length, theory: secs.filter(function (x) { return x.s.hasTheory; }).length, mcq: qsOf(d.id).length };
  }
  function discsWithQ() { return NEC.disciplines.filter(function (d) { return qsOf(d.id).length; }); }

  /* ---------- storage ---------- */
  function history() { return LS.get("nec_history", []); }
  function addHistory(r) { var h = history(); h.push(r); LS.set("nec_history", h.slice(-20)); }
  function addStats(list) {
    var st = LS.get("nec_stats", {});
    list.forEach(function (x) { var s = st[x.q.s] || { a: 0, c: 0 }; s.a++; if (x.ok) s.c++; st[x.q.s] = s; });
    LS.set("nec_stats", st);
  }

  /* ---------- router ---------- */
  var cleanup = [];
  function onLeave(fn) { cleanup.push(fn); }
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, "");
    var bits = h.split("?");
    return { parts: bits[0].split("/").filter(Boolean), q: new URLSearchParams(bits[1] || "") };
  }
  function route() {
    cleanup.forEach(function (f) { try { f(); } catch (e) {} }); cleanup = [];
    document.onkeydown = null;
    var r = parseHash(), p = r.parts, view = $("#view");
    view.classList.remove("wide");
    var name = p[0] || "home";
    if (name === "home") home(view);
    else if (name === "syllabus") {
      var d = disc(p[1] || LS.get("nec_disc", "computer")) || NEC.disciplines[0];
      if (p[2] && /^\d+\.\d+$/.test(p[2])) sectionPage(view, d, p[2]);
      else syllabus(view, d, /^u\d+$/.test(p[2] || "") ? p[2].slice(1) : null);
    }
    else if (name === "quiz") quizSetup(view, p[1], p[2], r.q.has("go"));
    else if (name === "mock") { view.classList.add("wide"); mockSetup(view); }
    else home(view);
    renderSide(name, p);
    if (!(name === "syllabus" && p[2] && /^u\d+$/.test(p[2]))) window.scrollTo(0, 0);
    closeMenu();
  }

  /* ---------- sidebar ---------- */
  function renderSide(name, p) {
    var curD = name === "syllabus" ? (p[1] || LS.get("nec_disc", "computer")) : null;
    var navItems = [["", "Home", "home"], ["syllabus", "Syllabus", "syllabus"], ["quiz", "Chapter quiz", "quiz"], ["mock", "Mock test", "mock"]];
    var groups = {}, order = [];
    NEC.disciplines.forEach(function (d) { if (!groups[d.group]) { groups[d.group] = []; order.push(d.group); } groups[d.group].push(d); });
    var tree = order.map(function (g) {
      return '<div class="side-h">' + esc(g) + '</div>' + groups[g].map(function (d) {
        var on = d.id === curD, has = d.units.length > 0;
        var html = '<a class="dlink' + (on ? " on" : "") + (has ? "" : " soon") + '" href="#/syllabus/' + d.id + '">' + esc(d.name) + (has ? "" : "<small>soon</small>") + "</a>";
        if (on && has) {
          html += '<div class="ulist">' + d.units.map(function (u) {
            return '<a href="#/syllabus/' + d.id + '/u' + u.id + '" title="' + esc(u.title) + '">' + u.id + ". " + esc(u.title) + "</a>";
          }).join("") + "</div>";
        }
        return html;
      }).join("");
    }).join("");
    var rec = history().slice(-5).reverse();
    $("#side").innerHTML =
      '<div class="side-top"><a class="brand" href="#/"><span class="logo">N</span><span><b>' + esc(CFG.siteName) + "</b><small>License exam practice</small></span></a>" +
      '<a class="btn red block" href="#/mock">Start mock test</a></div>' +
      '<div class="side-scroll"><nav class="nav" aria-label="Main">' +
      navItems.map(function (n) { return '<a href="#/' + n[0] + '" class="' + (n[2] === name ? "on" : "") + '"' + (n[2] === name ? ' aria-current="page"' : "") + ">" + n[1] + "</a>"; }).join("") +
      "</nav>" + tree +
      (rec.length ? '<div class="side-h">Recent</div><ul class="recent">' + rec.map(function (r) { return "<li><span>" + esc(r.label) + "</span><span>" + r.correct + "/" + r.total + "</span></li>"; }).join("") + "</ul>" : "") +
      '</div><div class="side-f">&copy; ' + YEAR + " <b>" + esc(CFG.owner) + "</b></div>";
  }
  function closeMenu() { $("#side").classList.remove("open"); $("#scrim").classList.remove("open"); $("#menu").setAttribute("aria-expanded", "false"); }
  function openMenu() { $("#side").classList.add("open"); $("#scrim").classList.add("open"); $("#menu").setAttribute("aria-expanded", "true"); }

  /* ---------- home ---------- */
  function home(view) {
    var d = disc("computer"), t = totals(d), st = LS.get("nec_stats", {});
    var h = history().slice().reverse().slice(0, 6);
    view.innerHTML =
      '<section class="hero"><h1>NEC license exam preparation</h1>' +
      '<p class="lead">Computer Engineering: the full ' + t.units + "-chapter syllabus, theory notes and one-mark MCQs for each topic, plus timed mock tests.</p>" +
      '<p class="stats"><b>' + t.units + "</b> chapters, <b>" + t.secs + "</b> topics, <b>" + t.theory + "</b> with theory notes, <b>" + t.mcq + "</b> MCQs so far</p>" +
      '<div class="row"><a class="btn" href="#/syllabus/computer">Open syllabus</a><a class="btn alt" href="#/quiz">Chapter quiz</a><a class="btn red" href="#/mock">Mock test</a></div></section>' +
      '<section class="panel"><h2>Chapters</h2><table class="tbl"><tr><th class="num">No.</th><th>Chapter</th><th>Topics</th><th>Ready to study</th></tr>' +
      d.units.map(function (u) {
        var q = u.sections.reduce(function (n, s) { return n + s.mcq; }, 0), th = u.sections.filter(function (s) { return s.hasTheory; }).length;
        return '<tr><td class="num">' + u.id + '</td><td><a href="#/syllabus/computer/u' + u.id + '">' + esc(u.title) + "</a></td><td>" + u.sections.length + "</td><td>" +
          '<span class="tag">Syllabus</span>' + (th ? '<span class="tag g">Theory ' + th + "/" + u.sections.length + "</span>" : "") + (q ? '<span class="tag g">' + q + " MCQs</span>" : '<span class="tag n">MCQs soon</span>') + "</td></tr>";
      }).join("") + "</table></section>" +
      '<section class="panel"><h2>Your recent results</h2>' + (h.length ?
        '<table class="tbl"><tr><th>Date</th><th>Test</th><th>Score</th></tr>' + h.map(function (r) { return "<tr><td>" + esc(new Date(r.date).toLocaleDateString()) + "</td><td>" + esc(r.label) + "</td><td>" + r.correct + " / " + r.total + " (" + r.pct + "%)</td></tr>"; }).join("") + "</table>" :
        '<p class="hint">No attempts yet. Your quiz and mock results will appear here.</p>') + "</section>";
  }

  /* ---------- syllabus ---------- */
  function secRow(d, u, s) {
    var st = LS.get("nec_stats", {})[s.id];
    return '<div class="sec"><div class="sid">' + s.id + '</div><div><h3><a href="#/syllabus/' + d.id + "/" + s.id + '">' + esc(s.title) + "</a></h3>" +
      '<p class="body">' + esc(s.body) + "</p><div>" +
      (s.hasTheory ? '<span class="tag g">Theory</span>' : '<span class="tag n">Theory soon</span>') +
      (s.mcq ? '<span class="tag g">' + s.mcq + " MCQs</span>" : '<span class="tag n">MCQs soon</span>') +
      (st ? '<span class="tag">' + st.c + "/" + st.a + " correct</span>" : "") + "</div></div>" +
      '<div class="acts"><a class="btn alt sm" href="#/syllabus/' + d.id + "/" + s.id + '">Open</a>' +
      (s.mcq ? '<a class="btn sm" href="#/quiz/' + d.id + "/" + s.id + '?go=1">Quick quiz</a>' : "") + "</div></div>";
  }
  function unitBlocks(d, term, focus) {
    var out = "", any = false;
    d.units.forEach(function (u) {
      var secs = u.sections.filter(function (s) { return !term || (s.title + " " + s.body + " " + u.title).toLowerCase().indexOf(term) > -1; });
      if (!secs.length) return; any = true;
      var open = term || focus === u.id || (!focus && u.id === "1");
      out += '<details class="unit" id="unit-' + u.id + '"' + (open ? " open" : "") + "><summary><span>" + u.id + ". " + esc(u.title) + '</span><span class="sum-meta">' + plural(u.sections.length, "topic") + "</span></summary>" +
        secs.map(function (s) { return secRow(d, u, s); }).join("") + "</details>";
    });
    return any ? out : '<div class="empty">No topic matches "' + esc(term) + '".</div>';
  }
  function syllabus(view, d, focus) {
    LS.set("nec_disc", d.id);
    if (!d.units.length) {
      view.innerHTML = '<h1>' + esc(d.name) + '</h1><div class="empty"><p><b>The syllabus for this discipline has not been added yet.</b></p><p>Computer Engineering is ready. Other disciplines will appear here once their syllabus is added.</p><a class="btn" href="#/syllabus/computer">Open Computer Engineering</a></div>';
      return;
    }
    var t = totals(d);
    view.innerHTML = '<div class="crumbs">Syllabus / ' + esc(d.name) + "</div><h1>" + esc(d.name) + " syllabus</h1>" +
      '<p class="stats"><b>' + t.units + "</b> chapters, <b>" + t.secs + "</b> topics, <b>" + t.theory + "</b> with theory, <b>" + t.mcq + "</b> MCQs</p>" +
      '<p><input id="find" class="search" type="search" placeholder="Search topics, e.g. flip-flop, pointer, SQL" aria-label="Search topics"></p><div id="units">' + unitBlocks(d, "", focus) + "</div>";
    $("#find").oninput = function () { $("#units").innerHTML = unitBlocks(d, this.value.trim().toLowerCase(), null); };
    if (focus) { var el = $("#unit-" + focus); if (el && el.scrollIntoView) setTimeout(function () { el.scrollIntoView({ block: "start" }); }, 30); }
  }

  /* ---------- section page with theory ---------- */
  function renderTheory(blocks) {
    var out = "", inList = false;
    function close() { if (inList) { out += "</ul>"; inList = false; } }
    blocks.forEach(function (b) {
      if (b.t === "li") { if (!inList) { out += "<ul>"; inList = true; } out += "<li>" + b.x + "</li>"; return; }
      close();
      if (b.t === "h") out += "<h3>" + b.x + "</h3>";
      else if (b.t === "sh") out += "<h4>" + b.x + "</h4>";
      else if (b.t === "p") out += "<p>" + b.x + "</p>";
      else if (b.t === "table") out += '<div class="tscroll"><table>' + b.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
      else if (b.t === "img") out += '<figure><img src="' + b.src + '" width="' + b.w + '" height="' + b.h + '" loading="lazy" alt="' + esc(b.cap || "Diagram") + '">' + (b.cap ? "<figcaption>" + esc(b.cap) + "</figcaption>" : "") + "</figure>";
    });
    close();
    return out;
  }
  function loadTheory(sid, cb) {
    if (NEC.theory[sid]) return cb(null, NEC.theory[sid]);
    var sc = document.createElement("script");
    sc.src = "assets/theory/" + sid + ".js";
    sc.onload = function () { cb(null, NEC.theory[sid]); };
    sc.onerror = function () { cb(new Error("load")); };
    document.head.appendChild(sc);
  }
  function sectionPage(view, d, sid) {
    var f = findSec(d, sid);
    if (!f) { view.innerHTML = '<div class="empty">Topic not found. <a href="#/syllabus/' + d.id + '">Back to syllabus</a></div>'; return; }
    var u = f.u, s = f.s, list = allSecs(d), idx = list.map(function (x) { return x.s.id; }).indexOf(sid);
    var prev = list[idx - 1], next = list[idx + 1];
    view.innerHTML =
      '<div class="crumbs"><a href="#/syllabus/' + d.id + '">Syllabus</a> / <a href="#/syllabus/' + d.id + "/u" + u.id + '">Chapter ' + u.id + ". " + esc(u.title) + "</a></div>" +
      "<h1>" + s.id + " " + esc(s.title) + "</h1>" +
      '<div class="syl-box"><b>Official syllabus</b>' + esc(s.body) + "</div>" +
      '<div class="row" style="margin-bottom:22px">' +
      (s.mcq ? '<a class="btn" href="#/quiz/' + d.id + "/" + s.id + '?go=1">Quick quiz (10 questions)</a><a class="btn alt" href="#/quiz/' + d.id + "/" + s.id + '">Choose how many (' + s.mcq + " available)</a>" :
        '<span class="hint">MCQs for this topic will be added soon.</span>') + "</div>" +
      '<div id="theory">' + (s.hasTheory ? '<p class="hint">Loading theory...</p>' : '<div class="empty">Theory notes for this topic have not been added yet.</div>') + "</div>" +
      '<div class="pager"><span>' + (prev ? '<a class="btn alt" href="#/syllabus/' + d.id + "/" + prev.s.id + '">Previous: ' + prev.s.id + "</a>" : "") + "</span><span>" +
      (next ? '<a class="btn alt" href="#/syllabus/' + d.id + "/" + next.s.id + '">Next: ' + next.s.id + "</a>" : "") + "</span></div>";
    if (s.hasTheory) loadTheory(sid, function (err, blocks) {
      var box = $("#theory"); if (!box) return;
      box.innerHTML = err ? '<div class="empty">Could not load the theory. Reload the page and try again.</div>' : '<div class="theory">' + renderTheory(blocks) + "</div>";
    });
  }

  /* ---------- quiz ---------- */
  function quizSetup(view, discId, secId, go) {
    var ds = discsWithQ(); if (!ds.length) { view.innerHTML = '<div class="empty">No questions have been added yet.</div>'; return; }
    var d = disc(discId) && qsOf(discId).length ? disc(discId) : ds[0];
    var sel = { unit: "all", sec: "all", n: 10 };
    if (secId) { var f = findSec(d, secId); if (f) { sel.unit = f.u.id; sel.sec = f.s.id; } }
    if (go && secId) { startQuiz(view, d, sel, 10); return; }
    function pool() {
      return qsOf(d.id).filter(function (q) {
        if (sel.sec !== "all") return q.s === sel.sec;
        if (sel.unit !== "all") return q.s.split(".")[0] === sel.unit;
        return true;
      });
    }
    function draw() {
      var units = d.units.filter(function (u) { return u.sections.some(function (s) { return s.mcq; }); });
      var u = units.filter(function (x) { return x.id === sel.unit; })[0];
      var secs = u ? u.sections.filter(function (s) { return s.mcq; }) : [];
      var avail = pool().length;
      view.innerHTML = "<h1>Chapter quiz</h1><p class=\"lead\">Pick a chapter and topic. You see the right answer and a short explanation after every question.</p>" +
        '<div class="panel"><div class="form">' +
        '<div><label for="qd">Discipline</label><select id="qd">' + ds.map(function (x) { return '<option value="' + x.id + '"' + (x.id === d.id ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select></div>" +
        '<div><label for="qu">Chapter</label><select id="qu"><option value="all">All chapters</option>' + units.map(function (x) { return '<option value="' + x.id + '"' + (x.id === sel.unit ? " selected" : "") + ">" + x.id + ". " + esc(x.title) + "</option>"; }).join("") + "</select></div>" +
        '<div><label for="qs">Topic</label><select id="qs"' + (u ? "" : " disabled") + '><option value="all">All topics in chapter</option>' + secs.map(function (x) { return '<option value="' + x.id + '"' + (x.id === sel.sec ? " selected" : "") + ">" + x.id + " " + esc(x.title) + " (" + x.mcq + ")</option>"; }).join("") + "</select></div>" +
        '<div><label for="qn">Questions</label><select id="qn">' + [10, 20, 30, 50, 100].concat([avail]).filter(function (v, i, a) { return v <= avail && a.indexOf(v) === i; }).map(function (v) { return '<option value="' + v + '"' + (v === sel.n ? " selected" : "") + ">" + (v === avail ? "All " + v : v) + "</option>"; }).join("") + "</select></div></div>" +
        '<p class="hint">' + plural(avail, "question") + " available for this selection.</p><button class=\"btn\" id=\"qgo\"" + (avail ? "" : " disabled") + ">Start quiz</button></div>";
      $("#qd").onchange = function () { d = disc(this.value); sel.unit = "all"; sel.sec = "all"; draw(); };
      $("#qu").onchange = function () { sel.unit = this.value; sel.sec = "all"; draw(); };
      $("#qs").onchange = function () { sel.sec = this.value; draw(); };
      $("#qn").onchange = function () { sel.n = +this.value; };
      $("#qgo").onclick = function () { startQuiz(view, d, sel, Math.min(sel.n, avail)); };
    }
    draw();
  }
  function quizLabel(d, sel) {
    if (sel.sec !== "all") { var f = findSec(d, sel.sec); return "Quiz " + sel.sec + " " + (f ? f.s.title : ""); }
    if (sel.unit !== "all") return "Quiz chapter " + sel.unit;
    return "Quiz: all chapters";
  }
  function startQuiz(view, d, sel, n) {
    var list = qsOf(d.id).filter(function (q) {
      if (sel.sec !== "all") return q.s === sel.sec;
      if (sel.unit !== "all") return q.s.split(".")[0] === sel.unit;
      return true;
    });
    if (!list.length) { view.innerHTML = '<div class="empty">No questions yet for this topic. <a href="#/quiz">Choose another</a></div>'; return; }
    runQuiz(view, shuffle(list).slice(0, n), quizLabel(d, sel), d);
  }
  function optHtml(q, picked, reveal) {
    return q.o.map(function (o, i) {
      var c = "opt";
      if (reveal) { if (i === q.a) c += " ok"; else if (i === picked) c += " bad"; } else if (i === picked) c += " sel";
      return '<button class="' + c + '" data-i="' + i + '"' + (reveal ? " disabled" : "") + '><span class="k">' + L[i] + "</span><span>" + fmt(o) + "</span></button>";
    }).join("");
  }
  function runQuiz(view, list, label, d) {
    var i = 0, score = 0, log = [];
    function show() {
      var q = list[i], picked = null, done = false;
      view.innerHTML = '<div class="qtop"><span>' + esc(label) + "</span><span>Question " + (i + 1) + " of " + list.length + " &middot; Correct " + score + "</span></div>" +
        '<div class="bar"><i style="width:' + (i / list.length * 100) + '%"></i></div><div class="panel"><div class="qtext">' + fmt(q.q) + '</div><div id="opts">' + optHtml(q, null, false) + '</div><div id="fb"></div>' +
        '<div class="row" style="margin-top:14px"><button class="btn alt" id="quit">End quiz</button><button class="btn" id="next" hidden>' + (i === list.length - 1 ? "See result" : "Next question") + "</button></div></div>";
      function pick(k) {
        if (done || k < 0 || k > 3) return;
        done = true; picked = k; var ok = k === q.a; if (ok) score++; log.push({ q: q, picked: k, ok: ok });
        $("#opts").innerHTML = optHtml(q, k, true);
        $("#fb").innerHTML = '<div class="explain"><b>' + (ok ? "Correct." : "Correct answer: " + L[q.a] + ".") + "</b> " + fmt(q.e || "") + "</div>";
        $("#next").hidden = false; $("#next").focus();
      }
      $$("#opts .opt").forEach(function (b) { b.onclick = function () { pick(+b.dataset.i); }; });
      $("#next").onclick = function () { i++; i < list.length ? show() : finish(); };
      $("#quit").onclick = function () { log.length ? finish() : (location.hash = "#/quiz"); };
      document.onkeydown = function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var k = "abcd1234".indexOf(e.key.toLowerCase());
        if (k > -1 && !done) pick(k % 4);
        else if (e.key === "Enter" && done && !$("#next").hidden && document.activeElement.id !== "next") $("#next").click();
      };
    }
    function finish() {
      document.onkeydown = null;
      var total = log.length, pct = total ? Math.round(score / total * 100) : 0;
      addHistory({ date: Date.now(), label: label, correct: score, total: total, pct: pct }); addStats(log);
      renderSide("quiz", ["quiz"]);
      view.innerHTML = "<h1>Quiz finished</h1><p class=\"score\">" + score + " / " + total + '</p><p class="' + (pct >= 50 ? "good" : "poor") + '">' + pct + "% correct</p>" +
        '<div class="row" style="margin:14px 0 22px"><a class="btn" href="#/quiz">New quiz</a><a class="btn alt" href="#/syllabus/' + d.id + '">Back to syllabus</a><a class="btn red" href="#/mock">Mock test</a></div>' +
        "<h2>Review</h2>" + log.map(function (a, n) { return reviewItem(a.q, a.picked, n); }).join("");
    }
    show();
  }
  function reviewItem(q, picked, n) {
    var ok = picked === q.a;
    return '<details class="rv"><summary>' + (n + 1) + ". " + (ok ? "✔ " : "✘ ") + fmt(q.q) + '</summary><div><p>Your answer: <b class="' + (ok ? "good" : "poor") + '">' + (picked == null ? "Not answered" : L[picked] + ". " + fmt(q.o[picked])) + "</b></p><p>Correct answer: <b>" + L[q.a] + ". " + fmt(q.o[q.a]) + "</b></p><p>" + fmt(q.e || "") + "</p></div></details>";
  }

  /* ---------- mock test ---------- */
  function pickMock(all, want) {
    var by = {}; all.forEach(function (q) { (by[q.s] = by[q.s] || []).push(q); });
    var keys = Object.keys(by); keys.forEach(function (k) { by[k] = shuffle(by[k]); });
    var out = [], more = true;
    while (out.length < want && more) {   /* round-robin across topics so every topic is covered */
      more = false;
      shuffle(keys).forEach(function (k) { if (out.length < want && by[k].length) { out.push(by[k].pop()); more = true; } });
    }
    return shuffle(out);
  }
  function mockSetup(view) {
    var ds = discsWithQ(); if (!ds.length) { view.innerHTML = '<div class="empty">No questions have been added yet.</div>'; return; }
    var d = disc(LS.get("nec_disc", "computer")); if (!d || !qsOf(d.id).length) d = ds[0];
    var m = CFG.mock;
    function draw() {
      var avail = qsOf(d.id).length, def = Math.min(m.questions, avail);
      view.innerHTML = "<h1>Full mock test</h1><p class=\"lead\">A timed paper drawn from every topic that has questions. Answers and explanations are shown after you submit.</p>" +
        '<div class="panel"><div class="form"><div><label for="md">Discipline</label><select id="md">' + ds.map(function (x) { return '<option value="' + x.id + '"' + (x.id === d.id ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select></div>" +
        '<div><label for="mn">Number of questions (max ' + avail + ')</label><input id="mn" type="number" min="5" max="' + avail + '" value="' + def + '"></div>' +
        '<div><label for="mt">Time (minutes)</label><input id="mt" type="number" min="5" max="300" value="' + m.minutes + '"></div></div>' +
        '<p class="hint">Each question carries 1 mark' + (m.negative ? ", with " + m.negative + " deducted for a wrong answer" : ", with no negative marking") + ". Questions are spread across all available topics.</p>" +
        '<button class="btn red" id="mgo">Start mock test</button></div>';
      $("#md").onchange = function () { d = disc(this.value); LS.set("nec_disc", d.id); draw(); };
      $("#mgo").onclick = function () {
        var n = Math.max(5, Math.min(avail, +$("#mn").value || def)), mins = Math.max(5, +$("#mt").value || m.minutes);
        runMock(view, d, pickMock(qsOf(d.id), n), mins * 60);
      };
    }
    draw();
  }
  function runMock(view, d, list, secs) {
    var i = 0, left = secs, timer = null, finished = false;
    var ans = list.map(function () { return null; }), flag = list.map(function () { return false; });
    function fmtT(s) { s = Math.max(s, 0); return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s % 3600 / 60)) + ":" + pad(s % 60); }
    function paint() {
      var q = list[i], answered = ans.filter(function (a) { return a !== null; }).length;
      view.innerHTML = '<div class="mock"><div><div class="qtop"><span>Question ' + (i + 1) + " of " + list.length + '</span><span class="timer' + (left < 300 ? " low" : "") + '" id="tm">' + fmtT(left) + "</span></div>" +
        '<div class="bar"><i style="width:' + (answered / list.length * 100) + '%"></i></div><div class="panel"><div class="qtext">' + fmt(q.q) + "</div><div id=\"opts\">" + optHtml(q, ans[i], false) + "</div>" +
        '<div class="row" style="margin-top:12px"><button class="btn alt" id="pv"' + (i === 0 ? " disabled" : "") + '>Previous</button><button class="btn alt" id="fl">' + (flag[i] ? "Remove flag" : "Flag for review") + '</button><button class="btn alt" id="cl">Clear answer</button><button class="btn" id="nx"' + (i === list.length - 1 ? " disabled" : "") + ">Next</button></div></div></div>" +
        '<aside class="mock-side panel"><h3>Question palette</h3><div class="palette">' + list.map(function (_, n) { return '<button data-n="' + n + '" class="' + (flag[n] ? "flag" : ans[n] !== null ? "done" : "") + (n === i ? " cur" : "") + '" aria-label="Question ' + (n + 1) + '">' + (n + 1) + "</button>"; }).join("") + "</div>" +
        '<p class="hint">Blue: answered. Amber: flagged. White: not answered.</p><button class="btn red block" id="sub">Submit test</button></aside></div>';
      $$("#opts .opt").forEach(function (b) { b.onclick = function () { ans[i] = +b.dataset.i; paint(); }; });
      $("#pv").onclick = function () { i--; paint(); }; $("#nx").onclick = function () { i++; paint(); };
      $("#fl").onclick = function () { flag[i] = !flag[i]; paint(); }; $("#cl").onclick = function () { ans[i] = null; paint(); };
      $$(".palette button").forEach(function (b) { b.onclick = function () { i = +b.dataset.n; paint(); }; });
      $("#sub").onclick = function () { var un = ans.filter(function (a) { return a === null; }).length; if (!un || confirm(un + " question(s) are unanswered. Submit anyway?")) finish(); };
      document.onkeydown = function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey || /input|select|textarea/i.test(e.target.tagName)) return;
        var k = "abcd".indexOf(e.key.toLowerCase());
        if (k > -1) { ans[i] = k; paint(); }
        else if (e.key === "ArrowRight" && i < list.length - 1) { i++; paint(); }
        else if (e.key === "ArrowLeft" && i > 0) { i--; paint(); }
      };
    }
    timer = setInterval(function () {
      left--; var t = $("#tm");
      if (t) { t.textContent = fmtT(left); t.classList.toggle("low", left < 300); }
      if (left <= 0 && !finished) { alert("Time is up. Your test will be submitted."); finish(); }
    }, 1000);
    onLeave(function () { clearInterval(timer); });
    function finish() {
      finished = true; clearInterval(timer); document.onkeydown = null;
      var neg = CFG.mock.negative || 0, correct = 0, wrong = 0, by = {}, log = [];
      list.forEach(function (q, n) {
        var b = by[q.s] = by[q.s] || { t: 0, c: 0 }; b.t++;
        if (ans[n] === null) return;
        var ok = ans[n] === q.a; if (ok) { correct++; b.c++; } else wrong++; log.push({ q: q, ok: ok });
      });
      var marks = Math.max(0, correct - wrong * neg), pct = Math.round(correct / list.length * 100);
      addHistory({ date: Date.now(), label: "Mock test", correct: correct, total: list.length, pct: pct }); addStats(log);
      renderSide("mock", ["mock"]);
      view.classList.remove("wide");
      view.innerHTML = "<h1>Mock test result</h1><p class=\"score\">" + correct + " / " + list.length + '</p><p class="' + (pct >= 50 ? "good" : "poor") + '">' + pct + "% correct. Wrong: " + wrong + ". Not answered: " + (list.length - correct - wrong) + "." + (neg ? " Marks after negative marking: " + marks.toFixed(2) + "." : "") + "</p>" +
        '<div class="panel"><h2>Topic-wise result</h2><table class="tbl"><tr><th>Topic</th><th>Correct</th><th>Accuracy</th></tr>' +
        Object.keys(by).sort(function (a, b) { return parseFloat(a) - parseFloat(b); }).map(function (k) { var f = findSec(d, k), p = Math.round(by[k].c / by[k].t * 100); return "<tr><td>" + k + " " + esc(f ? f.s.title : "") + "</td><td>" + by[k].c + " / " + by[k].t + '</td><td class="' + (p >= 50 ? "good" : "poor") + '">' + p + "%</td></tr>"; }).join("") + "</table></div>" +
        '<div class="row" style="margin-bottom:22px"><a class="btn" href="#/mock">New mock test</a><a class="btn alt" href="#/quiz">Practise a topic</a></div><h2>Review</h2>' +
        list.map(function (q, n) { return reviewItem(q, ans[n], n); }).join("");
      window.scrollTo(0, 0);
    }
    paint();
  }

  /* ---------- start ---------- */
  $("#foot").innerHTML = "&copy; " + YEAR + " <b>" + esc(CFG.owner) + "</b>. All rights reserved. Independent practice site, not affiliated with the Nepal Engineering Council. Always confirm the syllabus and rules on official NEC notices.";
  $("#menu").onclick = function () { $("#side").classList.contains("open") ? closeMenu() : openMenu(); };
  $("#scrim").onclick = closeMenu;
  window.addEventListener("hashchange", route);
  route();

  /* ---------- owner link + email (added, no existing code changed) ---------- */
  (function () {
    var SITE = "https://www.bikramchapagain.com.np/";
    var MAIL = "bikram204sharma@gmail.com";

    var st = document.createElement("style");
    st.textContent = ".side-f a,#foot a{color:inherit;text-decoration:underline}.side-f a:hover,#foot a:hover{text-decoration:none}";
    document.head.appendChild(st);

    function enhance(box, label) {
      if (!box || box.querySelector(".owner-extra")) return;
      var b = box.querySelector("b");
      if (b && !b.querySelector("a")) {
        b.innerHTML = '<a href="' + SITE + '" target="_blank" rel="noopener">' + b.innerHTML + "</a>";
      }
      var x = document.createElement("span");
      x.className = "owner-extra";
      x.innerHTML = label + '<a href="mailto:' + MAIL + '">' + MAIL + "</a>";
      box.appendChild(x);
    }

    function run() {
      enhance($(".side-f"), "<br>");
      enhance($("#foot"), " Contact: ");
    }

    run();
    /* the sidebar is re-rendered on every page change, so re-apply when it changes */
    new MutationObserver(run).observe($("#side"), { childList: true, subtree: true });
  })();
})();
/* ---------- link back to the license chooser (added, no existing code changed) ---------- */
(function () {
  var side = document.getElementById("side");
  if (!side) return;
  var st = document.createElement("style");
  st.textContent = ".side-top .back{display:block;margin:-4px 0 12px;font-size:.82rem;color:var(--muted);text-decoration:none}.side-top .back:hover{text-decoration:underline}";
  document.head.appendChild(st);
  function run() {
    var top = side.querySelector(".side-top");
    if (!top || top.querySelector(".back")) return;
    var a = document.createElement("a");
    a.className = "back"; a.href = "../"; a.textContent = "\u2190 All license exams";
    top.insertBefore(a, top.firstChild);
  }
  run();
  new MutationObserver(run).observe(side, { childList: true, subtree: true });
})();

/* ---------- fix: a link to the page you are already on did nothing (added) ---------- */
/* e.g. "New mock test" on the result page points to #/mock, the same hash, so the browser never fires hashchange. */
(function () {
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#/"]') : null;
    if (a && a.getAttribute("href") === location.hash) {
      e.preventDefault();
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  });
})();
