/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = ["A", "B", "C", "D", "E"];
const pad = (n) => String(n).padStart(2, "0");

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Could not load " + url);
  return r.json();
}
const getConfig = () => getJSON("/data/config.json");
const getDisciplines = () => getJSON("/data/disciplines.json");
async function getQuestions(id) { try { return await getJSON(`/data/questions/${id}.json`); } catch { return []; } }

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

/* ---------- shared page shell ---------- */
function shell(active, cfg) {
  const nav = [["/", "Home", "home"], ["/syllabus", "Syllabus", "syllabus"], ["/practice", "Chapter quiz", "practice"], ["/mock", "Mock test", "mock"]];
  $("#top").innerHTML = `
    <div class="strip"><div class="wrap"><span>Free preparation for the Nepal Engineering Council license exam</span><span>Unofficial study site</span></div></div>
    <header class="hdr"><div class="wrap">
      <a class="brand" href="/"><span class="logo">N</span><span><b>${esc(cfg.siteName)}</b><small>License exam practice and syllabus</small></span></a>
      <nav aria-label="Main">${nav.map(([h, t, k]) => `<a href="${h}" class="${k === active ? "on" : ""}">${t}</a>`).join("")}</nav>
    </div></header>`;
  $("#bottom").innerHTML = `<div class="foot"><div class="wrap">This is an independent practice site and is not affiliated with the Nepal Engineering Council. Always confirm the syllabus and exam rules on the official NEC notices.</div></div>`;
}

function sideNotices(cfg) {
  return `<aside class="side">
    <div class="panel"><h3>Notices</h3><ul>${cfg.notices.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>
    <div class="panel"><h3>Quick links</h3><div class="links">
      <a href="/syllabus">Read the syllabus</a><a href="/practice">Practice by chapter</a><a href="/mock">Take a full mock test</a></div></div>
  </aside>`;
}

function discOptions(discs, selected) {
  return discs.map((d) => `<option value="${d.id}" ${d.id === selected ? "selected" : ""}>${esc(d.name)}</option>`).join("");
}

function renderQuestionBody(q, state) {
  // state: {picked, reveal}
  return `<div class="qtext">${esc(q.q)}</div>` + q.options.map((o, i) => {
    let cls = "opt";
    if (state.reveal) { if (i === q.answer) cls += " ok"; else if (i === state.picked) cls += " bad"; }
    else if (i === state.picked) cls += " sel";
    return `<button class="${cls}" data-i="${i}" ${state.reveal ? "disabled" : ""}><span class="k">${L[i]}</span><span>${esc(o)}</span></button>`;
  }).join("");
}
