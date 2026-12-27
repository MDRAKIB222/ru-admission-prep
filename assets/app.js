"use strict";
/* RU A Unit Prep — phone-first static app. Progress in localStorage. */
var LS_KEY = "ruPrep.v1";
var state = {
  setsIndex: null, topicMap: null, setCache: {},
  view: "home", attempt: null, drill: null, lastResult: null, reviewAttempt: null, errFilter: "all", errSection: "all"
};
var SECTION_LABELS = { bangla: "Bangla", english: "English", gk: "GK" };
var LETTERS = ["A", "B", "C", "D"];

function $(sel) { return document.querySelector(sel); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function loadStore() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) { var p = JSON.parse(raw); if (p && p.attempts) return p; }
  } catch (e) { /* ignore */ }
  return { attempts: [], errors: {}, questions: {} };
}
function saveStore(store) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch (e) { /* storage full/blocked */ }
  updateErrBadge(store);
}
function updateErrBadge(store) {
  var n = Object.keys((store || loadStore()).errors).length;
  var b = $("#errBadge");
  b.textContent = n; b.hidden = n === 0;
}
function fetchJSON(path) {
  return fetch(path).then(function (r) {
    if (!r.ok) throw new Error("Failed to load " + path + " (" + r.status + ")");
    return r.json();
  });
}
function loadSet(meta) {
  if (state.setCache[meta.id]) return Promise.resolve(state.setCache[meta.id]);
  return fetchJSON(meta.file).then(function (data) {
    state.setCache[meta.id] = data;
    // remember question content for error notebook / stats
    var store = loadStore();
    data.questions.forEach(function (q) { store.questions[q.id] = q; });
    saveStore(store);
    return data;
  });
}
function availableQuestions() {
  return state.setsIndex.sets.filter(function (s) { return s.status === "available"; })
    .reduce(function (a, s) { return a + s.questionCount; }, 0);
}
function attemptedQuestionCount(store) {
  var seen = {};
  store.attempts.forEach(function (a) {
    (a.perQuestion || []).forEach(function (p) { seen[p.id] = true; });
  });
  return Object.keys(seen).length;
}
function setView(view) {
  state.view = view;
  document.querySelectorAll(".tab").forEach(function (t) {
    t.classList.toggle("active", t.dataset.view === view);
  });
  stopTimers();
  render();
}
function stopTimers() {
  if (state.attempt && state.attempt.timerId) clearInterval(state.attempt.timerId);
  if (state.drill && state.drill.timerId) clearInterval(state.drill.timerId);
}
function render() {
  var app = $("#app");
  if (state.view === "home") renderHome(app);
  else if (state.view === "sets") renderSets(app);
  else if (state.view === "attempt") renderAttempt(app);
  else if (state.view === "result") renderResult(app);
  else if (state.view === "errors") renderErrors(app);
  else if (state.view === "chapter") renderChapterView(app);
  else if (state.view === "reviewAttempt") renderReviewAttempt(app);
  else if (state.view === "drill") renderDrill(app);
  else if (state.view === "stats") renderStats(app);
  else if (state.view === "topics") renderTopics(app);
  else if (state.view === "law") renderLaw(app);
  window.scrollTo(0, 0);
}

/* ---------------- Error Chapter (ভুলের অধ্যায়) ----------------
   Permanent home for mock errors: reads the active error notebook, so new
   wrong/skip from any set appears automatically and cleared errors leave. */
function ensureAllQuestions() {
  var metas = state.setsIndex.sets.filter(function (s) { return s.status === "available"; });
  return Promise.all(metas.map(loadSet));
}
function renderChapterView(app) {
  if (!window.RUChapter) { app.innerHTML = '<div class="card"><p class="muted">Chapter load hoy ni.</p></div>'; return; }
  window.RUChapter.renderChapter(app, {
    esc: esc, loadStore: loadStore, ensureQuestions: ensureAllQuestions
  });
}

/* ---------------- Home ---------------- */
function renderHome(app) {
  var store = loadStore();
  var exam = new Date(state.setsIndex.examDate);
  var days = Math.ceil((exam - Date.now()) / 86400000);
  var done = attemptedQuestionCount(store);
  var target = state.setsIndex.targetQuestions;
  var pct = Math.min(100, Math.round(done / target * 1000) / 10);
  var last = store.attempts[store.attempts.length - 1];
  var topics = RU.topicStats(store.attempts);
  var weak = topics.filter(function (t) { return t.weak; }).slice(0, 5);
  var errCount = Object.keys(store.errors).length;
  var avail = availableQuestions();
  var mockReady = avail >= 80;
  app.innerHTML =
    '<div class="card"><div class="muted">RU A Unit exam — 20 February 2027</div>' +
    '<div class="big">' + (days > 0 ? days + " din baki" : "Exam day!") + '</div>' +
    '<div>Target: <strong>Top 1,500 — Law route</strong> 💪</div>' +
    '<div class="muted">Law call: Bangla ar English — duita section ei kompokkhe 45% (35 er moddhe 15.75) lagbe, tarpor total score e first 1,500.</div></div>' +
    '<div class="grid2">' +
    '<div class="stat"><div class="num">' + done + " / " + target + '</div><div class="lbl">questions practiced</div>' +
    '<div class="progress"><div style="width:' + pct + '%"></div></div><div class="lbl">' + pct + '%</div></div>' +
    '<div class="stat"><div class="num">' + (last ? last.total.marks + " / " + last.total.maxMarks : "—") + '</div>' +
    '<div class="lbl">last score' + (last ? " (" + esc(last.title) + ")" : " — ekhono kono set dao ni") + '</div>' +
    (last ? '<div class="lbl">✔ ' + last.total.correct + " · ✘ " + last.total.wrong + " · skip " + last.total.skipped + "</div>" : "") + "</div></div>" +
    '<div class="card"><h2>Ajker kaj</h2>' +
    '<button class="btn" id="goSets">Set practice koro →</button>' +
    '<button class="btn secondary" id="goChapter">📖 ভুলের অধ্যায় পড়ো (' + errCount + "টা ভুল সাজানো আছে)</button>" +
    '<button class="btn secondary" id="goErrors" ' + (errCount ? "" : "disabled") + ">Error notebook retry (" + errCount + ")</button>" +
    '<button class="btn secondary" id="goMock" ' + (mockReady ? "" : "disabled") + ">Full mock — 80 questions / 60 min" +
    (mockReady ? "" : " 🔒 (" + avail + "/80 questions ready, aro set ashle unlock hobe)") + "</button>" +
    '<p class="muted">Mock target: 68–72 marks, Bangla+English protteke 22+, wrong ≤8. Eta training target, guarantee na — official cutoff RU publish kore na.</p></div>' +
    '<div class="card"><h2>Weak topics</h2>' +
    (weak.length ? "<ul class='tight'>" + weak.map(function (t) {
      return "<li><strong>" + esc(t.topic) + "</strong> (" + SECTION_LABELS[t.section] + ") — " + t.accuracy + "% (" + t.correct + "/" + t.attempted + ")</li>";
    }).join("") + "</ul>"
      : '<p class="muted">Ekhono data nai. Ekta set dile ekhane durbol topic dekhabe (60% er niche accuracy).</p>') +
    "</div>";
  $("#goSets").onclick = function () { setView("sets"); };
  var ge = $("#goErrors"); if (ge) ge.onclick = function () { setView("errors"); };
  var gc = $("#goChapter"); if (gc) gc.onclick = function () { setView("chapter"); };
  var gm = $("#goMock"); if (gm && mockReady) gm.onclick = startMock;
}

/* ---------------- Sets list ---------------- */
function renderSets(app) {
  var store = loadStore();
  var html = '<div class="card"><h2>Question sets</h2><p class="muted">Proti set timed: 45 second / question. +1.25 correct, −0.25 wrong, skip 0. 2 ta option bad dite na parle skip koro.</p></div>';
  state.setsIndex.sets.forEach(function (meta) {
    var attempts = store.attempts.filter(function (a) { return a.setId === meta.id; });
    var best = attempts.length ? Math.max.apply(null, attempts.map(function (a) { return a.total.marks; })) : null;
    html += '<div class="card"><div class="setrow"><div><strong>' + esc(meta.title) + "</strong><br>" +
      '<span class="muted">' + meta.questionCount + " questions · " + Math.round(meta.questionCount * 45 / 60) + " min</span>" +
      (best !== null ? '<br><span class="pill">Best: ' + best + "</span> " + '<span class="muted">' + attempts.length + " attempt</span>" : "") +
      '</div><button class="btn" style="width:auto;margin:0" data-start="' + meta.id + '">Start</button></div></div>';
  });
  var planned = (state.setsIndex.plannedSets || 60) - state.setsIndex.sets.length;
  if (planned > 0) {
    html += '<div class="card"><div class="setrow"><div><strong>Set 002 – Set ' +
      String(state.setsIndex.plannedSets).padStart(3, "0") + '</strong><br><span class="muted">Protidin notun set asbe — total target 4,000 questions</span></div>' +
      '<span class="pill warn">Coming</span></div></div>';
  }
  app.innerHTML = html;
  app.querySelectorAll("[data-start]").forEach(function (btn) {
    btn.onclick = function () {
      var meta = state.setsIndex.sets.filter(function (s) { return s.id === btn.dataset.start; })[0];
      loadSet(meta).then(function (data) { startAttempt(data, meta.title, meta.id); })
        .catch(function (e) { alert(e.message); });
    };
  });
}

/* ---------------- Attempt ---------------- */
function startAttempt(data, title, setId) {
  var secs = data.questions.length * (data.secondsPerQuestion || 45);
  state.attempt = {
    title: title, setId: setId, questions: data.questions,
    answers: {}, flagged: {}, index: 0,
    secondsLeft: secs, totalSeconds: secs, timerId: null, submitted: false
  };
  state.view = "attempt";
  document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
  render();
  state.attempt.timerId = setInterval(function () {
    var a = state.attempt;
    if (!a || a.submitted) return;
    a.secondsLeft -= 1;
    var el = $("#timer");
    if (el) {
      el.textContent = "⏱ " + RU.formatTime(a.secondsLeft);
      el.classList.toggle("low", a.secondsLeft <= 60);
    }
    if (a.secondsLeft <= 0) submitAttempt(true);
  }, 1000);
}
function startMock() {
  // Ready in code: needs 28/28/24 per section from available sets.
  var metas = state.setsIndex.sets.filter(function (s) { return s.status === "available"; });
  Promise.all(metas.map(loadSet)).then(function (datas) {
    var pool = { bangla: [], english: [], gk: [] };
    datas.forEach(function (d) { d.questions.forEach(function (q) { pool[q.section].push(q); }); });
    var need = { bangla: 28, english: 28, gk: 24 };
    var qs = [];
    Object.keys(need).forEach(function (sec) {
      var arr = pool[sec].slice();
      for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      qs = qs.concat(arr.slice(0, need[sec]));
    });
    if (qs.length < 80) { alert("Mock er jonno ekhono porjapto question nai."); return; }
    startAttempt({ questions: qs, secondsPerQuestion: 45 }, "Full Mock (80)", "mock");
  }).catch(function (e) { alert(e.message); });
}
function answeredCount(a) { return Object.keys(a.answers).filter(function (k) { return a.answers[k] != null; }).length; }
function renderAttempt(app) {
  var a = state.attempt;
  if (!a) { setView("sets"); return; }
  var q = a.questions[a.index];
  var picked = a.answers[q.id];
  var html = '<div class="card"><div class="qmeta"><span>' + esc(a.title) + " · Question " + (a.index + 1) + "/" + a.questions.length + "</span>" +
    '<span class="timer' + (a.secondsLeft <= 60 ? " low" : "") + '" id="timer">⏱ ' + RU.formatTime(a.secondsLeft) + "</span></div>" +
    '<div class="progress"><div style="width:' + Math.round(answeredCount(a) / a.questions.length * 100) + '%"></div></div>' +
    '<div class="qmeta"><span>' + SECTION_LABELS[q.section] + " · " + esc(q.topic) + "</span><span>Answered " + answeredCount(a) + "/" + a.questions.length + "</span></div>" +
    '<div class="qtext">' + esc(q.question) + "</div>";
  q.options.forEach(function (opt, i) {
    html += '<button class="opt' + (picked === i ? " selected" : "") + '" data-opt="' + i + '"><span class="letter">' + LETTERS[i] + ".</span>" + esc(opt) + "</button>";
  });
  html += '<div class="btnrow"><button class="btn secondary" id="prevQ" ' + (a.index === 0 ? "disabled" : "") + ">← Prev</button>" +
    '<button class="btn secondary" id="flagQ">' + (a.flagged[q.id] ? "⚑ Flagged" : "⚑ Flag") + "</button>" +
    '<button class="btn secondary" id="skipQ">Skip</button>' +
    '<button class="btn" id="nextQ">' + (a.index === a.questions.length - 1 ? "Last" : "Next →") + "</button></div>" +
    '<h3>Navigator</h3><div class="navgrid">' +
    a.questions.map(function (qq, i) {
      var cls = "navcell" + (a.answers[qq.id] != null ? " answered" : "") + (i === a.index ? " current" : "") + (a.flagged[qq.id] ? " flagged" : "");
      return '<button class="' + cls + '" data-nav="' + i + '">' + (i + 1) + "</button>";
    }).join("") + "</div>" +
    '<button class="btn danger" id="submitBtn">Submit</button>' +
    '<button class="btn secondary" id="quitBtn">Quit (progress save hobe na)</button></div>';
  app.innerHTML = html;
  app.querySelectorAll("[data-opt]").forEach(function (btn) {
    btn.onclick = function () {
      var i = Number(btn.dataset.opt);
      a.answers[q.id] = (a.answers[q.id] === i) ? null : i; // tap again to clear
      renderAttempt(app);
    };
  });
  app.querySelectorAll("[data-nav]").forEach(function (btn) {
    btn.onclick = function () { a.index = Number(btn.dataset.nav); renderAttempt(app); };
  });
  $("#prevQ").onclick = function () { if (a.index > 0) { a.index--; renderAttempt(app); } };
  $("#nextQ").onclick = function () { if (a.index < a.questions.length - 1) { a.index++; renderAttempt(app); } };
  $("#skipQ").onclick = function () {
    a.answers[q.id] = null;
    if (a.index < a.questions.length - 1) a.index++;
    renderAttempt(app);
  };
  $("#flagQ").onclick = function () { a.flagged[q.id] = !a.flagged[q.id]; renderAttempt(app); };
  $("#quitBtn").onclick = function () {
    if (confirm("Quit korba? Ei attempt er progress save hobe na.")) { stopTimers(); state.attempt = null; setView("sets"); }
  };
  $("#submitBtn").onclick = function () {
    var un = a.questions.length - answeredCount(a);
    if (un > 0 && !confirm(un + " ta question baki ache (skip hobe, 0 marks). Submit korba?")) return;
    submitAttempt(false);
  };
}
function submitAttempt(timeUp) {
  var a = state.attempt;
  if (!a || a.submitted) return;
  a.submitted = true;
  stopTimers();
  var result = RU.scoreAttempt(a.questions, a.answers);
  var store = loadStore();
  var record = {
    setId: a.setId, title: a.title, at: new Date().toISOString(),
    timeUsedSec: a.totalSeconds - Math.max(0, a.secondsLeft), timeUp: !!timeUp,
    total: result.total, sections: result.sections, perQuestion: result.perQuestion,
    answers: a.answers
  };
  store.attempts.push(record);
  // error notebook: wrong + skipped enter; correct in a set does not clear (drill clears)
  result.perQuestion.forEach(function (p) {
    if (p.status !== "correct") {
      var prev = store.errors[p.id];
      store.errors[p.id] = {
        streak: 0, stage: prev ? prev.stage : 0,
        due: prev ? prev.due : Date.now(),
        lastStatus: p.status, addedAt: prev ? prev.addedAt : Date.now()
      };
    }
  });
  a.questions.forEach(function (q) { store.questions[q.id] = q; });
  saveStore(store);
  state.lastResult = { record: record, questions: a.questions };
  state.attempt = null;
  state.view = "result";
  render();
}

/* ---------------- Result / review ---------------- */
function sectionRows(sections) {
  return ["bangla", "english", "gk"].filter(function (s) { return sections[s]; }).map(function (s) {
    var x = sections[s];
    var floorNote = (s === "bangla" || s === "english")
      ? (x.floorPassed
        ? ' <span class="pill">Law floor ✔ (' + x.floorMarks + "+)</span>"
        : ' <span class="pill danger">Law floor ✘ (lagbe ' + x.floorMarks + ")</span>")
      : "";
    return "<tr><td><strong>" + SECTION_LABELS[s] + "</strong>" + floorNote + "</td><td>" + x.marks + " / " + x.maxMarks +
      "</td><td>" + x.pct + "%</td><td>✔" + x.correct + " ✘" + x.wrong + " skip " + x.skipped + "</td></tr>";
  }).join("");
}
function reviewHTML(questions, perQuestion, answers, onlyBad) {
  var byId = {};
  perQuestion.forEach(function (p) { byId[p.id] = p; });
  return questions.filter(function (q) { return !onlyBad || byId[q.id].status !== "correct"; }).map(function (q) {
    var p = byId[q.id];
    var badge = p.status === "correct" ? '<span class="pill">✔ Correct +' + p.marks + "</span>"
      : p.status === "wrong" ? '<span class="pill danger">✘ Wrong ' + p.marks + "</span>"
      : '<span class="pill warn">Skip 0</span>';
    var opts = q.options.map(function (opt, i) {
      var cls = "opt" + (i === q.answer ? " correct" : (p.picked === i ? " wrongpick" : ""));
      return '<div class="' + cls + '"><span class="letter">' + LETTERS[i] + ".</span>" + esc(opt) +
        (i === q.answer ? " ✔" : (p.picked === i ? " (tomar answer)" : "")) + "</div>";
    }).join("");
    return '<div class="review-q"><div class="qmeta"><span>' + SECTION_LABELS[q.section] + " · " + esc(q.topic) + "</span>" + badge + "</div>" +
      '<div class="qtext" style="font-size:18px">' + esc(q.question) + "</div>" + opts +
      '<div class="rule">💡 ' + esc(q.explanation) + "</div></div>";
  }).join("");
}
function renderResult(app) {
  var r = state.lastResult;
  if (!r) { setView("home"); return; }
  var rec = r.record, t = rec.total;
  var wrongWarn = t.wrong > 8
    ? '<p><span class="pill danger">Wrong ' + t.wrong + " — beshi!</span> Full mock e target wrong ≤8. Na janle skip, andaje dagano na.</p>"
    : '<p><span class="pill">Wrong ' + t.wrong + "</span> Full mock target: wrong ≤8.</p>";
  app.innerHTML =
    '<div class="card"><div class="muted">' + esc(rec.title) + (rec.timeUp ? " · time up!" : "") + "</div>" +
    '<div class="big">' + t.marks + " / " + t.maxMarks + '</div>' +
    "<p>✔ Correct " + t.correct + " · ✘ Wrong " + t.wrong + " · Skip " + t.skipped + " · " + t.pct + "%</p>" + wrongWarn +
    "<table><tr><th>Section</th><th>Marks</th><th>%</th><th>Detail</th></tr>" + sectionRows(rec.sections) + "</table>" +
    '<p class="muted">Law floor: Bangla ar English e kompokkhe 45% lagbe. Ekhane set er section size onujayi hisab kora.</p>' +
    '<button class="btn" id="toErrors">Error notebook e retry koro</button>' +
    '<button class="btn secondary" id="toHome">Home</button></div>' +
    '<div class="card"><h2>Review — wrong + skipped</h2><div id="reviewBad">' +
    reviewHTML(r.questions, rec.perQuestion, rec.answers, true) + "</div>" +
    '<button class="btn secondary" id="showAll">Correct gulao dekho</button><div id="reviewAll"></div></div>';
  $("#toErrors").onclick = function () { setView("errors"); };
  $("#toHome").onclick = function () { setView("home"); };
  $("#showAll").onclick = function () {
    $("#reviewAll").innerHTML = "<h3>Correct</h3>" + reviewHTML(r.questions, rec.perQuestion, rec.answers, false)
      .split('<div class="review-q">').filter(function (chunk) { return chunk.indexOf("✔ Correct") !== -1; })
      .join('<div class="review-q">');
    $("#showAll").hidden = true;
  };
}


/* Wrong-answer reading: latest status per question across attempts */
function latestBadQuestions(store) {
  var latest = {};
  store.attempts.forEach(function (a) {
    (a.perQuestion || []).forEach(function (p) {
      latest[p.id] = { status: p.status, picked: p.picked, setTitle: a.title, at: a.at };
    });
  });
  return Object.keys(latest).filter(function (id) {
    return latest[id].status !== "correct" && store.questions[id];
  }).map(function (id) {
    return { q: store.questions[id], info: latest[id] };
  }).sort(function (x, y) {
    var order = { bangla: 0, english: 1, gk: 2 };
    if (order[x.q.section] !== order[y.q.section]) return order[x.q.section] - order[y.q.section];
    if (x.q.topic !== y.q.topic) return x.q.topic < y.q.topic ? -1 : 1;
    return x.q.id < y.q.id ? -1 : 1;
  });
}
function badCardHTML(item) {
  var q = item.q, info = item.info;
  var badge = info.status === "wrong"
    ? '<span class="pill danger">✘ Wrong −0.25</span>'
    : '<span class="pill warn">Skip 0</span>';
  var opts = q.options.map(function (opt, i) {
    var cls = "opt" + (i === q.answer ? " correct" : (info.picked === i ? " wrongpick" : ""));
    var tag = i === q.answer ? " ✔ sothik" : (info.picked === i ? " (tomar answer)" : "");
    return '<div class="' + cls + '"><span class="letter">' + LETTERS[i] + ".</span>" + esc(opt) + tag + "</div>";
  }).join("");
  return '<div class="review-q"><div class="qmeta"><span>' + SECTION_LABELS[q.section] + " · " + esc(q.topic) +
    ' <span class="muted">(' + esc(info.setTitle) + ")</span></span>" + badge + "</div>" +
    '<div class="qtext" style="font-size:18px">' + esc(q.question) + "</div>" + opts +
    '<div class="rule">💡 <strong>Mone rakho:</strong> ' + esc(q.explanation) + "</div></div>";
}
function renderReviewAttempt(app) {
  var rec = state.reviewAttempt;
  if (!rec) { setView("stats"); return; }
  var store = loadStore();
  var qs = (rec.perQuestion || []).map(function (p) { return store.questions[p.id]; }).filter(Boolean);
  var missing = (rec.perQuestion || []).length - qs.length;
  app.innerHTML =
    '<div class="card"><div class="muted">' + esc(rec.title) + " · " + new Date(rec.at).toLocaleString() + "</div>" +
    '<div class="big">' + rec.total.marks + " / " + rec.total.maxMarks + "</div>" +
    "<p>✔ Correct " + rec.total.correct + " · ✘ Wrong " + rec.total.wrong + " · Skip " + rec.total.skipped + "</p>" +
    '<button class="btn secondary" id="backStats">← Stats</button>' +
    '<button class="btn secondary" id="backErrors">Error notebook</button></div>' +
    '<div class="card"><h2>Wrong + skipped — details shoho poro</h2>' +
    (missing ? '<p class="muted">' + missing + ' ta question er data ei browser e nai. Set ta ekbar khulle data ashbe.</p>' : "") +
    (rec.total.wrong + rec.total.skipped === 0 ? '<p>🎉 Ei attempt e wrong/skip nai.</p>' :
      reviewHTML(qs, rec.perQuestion, rec.answers, true)) + "</div>" +
    '<div class="card"><h2>Correct gula</h2><button class="btn secondary" id="showAllRev">Correct answer gulao dekho</button><div id="revAll"></div></div>';
  $("#backStats").onclick = function () { setView("stats"); };
  $("#backErrors").onclick = function () { setView("errors"); };
  $("#showAllRev").onclick = function () {
    var byId = {};
    rec.perQuestion.forEach(function (p) { byId[p.id] = p; });
    var correctQs = qs.filter(function (q) { return byId[q.id].status === "correct"; });
    $("#revAll").innerHTML = correctQs.length ? reviewHTML(correctQs, rec.perQuestion, rec.answers, false) : '<p class="muted">Correct nai.</p>';
    $("#showAllRev").hidden = true;
  };
}

/* ---------------- Error notebook + drill ---------------- */
function renderErrors(app) {
  var store = loadStore();
  var ids = Object.keys(store.errors);
  var now = Date.now();
  var due = ids.filter(function (id) { return store.errors[id].due <= now; });
  var html = '<div class="card"><h2>Error notebook</h2>' +
    "<p>Bhul ar skip kora question ekhane joma hoy. <strong>Duibar porpor thik</strong> (time er moddhe) korle error clear hobe.</p>" +
    "<p>Total error: <strong>" + ids.length + "</strong> · Ajke due: <strong>" + due.length + "</strong></p>" +
    '<button class="btn" id="drillDue" ' + (due.length ? "" : "disabled") + ">Retry due errors (" + due.length + ")</button>" +
    '<button class="btn secondary" id="drillAll" ' + (ids.length ? "" : "disabled") + ">Retry all errors (" + ids.length + ")</button>" +
    '<button class="btn secondary" id="goChapter2">📖 ভুলের অধ্যায় — নিয়ম বুঝে পড়ো</button></div>';
  var bad = latestBadQuestions(store);
  var filtered = bad.filter(function (item) {
    if (state.errFilter !== "all" && item.info.status !== state.errFilter) return false;
    if (state.errSection !== "all" && item.q.section !== state.errSection) return false;
    return true;
  });
  var wrongN = bad.filter(function (i) { return i.info.status === "wrong"; }).length;
  var skipN = bad.length - wrongN;
  function chip(label, active, attr, val) {
    return '<button class="chip' + (active ? " active" : "") + '" data-' + attr + '="' + val + '">' + label + "</button>";
  }
  html += '<div class="card"><h2>Wrong answers poro 📖</h2>' +
    '<p class="muted">Prottek vul/skip question ekhane details shoho ache — tomar answer, sothik answer, ar mone rakhar rule. Section ar topic onujayi sajano. Pore retry koro.</p>' +
    "<p><strong>" + bad.length + "</strong> ta porar moto ache (✘ " + wrongN + " wrong · skip " + skipN + ")</p>" +
    '<div class="chips">' +
      chip("Shob (" + bad.length + ")", state.errFilter === "all", "errfilter", "all") +
      chip("✘ Wrong (" + wrongN + ")", state.errFilter === "wrong", "errfilter", "wrong") +
      chip("Skip (" + skipN + ")", state.errFilter === "skipped", "errfilter", "skipped") +
    "</div>" +
    '<div class="chips">' +
      chip("Shob section", state.errSection === "all", "errsection", "all") +
      chip("Bangla", state.errSection === "bangla", "errsection", "bangla") +
      chip("English", state.errSection === "english", "errsection", "english") +
      chip("GK", state.errSection === "gk", "errsection", "gk") +
    "</div>" +
    (filtered.length ? filtered.map(badCardHTML).join("") :
      '<p class="muted">' + (bad.length ? "Ei filter e kichu nai." : "Ekhono wrong/skip nai. Set dile ekhane ashbe.") + "</p>") +
    "</div>";
  if (ids.length) {
    html += '<div class="card"><h3>Retry list</h3><table><tr><th>Topic</th><th>Status</th><th>Streak</th><th>Next review</th></tr>' +
      ids.map(function (id) {
        var q = store.questions[id], e = store.errors[id];
        if (!q) return "";
        return "<tr><td>" + esc(q.topic) + ' <span class="muted">(' + SECTION_LABELS[q.section] + ")</span></td><td>" +
          esc(e.lastStatus || "wrong") + "</td><td>" + (e.streak || 0) + "/2</td><td>" +
          (e.due <= now ? "ajke" : new Date(e.due).toLocaleDateString()) + "</td></tr>";
      }).join("") + "</table></div>";
  } else {
    html += '<div class="card"><p class="muted">Error nai. Set practice korle bhul gula ekhane ashbe.</p></div>';
  }
  app.innerHTML = html;
  var dd = $("#drillDue"), da = $("#drillAll");
  if (dd) dd.onclick = function () { startDrill(due); };
  if (da) da.onclick = function () { startDrill(ids); };
  var gc2 = $("#goChapter2"); if (gc2) gc2.onclick = function () { setView("chapter"); };
  app.querySelectorAll("[data-errfilter]").forEach(function (b) {
    b.onclick = function () { state.errFilter = b.dataset.errfilter; renderErrors(app); };
  });
  app.querySelectorAll("[data-errsection]").forEach(function (b) {
    b.onclick = function () { state.errSection = b.dataset.errsection; renderErrors(app); };
  });
}
function startDrill(ids) {
  var store = loadStore();
  var qs = ids.map(function (id) { return store.questions[id]; }).filter(Boolean);
  if (!qs.length) { alert("Question data pawa jay ni. Set ta abar khulo."); return; }
  state.drill = { questions: qs, index: 0, picked: null, checked: false, secondsLeft: 45, timerId: null, cleared: 0, done: 0 };
  state.view = "drill";
  render();
  startDrillTimer();
}
function startDrillTimer() {
  var d = state.drill;
  if (!d) return;
  if (d.timerId) clearInterval(d.timerId);
  d.secondsLeft = 45;
  d.timerId = setInterval(function () {
    if (!state.drill || state.drill.checked) return;
    state.drill.secondsLeft -= 1;
    var el = $("#drillTimer");
    if (el) { el.textContent = "⏱ " + RU.formatTime(state.drill.secondsLeft); el.classList.toggle("low", state.drill.secondsLeft <= 10); }
    if (state.drill.secondsLeft <= 0) checkDrill(null); // timeout = wrong
  }, 1000);
}
function checkDrill(picked) {
  var d = state.drill;
  if (!d || d.checked) return;
  d.checked = true; d.picked = picked; d.done += 1;
  var q = d.questions[d.index];
  var correct = picked === q.answer;
  var store = loadStore();
  var next = RU.nextErrorState(store.errors[q.id], correct, Date.now());
  if (next === null) { delete store.errors[q.id]; d.cleared += 1; }
  else { next.lastStatus = correct ? "retry-correct" : (picked === null ? "timeout" : "wrong"); next.addedAt = (store.errors[q.id] || {}).addedAt || Date.now(); store.errors[q.id] = next; }
  saveStore(store);
  renderDrill($("#app"));
}
function renderDrill(app) {
  var d = state.drill;
  if (!d) { setView("errors"); return; }
  if (d.index >= d.questions.length) {
    stopTimers();
    app.innerHTML = '<div class="card"><h2>Drill shesh 🎉</h2><p>' + d.done + " ta retry, " + d.cleared + " ta error clear.</p>" +
      '<button class="btn" id="backErr">Error notebook</button><button class="btn secondary" id="backHome">Home</button></div>';
    $("#backErr").onclick = function () { state.drill = null; setView("errors"); };
    $("#backHome").onclick = function () { state.drill = null; setView("home"); };
    return;
  }
  var q = d.questions[d.index];
  var store = loadStore();
  var entry = store.errors[q.id];
  var html = '<div class="card"><div class="qmeta"><span>Error retry ' + (d.index + 1) + "/" + d.questions.length + "</span>" +
    '<span class="timer" id="drillTimer">⏱ ' + RU.formatTime(d.secondsLeft) + "</span></div>" +
    '<div class="qmeta"><span>' + SECTION_LABELS[q.section] + " · " + esc(q.topic) + "</span><span>Streak: " + ((entry && entry.streak) || 0) + "/2</span></div>" +
    '<div class="qtext">' + esc(q.question) + "</div>";
  q.options.forEach(function (opt, i) {
    var cls = "opt";
    if (d.checked) cls += i === q.answer ? " correct" : (d.picked === i ? " wrongpick" : "");
    html += '<button class="' + cls + '" data-opt="' + i + '" ' + (d.checked ? "disabled" : "") + '><span class="letter">' + LETTERS[i] + ".</span>" + esc(opt) + "</button>";
  });
  if (d.checked) {
    var ok = d.picked === q.answer;
    html += '<div class="rule">' + (ok ? "✔ Thik! " : (d.picked === null ? "⏱ Time up. " : "✘ Bhul. ")) + esc(q.explanation) + "</div>" +
      '<button class="btn" id="drillNext">' + (d.index === d.questions.length - 1 ? "Finish" : "Next →") + "</button>";
  }
  html += '<button class="btn secondary" id="drillQuit">Stop drill</button></div>';
  app.innerHTML = html;
  app.querySelectorAll("[data-opt]").forEach(function (btn) {
    btn.onclick = function () { checkDrill(Number(btn.dataset.opt)); };
  });
  var nx = $("#drillNext");
  if (nx) nx.onclick = function () {
    d.index += 1; d.picked = null; d.checked = false;
    renderDrill(app);
    if (d.index < d.questions.length) startDrillTimer();
  };
  $("#drillQuit").onclick = function () { stopTimers(); state.drill = null; setView("errors"); };
}

/* ---------------- Stats ---------------- */
function renderStats(app) {
  var store = loadStore();
  var topics = RU.topicStats(store.attempts);
  var html = '<div class="card"><h2>Stats</h2>';
  if (!store.attempts.length) {
    html += '<p class="muted">Ekhono kono attempt nai. Set 001 diye shuru koro.</p>';
  } else {
    html += "<h3>Attempt history</h3><table><tr><th>Set</th><th>Date</th><th>Score</th><th>✔/✘/skip</th></tr>" +
      store.attempts.slice().reverse().map(function (a) {
        var idx = store.attempts.indexOf(a);
        return "<tr><td>" + esc(a.title) + "</td><td>" + new Date(a.at).toLocaleDateString() + "</td><td><strong>" +
          a.total.marks + "/" + a.total.maxMarks + "</strong></td><td>" + a.total.correct + "/" + a.total.wrong + "/" + a.total.skipped +
          '</td><td><button class="chip" data-review="' + idx + '">Wrong poro</button></td></tr>';
      }).join("") + "</table><p class='muted'>Prottek attempt er wrong answer details shoho porte parba.</p>";
    html += "<h3>Topic accuracy</h3><p class='muted'>60% er niche = weak (lal). Kompokkhe 3 bar attempt hole weak dhora hoy.</p>" +
      "<table><tr><th>Topic</th><th>Section</th><th>Accuracy</th><th>✔/attempted</th></tr>" +
      topics.map(function (t) {
        return '<tr class="' + (t.weak ? "weak" : "") + '"><td>' + esc(t.topic) + "</td><td>" + SECTION_LABELS[t.section] +
          "</td><td><strong>" + t.accuracy + "%</strong></td><td>" + t.correct + "/" + t.attempted + "</td></tr>";
      }).join("") + "</table>";
  }
  html += "</div>" +
    '<div class="card"><h2>Backup</h2><p class="muted">Progress phone browser e thake. Browser data clear korle muche jabe. Majhe majhe backup code ta copy kore rekhe dao.</p>' +
    '<textarea id="backupBox" readonly>' + esc(localStorage.getItem(LS_KEY) || "") + "</textarea>" +
    '<button class="btn secondary" id="copyBackup">Copy backup</button>' +
    "<h3>Restore</h3><textarea id='restoreBox' placeholder='Backup code paste koro'></textarea>" +
    '<button class="btn secondary" id="doRestore">Restore progress</button></div>' +
    '<div class="card"><h2>Reset</h2><p class="muted">Shob attempt, error ar progress muche jabe. Fera jabe na.</p>' +
    '<button class="btn danger" id="resetBtn">Reset all progress</button></div>';
  app.innerHTML = html;
  app.querySelectorAll("[data-review]").forEach(function (b) {
    b.onclick = function () {
      state.reviewAttempt = store.attempts[Number(b.dataset.review)];
      state.view = "reviewAttempt";
      render();
    };
  });
  $("#copyBackup").onclick = function () {
    var box = $("#backupBox"); box.select();
    if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(function () { alert("Backup copy hoyeche."); });
    else { document.execCommand("copy"); alert("Backup copy hoyeche."); }
  };
  $("#doRestore").onclick = function () {
    try {
      var parsed = JSON.parse($("#restoreBox").value);
      if (!parsed || !parsed.attempts || !parsed.errors) throw new Error("bad backup");
      if (!confirm("Current progress replace hoye jabe. Restore korba?")) return;
      saveStore(parsed); alert("Progress restore hoyeche."); renderStats(app);
    } catch (e) { alert("Backup code thik nai."); }
  };
  $("#resetBtn").onclick = function () {
    if (!confirm("Shob progress muche felba? Eta fera jabe na.")) return;
    if (!confirm("Sure to? Last bar jiggesh korchi.")) return;
    localStorage.removeItem(LS_KEY);
    updateErrBadge(loadStore());
    renderStats(app);
  };
}

/* ---------------- Topics ---------------- */
function renderTopics(app) {
  var tm = state.topicMap;
  if (!tm) { app.innerHTML = '<div class="card"><p class="muted">Topic map load hoy ni.</p></div>'; return; }
  var html = '<div class="card"><h2>Topic map — sure topics</h2><p>' + esc(tm.note) + "</p>" +
    '<p class="muted">4,000 question er beshir bhag Tier S ar A te jabe, bar bar notun form e.</p></div>';
  tm.subjects.forEach(function (s) {
    html += '<div class="card"><h2>' + esc(s.label) + "</h2>";
    ["S", "A", "B"].forEach(function (tier) {
      html += "<h3>Tier " + tier + (tier === "S" ? " — pray prottek paper e" : tier === "A" ? " — frequently" : " — majhe majhe") + "</h3><ul class='tight'>" +
        s.tiers[tier].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    });
    html += "</div>";
  });
  app.innerHTML = html;
}

/* ---------------- Law written ---------------- */
function renderLaw(app) {
  app.innerHTML =
    '<div class="card"><h2>Law written test</h2>' +
    "<p>MCQ te Bangla+English e 45% kore peye first 1,500 te thakle written test: <strong>English e 50 marks — Reading Comprehension 25 + Essay 25</strong>.</p>" +
    "<p>Final Law merit = <strong>MCQ + written, mot 150</strong>. Mane MCQ er number o final rank e kaj kore — call er edge e na, bhalo margin niye dhoka target.</p>" +
    '<p class="muted">Unverified (RU ekhono publish kore ni): written er duration, essay word limit, topic choice, pass mark. Goto cycle e MCQ er pray 3 soptaho pore written hoyechilo.</p></div>' +
    '<div class="card"><h2>Weekly practice (ekhon theke)</h2><ul class="tight">' +
    "<li>Soptyahe <strong>1 ta comprehension</strong>: unseen passage, time dhore, nijer bhashay answer. Prothom line e direct answer.</li>" +
    "<li>Soptyahe <strong>1 ta essay</strong>: age outline (thesis + 3 ta point + conclusion), tarpor khata te haate likho. Phone e type na, haate lekha practice tai asol.</li>" +
    "<li>MCQ grammar (tense, subject-verb, preposition) essay teo kaj kore — bhul gula error notebook e rakho.</li>" +
    "<li>MCQ er pore ~3 soptaho: protidin comprehension / essay alternate kore, soptyahe 2 ta full written mock.</li></ul></div>" +
    '<div class="card"><h2>Essay practice topics</h2><p class="muted">Eigula practice theme, predicted topic na. RU er asol topic age theke jana jay na.</p><ul class="tight">' +
    ["Importance of education in building a just society",
     "Climate change and Bangladesh: challenges and solutions",
     "The role of technology and AI in modern education",
     "Youth unemployment in Bangladesh",
     "Rule of law and citizens' rights",
     "Social media: blessing or curse for students?",
     "Women empowerment in Bangladesh",
     "Corruption and its impact on development"].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") +
    "</ul><h3>Essay structure</h3><ul class='tight'>" +
    "<li><strong>Introduction:</strong> topic + tomar position (thesis) clear kore bolo.</li>" +
    "<li><strong>Body:</strong> 3 ta point, prottek tar sathe example.</li>" +
    "<li><strong>Conclusion:</strong> thesis ta notun kore, solution / asha diye shesh.</li></ul></div>" +
    '<div class="card"><h2>Comprehension practice</h2><ul class="tight">' +
    "<li>Age question gula poro, tarpor passage — ki khujte hobe bujhe jaba.</li>" +
    "<li>Main idea, detail, inference, word meaning — ei 4 type er question e practice koro.</li>" +
    "<li>Answer nijer bhashay, passage theke line copy na.</li>" +
    "<li>English set er passage question gula written er jonno o training.</li></ul></div>";
}

/* ---------------- Init ---------------- */
document.querySelectorAll(".tab").forEach(function (t) {
  t.onclick = function () { stopTimers(); state.attempt = null; state.drill = null; setView(t.dataset.view); };
});
Promise.all([fetchJSON("data/sets.json"), fetchJSON("data/topic-map.json").catch(function () { return null; })])
  .then(function (res) {
    state.setsIndex = res[0]; state.topicMap = res[1];
    updateErrBadge(loadStore());
    render();
  })
  .catch(function (e) {
    $("#app").innerHTML = '<div class="card"><h2>Load problem</h2><p>' + esc(e.message) +
      '</p><p class="muted">Site ta web server theke khulte hobe (public link). File hishebe khulle question data load hobe na.</p></div>';
  });
