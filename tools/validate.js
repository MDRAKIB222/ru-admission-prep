// QA: validate set data + simulate scoring. Run: node tools/validate.js
"use strict";
const fs = require("fs");
const path = require("path");
const RU = require(path.join(__dirname, "..", "assets", "scoring.js"));
const root = path.join(__dirname, "..");
let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? "PASS" : "FAIL") + " " + name + (extra ? " — " + extra : ""));
  if (!cond) failures++;
}
const setsIndex = JSON.parse(fs.readFileSync(path.join(root, "data/sets.json"), "utf8"));
const topicMap = JSON.parse(fs.readFileSync(path.join(root, "data/topic-map.json"), "utf8"));
check("topic-map has 3 subjects", topicMap.subjects.length === 3);
let allQuestions = [];
for (const meta of setsIndex.sets) {
  const data = JSON.parse(fs.readFileSync(path.join(root, meta.file), "utf8"));
  const qs = data.questions;
  allQuestions = allQuestions.concat(qs);
  check(meta.id + " count matches registry", qs.length === meta.questionCount, qs.length + " questions");
  const bySection = {};
  const ids = new Set();
  let bad = 0;
  for (const q of qs) {
    bySection[q.section] = (bySection[q.section] || 0) + 1;
    if (ids.has(q.id)) bad++;
    ids.add(q.id);
    if (!["bangla", "english", "gk"].includes(q.section)) bad++;
    if (!q.topic || !q.question || !q.explanation) bad++;
    if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some(o => !o)) bad++;
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) bad++;
    if (new Set(q.options).size !== 4) bad++;
  }
  check(meta.id + " all questions valid", bad === 0, JSON.stringify(bySection));
  if (meta.id === "set-001") {
    check("set-001 split 21/21/18", bySection.bangla === 21 && bySection.english === 21 && bySection.gk === 18);
  }
}
// Scoring simulations on Set 001
const qs = allQuestions.filter(q => q.id.startsWith("set001"));
const allCorrect = {}; qs.forEach(q => allCorrect[q.id] = q.answer);
let r = RU.scoreAttempt(qs, allCorrect);
check("all correct = 75/75", r.total.marks === 75 && r.total.correct === 60, JSON.stringify(r.total));
check("all correct floors pass", r.sections.bangla.floorPassed && r.sections.english.floorPassed);
const allSkip = {};
r = RU.scoreAttempt(qs, allSkip);
check("all skipped = 0", r.total.marks === 0 && r.total.skipped === 60);
check("all skipped floors fail", !r.sections.bangla.floorPassed && !r.sections.english.floorPassed);
const allWrong = {}; qs.forEach(q => allWrong[q.id] = (q.answer + 1) % 4);
r = RU.scoreAttempt(qs, allWrong);
check("all wrong = -15", r.total.marks === -15 && r.total.wrong === 60, JSON.stringify(r.total));
// Mixed: first 40 correct, next 10 wrong, last 10 skipped => 40*1.25 - 10*0.25 = 47.5
const mixed = {};
qs.forEach((q, i) => { mixed[q.id] = i < 40 ? q.answer : i < 50 ? (q.answer + 1) % 4 : null; });
r = RU.scoreAttempt(qs, mixed);
check("mixed 40C/10W/10S = 47.5", r.total.marks === 47.5, JSON.stringify(r.total));
check("section max marks", r.sections.bangla.maxMarks === 26.25 && r.sections.english.maxMarks === 26.25 && r.sections.gk.maxMarks === 22.5);
check("floor marks scaled 45%", r.sections.bangla.floorMarks === 11.81, String(r.sections.bangla.floorMarks));
// Topic stats + weak flag
const stats = RU.topicStats([{ perQuestion: r.perQuestion }]);
check("topic stats rows", stats.length > 5, stats.length + " topics");
// Error state machine: wrong -> due +1d stage1; correct -> streak1; correct -> cleared
let e = RU.nextErrorState(null, false, 0);
check("error wrong stage/due", e.streak === 0 && e.stage === 1 && e.due === 86400000);
e = RU.nextErrorState(e, true, 0);
check("error streak 1 not cleared", e !== null && e.streak === 1);
e = RU.nextErrorState(e, true, 0);
check("error cleared after 2 correct", e === null);
e = RU.nextErrorState({ streak: 1, stage: 2, due: 0 }, false, 0);
check("error wrong resets streak, stage 3, due +7d", e.streak === 0 && e.stage === 3 && e.due === 7 * 86400000);
check("formatTime", RU.formatTime(2700) === "45:00" && RU.formatTime(61) === "1:01" && RU.formatTime(0) === "0:00");
console.log(failures === 0 ? "\nALL CHECKS PASSED" : "\n" + failures + " FAILURES");
process.exit(failures ? 1 : 0);
