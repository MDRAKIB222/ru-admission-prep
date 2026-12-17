// Pure scoring / stats logic. Works in browser (window.RU) and Node (module.exports).
(function (root) {
  "use strict";
  var MARKS_CORRECT = 1.25;
  var MARKS_WRONG = -0.25;
  var LAW_SECTION_FLOOR_PCT = 45; // Law call needs >=45% in Bangla and in English

  function round2(n) { return Math.round(n * 100) / 100; }

  // questions: [{id, section, topic, answer}], answers: {qid: optionIndex|null}
  function scoreAttempt(questions, answers) {
    var sections = {};
    var total = { correct: 0, wrong: 0, skipped: 0, marks: 0, maxMarks: 0 };
    var perQuestion = [];
    questions.forEach(function (q) {
      if (!sections[q.section]) {
        sections[q.section] = { section: q.section, correct: 0, wrong: 0, skipped: 0, marks: 0, maxMarks: 0, count: 0 };
      }
      var s = sections[q.section];
      var picked = (answers && answers[q.id] !== undefined) ? answers[q.id] : null;
      var status;
      if (picked === null || picked === undefined) status = "skipped";
      else if (picked === q.answer) status = "correct";
      else status = "wrong";
      var marks = status === "correct" ? MARKS_CORRECT : status === "wrong" ? MARKS_WRONG : 0;
      s[status] += 1; s.marks += marks; s.maxMarks += MARKS_CORRECT; s.count += 1;
      total[status] += 1; total.marks += marks; total.maxMarks += MARKS_CORRECT;
      perQuestion.push({ id: q.id, section: q.section, topic: q.topic, picked: picked, status: status, marks: marks });
    });
    Object.keys(sections).forEach(function (k) {
      var s = sections[k];
      s.marks = round2(s.marks); s.maxMarks = round2(s.maxMarks);
      s.pct = s.maxMarks ? round2((s.marks / s.maxMarks) * 100) : 0;
      s.floorMarks = round2(s.maxMarks * LAW_SECTION_FLOOR_PCT / 100);
      s.floorPassed = s.marks >= s.floorMarks;
    });
    total.marks = round2(total.marks); total.maxMarks = round2(total.maxMarks);
    total.pct = total.maxMarks ? round2((total.marks / total.maxMarks) * 100) : 0;
    return { total: total, sections: sections, perQuestion: perQuestion };
  }

  // attempts: [{perQuestion:[{section,topic,status}]}] -> topic accuracy rows
  function topicStats(attempts) {
    var map = {};
    (attempts || []).forEach(function (a) {
      (a.perQuestion || []).forEach(function (p) {
        var key = p.section + "|" + p.topic;
        if (!map[key]) map[key] = { section: p.section, topic: p.topic, attempted: 0, correct: 0, wrong: 0, skipped: 0 };
        map[key].attempted += 1;
        map[key][p.status] += 1;
      });
    });
    return Object.keys(map).map(function (k) {
      var r = map[k];
      r.accuracy = r.attempted ? round2((r.correct / r.attempted) * 100) : 0;
      r.weak = r.attempted >= 3 && r.accuracy < 60;
      return r;
    }).sort(function (a, b) { return a.accuracy - b.accuracy || b.attempted - a.attempted; });
  }

  // Error notebook entry update. entry: {streak, stage, due} ; returns new entry or null if cleared.
  // Clear rule (research): two consecutive correct under time.
  function nextErrorState(entry, wasCorrect, nowMs) {
    var day = 24 * 60 * 60 * 1000;
    if (wasCorrect) {
      var streak = (entry && entry.streak ? entry.streak : 0) + 1;
      if (streak >= 2) return null; // cleared
      return { streak: streak, stage: (entry && entry.stage) || 0, due: nowMs + day };
    }
    var stage = Math.min(((entry && entry.stage) || 0) + 1, 3);
    var gaps = [1, 1, 3, 7];
    return { streak: 0, stage: stage, due: nowMs + gaps[stage] * day };
  }

  function formatTime(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds));
    var m = Math.floor(totalSeconds / 60), s = totalSeconds % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  var api = {
    MARKS_CORRECT: MARKS_CORRECT, MARKS_WRONG: MARKS_WRONG,
    LAW_SECTION_FLOOR_PCT: LAW_SECTION_FLOOR_PCT,
    scoreAttempt: scoreAttempt, topicStats: topicStats,
    nextErrorState: nextErrorState, formatTime: formatTime, round2: round2
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RU = api;
})(typeof window !== "undefined" ? window : globalThis);
