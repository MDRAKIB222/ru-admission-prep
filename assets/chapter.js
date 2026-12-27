"use strict";
/* ভুলের অধ্যায় (Error Chapter) — Rakib's permanent error book.
   Fully automatic: reads the active error notebook (store.errors) every time
   it opens. New wrong/skip from any set enters store.errors on submit, so it
   appears here grouped by topic cluster with no manual step. When an error is
   cleared by the twice-correct drill rule it is deleted from store.errors, so
   it graduates out of this chapter too — same source as the Errors badge/retry.
   New topics without an authored teaching box get a detailed fallback box
   built from the questions' own explanations. */
var CHAPTER_LS_KEY = "ruPrep.chapter.v1";

function chapterLoadDone() {
  try {
    var raw = localStorage.getItem(CHAPTER_LS_KEY);
    if (raw) { var p = JSON.parse(raw); if (p && p.done) return p; }
  } catch (e) { /* ignore */ }
  return { done: {} };
}
function chapterSaveDone(done) {
  try { localStorage.setItem(CHAPTER_LS_KEY, JSON.stringify({ done: done })); } catch (e) { /* ignore */ }
}

/* ---------- cluster mapping: topic -> chapter cluster ---------- */
var LITERATURE_TOPICS = ["অপরিচিতা","অর্ধাঙ্গী","আঠারো বছর বয়স","আমার পথ","আমি কিংবদন্তির কথা বলছি","আহ্বান","ঋতু বর্ণন","ঐকতান","গন্তব্য কাবুল","গৃহ","চিলেকোঠার সেপাই","জীবন ও বৃক্ষ","তাহারেই পড়ে মনে","তিতাস একটি নদীর নাম","নূরলদীনের কথা মনে পড়ে যায়","নেকলেস","পদ্মা","পদ্মা নদীর মাঝি","প্রতিদান","ফেব্রুয়ারি ১৯৬৯","বনলতা সেন","বাঙ্গালার নব্য লেখকদিগের প্রতি নিবেদন","বিদ্রোহী","বিভীষণের প্রতি মেঘনাদ","বিলাসী","মহাজাগতিক কিউরেটর","মানব ধর্ম","মানব-কল্যাণ","মাসি-পিসি","যৌবনের গান","রেইনকোট","লালসালু","লোক-লোকান্তর","সাহিত্যে খেলা","সিরাজউদ্দৌলা","সুচেতনা","সূর্য দীঘল বাড়ী","সোনার তরী","হাজার বছর ধরে","হৈমন্তী"];
var BANGLA_CLUSTERS = {
  "সন্ধি": ["sandhi", "সন্ধি"],
  "সমাস": ["samas", "সমাস"],
  "শুদ্ধ বানান": ["banan", "শুদ্ধ বানান"],
  "সমার্থক শব্দ": ["shabda", "শব্দার্থ · সমার্থক · বিপরীত · পারিভাষিক"],
  "বিপরীত শব্দ": ["shabda", "শব্দার্থ · সমার্থক · বিপরীত · পারিভাষিক"],
  "শব্দার্থ": ["shabda", "শব্দার্থ · সমার্থক · বিপরীত · পারিভাষিক"],
  "পারিভাষিক শব্দ": ["shabda", "শব্দার্থ · সমার্থক · বিপরীত · পারিভাষিক"],
  "বাগধারা": ["bagdhara", "বাগধারা"],
  "উপসর্গ": ["upasarga", "উপসর্গের অর্থ"],
  "কারক ও বিভক্তি": ["karak", "কারক ও বিভক্তি"],
  "প্রকৃতি-প্রত্যয়": ["pratyay", "প্রকৃতি-প্রত্যয়"],
  "এক কথায় প্রকাশ": ["ekkotha", "এক কথায় প্রকাশ"],
  "ধ্বনি ও বর্ণ": ["dhwani", "ধ্বনি ও বর্ণ"]
};
var ENGLISH_CLUSTERS = {
  "Subject-verb agreement": ["sva", "Subject–Verb Agreement"],
  "Prepositions": ["prep", "Preposition Collocations"],
  "Special structures": ["special", "Special Structures"],
  "Narration": ["narration", "Narration (Direct → Indirect)"],
  "Right form of verb": ["verbform", "Right Form of Verb"],
  "Correct sentence": ["correct", "Correct Sentence"],
  "Idioms": ["idioms", "Idioms & Phrases"],
  "Antonyms": ["vocab", "Vocabulary: Antonym · Synonym · One-word"],
  "Synonyms": ["vocab", "Vocabulary: Antonym · Synonym · One-word"],
  "One-word substitution": ["vocab", "Vocabulary: Antonym · Synonym · One-word"],
  "Vocabulary in context": ["vocab", "Vocabulary: Antonym · Synonym · One-word"],
  "Correct spelling": ["vocab", "Vocabulary: Antonym · Synonym · One-word"],
  "Passage": ["passage", "Passage: বুঝে উত্তর"],
  "Voice": ["voice", "Voice (Active ↔ Passive)"],
  "Tag question": ["tag", "Tag Question"],
  "Articles": ["articles", "Articles (a / an / the)"],
  "Degree": ["degree", "Degree of Comparison"],
  "Phrasal verbs": ["phrasal", "Phrasal Verbs"],
  "Phrase and clause": ["phraseclause", "Phrase & Clause"]
};
var GK_CLUSTERS = [
  [/^সংবিধান/, "constitution", "সংবিধান"],
  [/^মুক্তিযুদ্ধ/, "muktijuddha", "মুক্তিযুদ্ধ"],
  [/^ভাষা আন্দোলন/, "language", "ভাষা আন্দোলন"],
  [/^আন্তর্জাতিক/, "intlorg", "আন্তর্জাতিক সংস্থা ও দিবস"],
  [/^বাংলাদেশের ভূগোল/, "bdgeo", "বাংলাদেশের ভূগোল ও নদী"],
  [/^বাংলাদেশের অবকাঠামো/, "bdinfra", "বাংলাদেশের অবকাঠামো"],
  [/^বিশ্ব (ভূগোল|মুদ্রা)/, "worldgeo", "বিশ্ব ভূগোল"],
  [/^বিশ্ব ইতিহাস/, "worldhistory", "বিশ্ব ইতিহাস"],
  [/^বিজ্ঞান/, "science", "বিজ্ঞান"],
  [/^খেলাধুলা/, "sports", "খেলাধুলা"],
  [/^ICT/, "ict", "ICT"],
  [/^অর্থনীতি/, "economy", "অর্থনীতি ও প্রতিষ্ঠান"],
  [/^(প্রাচীন|মধ্যযুগ)/, "ancient", "প্রাচীন ও মধ্যযুগীয় বাংলা"],
  [/রাজনৈতিক ইতিহাস/, "polhistory", "বাংলাদেশের রাজনৈতিক ইতিহাস"],
  [/^রাজশাহী বিশ্ববিদ্যালয়/, "ru", "রাজশাহী বিশ্ববিদ্যালয়"],
  [/^গণিত/, "math", "গণিত ও সিরিজ"],
  [/^সংস্কৃতি/, "culture", "সংস্কৃতি"],
  [/^শিক্ষা/, "education", "শিক্ষা ও প্রতিষ্ঠান"],
  [/^পুরস্কার/, "award", "পুরস্কার"],
  [/^পরিবেশ/, "environment", "পরিবেশ"]
];
function clusterFor(q) {
  if (q.section === "bangla") {
    if (BANGLA_CLUSTERS[q.topic]) return { key: "bn-" + BANGLA_CLUSTERS[q.topic][0], title: BANGLA_CLUSTERS[q.topic][1] };
    if (LITERATURE_TOPICS.indexOf(q.topic) !== -1) return { key: "bn-sahitya", title: "সাহিত্য তথ্য (লেখক · চরিত্র · পটভূমি)" };
    return { key: "bn-" + q.topic, title: q.topic };
  }
  if (q.section === "english") {
    if (ENGLISH_CLUSTERS[q.topic]) return { key: "en-" + ENGLISH_CLUSTERS[q.topic][0], title: ENGLISH_CLUSTERS[q.topic][1] };
    return { key: "en-" + q.topic, title: q.topic };
  }
  for (var i = 0; i < GK_CLUSTERS.length; i++) {
    if (GK_CLUSTERS[i][0].test(q.topic)) return { key: "gk-" + GK_CLUSTERS[i][1], title: GK_CLUSTERS[i][2] };
  }
  return { key: "gk-" + q.topic, title: q.topic };
}

/* ---------- authored teaching boxes ----------
   rule: নিয়ম গোড়া থেকে · trap: ফাঁদটা কোথায় · hook: মনে রাখার কৌশল · ex: নতুন উদাহরণ */
var TEACHING = {
"bn-sandhi": { rule: [
  "সন্ধি মানে পাশাপাশি দুই ধ্বনি মিলে বদলে যাওয়া। আগে শব্দটা ভাঙো, তারপর মিলের জায়গার দুই ধ্বনি দেখো।",
  "স্বরসন্ধি: অ/আ + অ/আ = আ (দেব + আলয় = দেবালয়); ই/ঈ + ই/ঈ = ঈ; উ/ঊ + উ/ঊ = ঊ; অ/আ + ই/ঈ = এ (মহা + ইন্দ্র = মহেন্দ্র); অ/আ + উ/ঊ = ও; অ/আ + ঋ = অর্ (মহা + ঋষি = মহর্ষি)।",
  "ব্যঞ্জনসন্ধি: ত/দ + চ/ছ = চ্চ/চ্ছ (উৎ + চারণ = উচ্চারণ); ত/দ + জ/ঝ = জ্জ; ম + ক-বর্গ = ঙ্ক/ঙ্গ (অহম্ + কার = অহঙ্কার); ষ + ত = ষ্ট।",
  "বিসর্গসন্ধি: ঃ + চ/ছ = শ্চ/শ্ছ (নিঃ + চয় = নিশ্চয়); ঃ + ট/ঠ = ষ্ট/ষ্ঠ; ঃ + ত/থ = স্ত/স্থ; ঃ + ক/খ/প/ফ = ষ্ক/ষ্প জাতীয় রূপ (নিঃ + পাপ = নিষ্পাপ)।",
  "কিছু শব্দ নিয়ম মানে না — নিপাতনে সিদ্ধ: কুলটা, পতঞ্জলি, মার্তণ্ড, বৃহস্পতি। এগুলো জোড়া ধরে মুখস্থ।"],
  trap: "অপশনে ভাঙা অংশ দেখতে ঠিক লাগলেও মিলের ধ্বনি মেলে না — যেমন বিদ্যা + লয় (আ + লয় থেকে ‘লয়’ আসে না, লাগবে আলয়)। ভাঙার পর আবার জোড়া দিয়ে দেখো মূল শব্দটা ফিরে আসে কি না।",
  hook: "‘ভাঙো → মেলাও → আবার জোড়া দাও।’ জোড়া দিয়ে মূল শব্দ না ফিরলে অপশন ভুল।",
  ex: ["সূর্য + উদয় = সূর্যোদয় (অ + উ = ও)", "সম্ + সার = সংসার (ম + স = ংস)", "দুঃ + খ = দুঃখ, কিন্তু নিঃ + পাপ = নিষ্পাপ — বিসর্গের পরের ধ্বনিই ঠিক করে রূপ।"] },
"bn-samas": { rule: [
  "সমাস চেনার একটাই রাস্তা: ব্যাসবাক্য বানাও, তারপর দেখো কোন পদের অর্থ প্রধান।",
  "বহুব্রীহি: কোনো পদেরই অর্থ প্রধান না, তৃতীয় কাউকে বোঝায়। দশ আনন যার = দশানন (রাবণ)। ‘যার/যে’ আসলেই বহুব্রীহির গন্ধ।",
  "অব্যয়ীভাব: পূর্বপদ অব্যয় (উপ, প্রতি, আ, অনু, যথা) আর তার অর্থই প্রধান। কূলের সমীপে = উপকূল; দিন দিন = প্রতিদিন; যথা শক্তি = যথাশক্তি।",
  "তৎপুরুষ: পরপদ প্রধান, মাঝের বিভক্তি লোপ পায়। রাজার পুত্র = রাজপুত্র (ষষ্ঠী); গাছ থেকে পড়া = গাছপড়া (পঞ্চমী)।",
  "কর্মধারয়: বিশেষণ + বিশেষ্য বা উপমান-উপমেয়। উপমিত: উপমেয় আগে, উপমান পরে, সাধারণ ধর্ম নেই — চন্দ্রের ন্যায় মুখ = চন্দ্রমুখ। রূপক: উপমেয় আর উপমান অভেদ, ‘রূপ’ বসে — মুখ রূপ চন্দ্র = মুখচন্দ্র; মন রূপ মাঝি = মনমাঝি।",
  "দ্বন্দ্ব: দুই পদই প্রধান, ‘ও/এবং’ বসে — মা-বাবা, হাট-বাজার। দ্বিগু: সংখ্যা আগে, সমাহার বোঝায় — ত্রিভুবন, পঞ্চবটী।"],
  trap: "বহুব্রীহি বনাম অব্যয়ীভাব/তৎপুরুষে গুলিয়ে যায়। পরীক্ষা: ব্যাসবাক্যে ‘যার’ এলে বহুব্রীহি; পূর্বপদ অব্যয় হলে অব্যয়ীভাব; বিভক্তি লোপ পেয়ে পরপদ প্রধান হলে তৎপুরুষ। উপমিত বনাম রূপক: ‘ন্যায়/মতো’ বসালে উপমিত, ‘রূপ’ বসালে রূপক।",
  hook: "‘যার = বহুব্রীহি, অব্যয় আগে = অব্যয়ীভাব, বিভক্তি লোপ = তৎপুরুষ, ন্যায় = উপমিত, রূপ = রূপক।’",
  ex: ["বীণা পাণিতে যার = বীণাপাণি (বহুব্রীহি)", "আমরণ = মরণ পর্যন্ত (অব্যয়ীভাব)", "সিংহের ন্যায় পুরুষ = সিংহপুরুষ (উপমিত); হৃদয় রূপ মন্দির = হৃদয়মন্দির (রূপক)"] },
"bn-banan": { rule: [
  "শুদ্ধ বানানে তিন জায়গায় ভুল হয়: ণ/ন, ষ/স/শ, ই/ঈ ও উ/ঊ।",
  "ণত্ব বিধান: ঋ, র, ষ-এর পরে ণ হয় (ঋণ, কর্ণ, কৃষ্ণ); ট-বর্গের আগে ণ (কণ্টক, ঘণ্টা)। কিন্তু বিদেশি শব্দে ণ নয় (কুরআন, স্টেশন)।",
  "ষত্ব বিধান: ই/উ-কারের পর ষ (বিষ, মুমূর্ষু-তে ষ); ট-বর্গের আগে ষ (কষ্ট, নষ্ট)।",
  "ঈ-কার: স্ত্রীলিঙ্গ ও বিশেষণে প্রায়ই ঈ (নদী, সুন্দরী); কিন্তু ‘কি’ প্রশ্নে, ‘কী’ বিস্ময়ে/সর্বনামে।",
  "যুক্তাক্ষরে দ্বিত্ব: উজ্জ্বল (জ্জ্ব), সান্ত্বনা (ন্ত্ব), পিপীলিকা, বিভীষিকা, মুমূর্ষু — এগুলো চোখে দেখে মুখস্থের তালিকা।"],
  trap: "উচ্চারণ শুনে বানান বাছলে ভুল হয় — আমরা ‘স’ উচ্চারণ করলেও লিখতে হয় ষ। অপশনগুলো পাশাপাশি রেখে শুধু বদলানো অক্ষরটা খোঁজো, পুরো শব্দ পড়ো না।",
  hook: "‘ঋ-র-ষের পরে ণ, ট-বর্গের আগে ণ-ষ।’ আর সন্দেহ হলে পরিচিত রূপটা: মুমূর্ষু, বিভীষিকা, উজ্জ্বল।",
  ex: ["শুদ্ধ: কণ্টক, ঘণ্টা (ণ) — অশুদ্ধ: কন্টক", "শুদ্ধ: বিষণ্ণ, কৃষ্ণ — ষ-এর পর ণ", "শুদ্ধ: সান্ত্বনা, উজ্জ্বল — যুক্তাক্ষর অর্ধেক লিখলে ভুল"] },
"bn-shabda": { rule: [
  "সমার্থক: একই অর্থের অন্য শব্দ (অগ্নি = অনল, পাবক, বহ্নি)। বিপরীত: উল্টো অর্থ (কৃপণ ↔ দাতা/উদার)।",
  "শব্দার্থে বাক্যের প্রসঙ্গ দেখো — এক শব্দের অনেক অর্থ, প্রশ্নের বাক্যে যেটা খাটে সেটাই উত্তর।",
  "পারিভাষিক শব্দ: ইংরেজি পরিভাষার বাংলা রূপ জোড়া ধরে মুখস্থ (Editorial = সম্পাদকীয়, Agenda = আলোচ্যসূচি, Census = আদমশুমারি)।",
  "উপসর্গ/প্রত্যয় দেখে অর্থ আন্দাজ করা যায়: অ- / অন- / নি- / বি- থাকলে প্রায়ই নেতিবাচক অর্থ।"],
  trap: "কাছাকাছি অর্থের শব্দ ফাঁদ — ‘প্রায় সমার্থক’ আর ‘ঠিক সমার্থক’ এক না। বিপরীত শব্দে মাত্রা মেলাও: ‘বড়’-এর বিপরীত ‘ছোট’, ‘ক্ষুদ্র’ নয় সব জায়গায়।",
  hook: "শব্দ একা মুখস্থ না করে জোড়ায় মুখস্থ করো: ‘অগ্নি–অনল’, ‘কৃপণ–দাতা’, ‘Editorial–সম্পাদকীয়’।",
  ex: ["চন্দ্র = শশী, সুধাকর, নিশাকর", "আয় ↔ ব্যয়; গ্রহণ ↔ বর্জন", "University = বিশ্ববিদ্যালয়; Chancellor = আচার্য"] },
"bn-bagdhara": { rule: [
  "বাগধারার অর্থ আক্ষরিক না — শব্দগুলোর যোগফল না, প্রচলিত রূপক অর্থটাই উত্তর।",
  "জোড়া ধরে মুখস্থ ছাড়া রাস্তা নেই: অগস্ত্য যাত্রা = শেষ বিদায়; কই মাছের প্রাণ = কষ্টসহিষ্ণু; অরণ্যে রোদন = নিষ্ফল আবেদন; তালকানা = কাণ্ডজ্ঞানহীন; আকাশ কুসুম = অসম্ভব কল্পনা।",
  "বাক্যে প্রয়োগের প্রশ্নে বাগধারাটা বসিয়ে বাক্যের ভাব মেলাও।"],
  trap: "আক্ষরিক অর্থের অপশনটাই ফাঁদ। ‘কই মাছের প্রাণ’ মানে মাছের প্রাণ না, কষ্ট সহ্য করার ক্ষমতা।",
  hook: "প্রতিটা বাগধারার পাশে একটা ছবি/গল্প বানাও — অগস্ত্য গেলেন আর ফিরলেন না = শেষ বিদায়।",
  ex: ["ঢাকের কাঠি = মোসাহেব/চাটুকার", "বক ধার্মিক = ভণ্ড", "হাতে খড়ি = শিক্ষার শুরু"] },
"bn-upasarga": { rule: [
  "উপসর্গ শব্দের আগে বসে অর্থ বদলে দেয়। একই উপসর্গের একাধিক অর্থ হতে পারে — প্রশ্নে কোন অর্থে ব্যবহৃত, সেটাই ধরতে হয়।",
  "প্র = প্রকৃষ্ট/আরম্ভ (প্রহার, প্রভাত); পরা = বিপরীত/আধিক্য (পরাজয়, পরাক্রম); অপ = মন্দ/বিপরীত (অপমান, অপকার); সম্ = সম্যক/সঙ্গে (সংস্কার, সম্মেলন); নি = নিশ্চয়/অভাব (নিবারণ, নিখুঁত); অব = নিচু/মন্দ (অবনতি, অবজ্ঞা); অনু = পশ্চাৎ/সদৃশ (অনুগমন, অনুরূপ); বি = বিশেষ/বিপরীত (বিজ্ঞান, বিয়োগ); আ = পর্যন্ত/ঈষৎ (আমরণ, আরক্ত); উপ = সমীপ/ক্ষুদ্র (উপকূল, উপগ্রহ)।",
  "বাংলা উপসর্গ আলাদা: অ/আ (অজানা), কু (কুকাজ), সু (সুনাম), হা (হাভাতে), ভর (ভরপেট)।"],
  trap: "এক উপসর্গের সবচেয়ে পরিচিত অর্থটাই অপশনে থাকে, কিন্তু প্রশ্নের শব্দে অর্থ অন্য। শব্দটা ভেঙে মূল ধাতুর অর্থের সঙ্গে মেলাও।",
  hook: "‘প্র-পরা-অপ-সম-নি-অব-অনু-বি’ — এই আটটার অর্থ আগে পাকা করো, বেশির ভাগ প্রশ্ন এখান থেকে।",
  ex: ["আহার (খাওয়া) → প্রহার (মারা): প্র অর্থ বদলে দিল", "জয় → পরাজয়: পরা = বিপরীত", "কূল → উপকূল: উপ = সমীপে"] },
"bn-karak": { rule: [
  "কারক চেনার প্রশ্ন: কে করে = কর্তা; কী/কাকে = কর্ম; কী দিয়ে/কার দ্বারা = করণ; কাকে দান/উদ্দেশ্য = সম্প্রদান; কোথা থেকে/কীসের উৎস = অপাদান; কোথায়/কখন = অধিকরণ।",
  "অপাদান শুধু ‘থেকে’ না — উৎস, ভয়, বিরতি, তুলনা সবই অপাদান: তিল থেকে তেল হয় (উৎস); বাঘকে ভয় (ভয়ের উৎস); পাপ থেকে বিরত।",
  "প্রযোজক কর্তা নিজে কাজ না করে অন্যকে দিয়ে করায়; যাকে দিয়ে করায় সে প্রযোজ্য কর্তা। শিক্ষক ছাত্রকে বই পড়ান — শিক্ষক প্রযোজক কর্তা, ছাত্র প্রযোজ্য কর্তা, বই কর্ম। মা শিশুকে চাঁদ দেখান — মা প্রযোজক, শিশু প্রযোজ্য।",
  "বিভক্তি: শূন্য, কে/রে, দ্বারা/দিয়ে, থেকে/হতে, এ/য়/তে। একই বিভক্তি একাধিক কারকে বসে — অর্থ দেখে কারক ঠিক করো, বিভক্তি দেখে না।"],
  trap: "‘কে’ বিভক্তি দেখলেই কর্ম ভাবা ভুল — সম্প্রদানেও ‘কে’ বসে (ভিক্ষুককে ভিক্ষা দাও)। দান/উদ্দেশ্য হলে সম্প্রদান, কাজের ফল যার ওপর পড়ে সে কর্ম।",
  hook: "ক্রিয়াকে প্রশ্ন করো: কে? কী? কী দিয়ে? কাকে দিল? কোথা থেকে? কোথায়? — উত্তরই কারক।",
  ex: ["গাছ থেকে পাতা ঝরে — অপাদান (বিচ্ছেদ)", "কলম দিয়ে লিখি — করণ", "সে বাড়িতে আছে — অধিকরণ (স্থান)"] },
"bn-pratyay": { rule: [
  "কৃৎ প্রত্যয়: ধাতুর সঙ্গে যোগ হয় (কৃ + তব্য = কর্তব্য)। তদ্ধিত: শব্দের সঙ্গে যোগ হয় (সমাজ + ষ্ণিক = সামাজিক)। আগে দেখো মূলটা ধাতু না শব্দ।",
  "তব্য: উচিত/যোগ্য অর্থে — কৃ + তব্য = কর্তব্য, দা + তব্য = দাতব্য, ভূ + তব্য = ভবিতব্য।",
  "ষ্ণিক: রূপ হয় ‘ইক’, আর মূল শব্দের আদি স্বরের বৃদ্ধি ঘটে — সমাজ → সামাজিক, নীতি → নৈতিক, ইতিহাস → ঐতিহাসিক, বিজ্ঞান → বৈজ্ঞানিক।",
  "ষ্ণি: রূপ ‘ই’, আদি বৃদ্ধি — দশরথ + ষ্ণি = দাশরথি। ষ্ণ: রূপ ‘অ’ — মনু + ষ্ণ = মানব।",
  "আনচ্/মান: চলমান (চল্ + মান); তৃচ্: কর্তা (কৃ + তৃচ্); অনীয়: পালনীয় (যোগ্য অর্থে)।"],
  trap: "ষ্ণিক বনাম ইক: অপশনে ‘সমাজ + ইক’ থাকলেও সঠিক উত্তর ‘সমাজ + ষ্ণিক’, কারণ আদি স্বর বেড়েছে (স → সা)। বৃদ্ধি দেখলেই ষ-যুক্ত প্রত্যয় খোঁজো।",
  hook: "‘আদি স্বর বাড়লে ষ্ণিক/ষ্ণি/ষ্ণ।’ সামাজিক, নৈতিক, দাশরথি — তিনটেতেই প্রথম স্বর বেড়েছে।",
  ex: ["ধর্ম + ষ্ণিক = ধার্মিক", "পঠ্ + তব্য = পঠিতব্য (পড়ার যোগ্য)", "নগর + ষ্ণিক = নাগরিক (অ → আ বৃদ্ধি)"] },
"bn-ekkotha": { rule: [
  "এক কথায় প্রকাশ মানে বাক্য সংকোচন — লম্বা বর্ণনার এক শব্দের নাম। জোড়া মুখস্থই রাস্তা।",
  "যে উপকারীর অপকার করে = কৃতঘ্ন; যার শত্রু জন্মায়নি = অজাতশত্রু; মরণাপন্ন = মুমূর্ষু; যে ভিক্ষা চায় = ভিক্ষুক; যার দুই হাত সমান চলে = সব্যসাচী; অগ্রে জন্মেছে যে = অগ্রজ।",
  "‘যে/যার/যা’ দিয়ে শুরু বর্ণনা দেখলে প্রথমে ভাবো এটা কোনো পরিচিত এক-শব্দের সংজ্ঞা কি না।"],
  trap: "কাছাকাছি শব্দ ফাঁদ: কৃতঘ্ন (উপকারীর অপকার) বনাম কৃতজ্ঞ (উপকার স্বীকার) — এক অক্ষরের তফাত, অর্থ উল্টো।",
  hook: "বর্ণনাটাকে ছবি বানাও: দুই হাতে তীর ছোড়া অর্জুন = সব্যসাচী।",
  ex: ["যে সকল অত্যাচার সহ্য করে = সর্বংসহা", "ইতিহাস জানেন যিনি = ঐতিহাসিক (ব্যক্তি) বনাম ইতিহাস-বিষয়ক = ঐতিহাসিক (বিশেষণ) — প্রসঙ্গ দেখো", "যার কোনো উপায় নেই = নিরুপায়"] },
"bn-sahitya": { rule: [
  "সাহিত্য প্রশ্নের চার খুঁটি: লেখক — কাজের নাম — প্রধান চরিত্র — পটভূমি/স্থান। প্রতিটা কাজ এই চার খুঁটিতে গেঁথে মুখস্থ করো, একটা খুঁটি ধরলেই বাকিগুলো মনে পড়বে।",
  "উপন্যাস: লালসালু — সৈয়দ ওয়ালীউল্লাহ, মজিদ, মহব্বতনগর; পদ্মা নদীর মাঝি — মানিক বন্দ্যোপাধ্যায়, কুবের, কেতুপুর/ময়নাদ্বীপ; হাজার বছর ধরে — জহির রায়হান; চিলেকোঠার সেপাই — আখতারুজ্জামান ইলিয়াস; তিতাস একটি নদীর নাম — অদ্বৈত মল্লবর্মণ।",
  "গল্প: অপরিচিতা — রবীন্দ্রনাথ, অনুপম-কল্যাণী; বিলাসী — শরৎচন্দ্র; মাসি-পিসি — মানিক; রেইনকোট — আখতারুজ্জামান ইলিয়াস, নুরুল হুদা; মহাজাগতিক কিউরেটর — মুহম্মদ জাফর ইকবাল।",
  "কবিতা: সোনার তরী, ঐকতান — রবীন্দ্রনাথ; বিদ্রোহী, তাহারেই পড়ে মনে (সুফিয়া কামাল); বনলতা সেন — জীবনানন্দ; ফেব্রুয়ারি ১৯৬৯, আমি কিংবদন্তির কথা বলছি — শামসুর রাহমান; আঠারো বছর বয়স — সুকান্ত; বিভীষণের প্রতি মেঘনাদ — মাইকেল মধুসূদন।",
  "প্রবন্ধ/নাটক: আমার পথ, মানব-কল্যাণ — কাজী নজরুল; সিরাজউদ্দৌলা (নাটক) — সিকান্দার আবু জাফর।"],
  trap: "একই লেখকের দুই কাজ গুলিয়ে যায় (মানিকের পদ্মা নদীর মাঝি বনাম মাসি-পিসি)। চরিত্রের নামই সবচেয়ে শক্ত খুঁটি — চরিত্র → কাজ → লেখক এই ক্রমে মনে রাখো।",
  hook: "‘মজিদ–লালসালু–ওয়ালীউল্লাহ’, ‘কুবের–পদ্মা–মানিক’, ‘অনুপম–অপরিচিতা–রবীন্দ্রনাথ’ — ত্রয়ী ধরে মুখস্থ।",
  ex: ["কল্যাণী কোন গল্পের চরিত্র? অপরিচিতা", "ময়নাদ্বীপ কোন উপন্যাসে? পদ্মা নদীর মাঝি", "‘বিদ্রোহী’ কবিতায় কবি নিজেকে কী বলেছেন? চির-বিদ্রোহী বীর"] },
"bn-dhwani": { rule: [
  "ধ্বনি শোনা যায়, বর্ণ লেখা যায়। বাংলা বর্ণ ৫০টি: স্বরবর্ণ ১১, ব্যঞ্জনবর্ণ ৩৯। মৌলিক স্বরধ্বনি ৭টি: অ, আ, ই, উ, এ, ও, অ্যা।",
  "অর্ধস্বর: ই, উ, এ, ও যখন অন্য স্বরের সঙ্গে মিলে উচ্চারিত হয় (য, ব ধাঁচের)। যৌগিক স্বর: ঐ (ও+ই), ঔ (ও+উ)।",
  "যুক্তবর্ণ ভাঙা: ক্ষ = ক + ষ; জ্ঞ = জ + ঞ; হ্ম = হ + ম; ঙ্গ = ঙ + গ।"],
  trap: "বর্ণসংখ্যা (৫০) আর ধ্বনিসংখ্যা গুলিয়ে যায়। ‘কয়টি মৌলিক স্বরধ্বনি’ = ৭, ‘কয়টি স্বরবর্ণ’ = ১১।",
  hook: "‘শুনলে ধ্বনি, লিখলে বর্ণ।’ ৫০ বর্ণ = ১১ + ৩৯।",
  ex: ["ক্ষমা = ক + ষ + মা", "ঐকতান-এর ঐ যৌগিক স্বর", "ং, ঃ, ঁ — অনুস্বার, বিসর্গ, চন্দ্রবিন্দু"] },
"en-sva": { rule: [
  "Verb সবসময় আসল subject-এর সঙ্গে মিলবে, কাছের শব্দের সঙ্গে না। Subject খুঁজতে ‘of / with / together with’-এর আগের অংশ দেখো।",
  "One of + plural noun + singular verb: One of my friends is here. কিন্তু ‘one of those who’ হলে who-এর verb plural: He is one of those who work hard.",
  "Each / every / either / neither + singular verb: Each of the boys has a pen.",
  "The + adjective = মানুষের দল, plural verb: The poor are suffering. The rich have cars.",
  "Committee/team/family: একক হিসেবে singular, সদস্যরা আলাদা মত দিলে (divided, disagree) plural: The committee were divided in their opinions.",
  "Together with / along with / as well as subject বদলায় না: The teacher, together with his students, is present.",
  "A number of = অনেক, plural verb; The number of = সংখ্যাটা, singular verb।"],
  trap: "Verb-এর ঠিক আগের plural noun দেখে plural verb বসানোই ফাঁদ — ‘One of the students are’ ভুল, subject হলো One।",
  hook: "‘Of-এর আগেরটাই রাজা।’ One of → is, Each of → has, The number of → is।",
  ex: ["Neither of the answers is correct.", "The number of students is increasing, but a number of students are absent.", "Bread and butter is my breakfast (এক খাবার হিসেবে singular)।"] },
"en-prep": { rule: [
  "Preposition মুখস্থ জোড়ায় শিখতে হয়: শব্দ + preposition একসঙ্গে। Charged with (অভিযুক্ত), composed of (গঠিত), aptitude for (দক্ষতা/ঝোঁক), abstain from (বিরত থাকা), absolve from (মুক্ত করা), accused of, guilty of, proud of, fond of, afraid of।",
  "From দল: abstain from, absolve from, refrain from, prevent from, differ from, suffer from।",
  "Of দল: accused of, guilty of, composed of, consist of, proud of, aware of, capable of।",
  "For দল: aptitude for, anxious for, famous for, responsible for, suitable for।",
  "With দল: charged with, satisfied with, busy with, familiar with, angry with (ব্যক্তি) / angry at (বিষয়)।",
  "To দল: accustomed to, addicted to, married to, similar to, superior to, prefer X to Y।"],
  trap: "বাংলা অর্থ ধরে preposition বসালে ভুল হয় — ‘অভিযুক্ত’ শুনে for মনে হলেও charged with। শব্দটা দেখলেই জোড়াটা মনে পড়তে হবে।",
  hook: "দল ধরে মুখস্থ: ‘from দল = দূরে থাকা/মুক্তি’, ‘of দল = দোষ/গঠন’, ‘for দল = যোগ্যতা/কারণ’।",
  ex: ["He was charged with theft but absolved from blame.", "Water is composed of hydrogen and oxygen.", "She has an aptitude for mathematics and abstains from smoking."] },
"en-special": { rule: [
  "Let alone = দূরের কথা: He cannot walk, let alone run. আগের অংশে না-বোধক/অক্ষমতা থাকতেই হবে।",
  "It is time / It is high time + past tense: It is time we went home. (এখনই যাওয়ার সময়, তাই past form।)",
  "Had he... = If he had...-এর উল্টানো রূপ: Had he come, I would have helped. Would rather + subject + past: I would rather you stayed.",
  "As though / as if + were (অবাস্তব): He talks as though he were a king.",
  "Not only বাক্যের শুরুতে এলে inversion: Not only did he come, but he also helped. No sooner...than, Hardly...when একই ধাঁচ।",
  "Lest + should: Walk carefully lest you should fall. Unless = if not, তাই unless-এর পর not বসে না।"],
  trap: "It is time-এর পর present tense বসানো ফাঁদ; as though-এর পর was বসানো ফাঁদ (were হবে)। Inversion-এ auxiliary subject-এর আগে আসে — অপশনে সোজা ক্রম থাকলে সেটা ভুল।",
  hook: "‘Time হলে past, as though হলে were, শুরুতে Not only হলে উল্টাও।’",
  ex: ["It is high time you started studying.", "Had I known, I would not have gone.", "Not only is she intelligent, but she is also kind."] },
"en-narration": { rule: [
  "Reporting verb past হলে ভেতরের tense এক ধাপ পেছায়: present → past, past → past perfect, will → would, can → could।",
  "Pronoun বদলায় বক্তা অনুযায়ী: I → he/she, my → his/her, you → শ্রোতা অনুযায়ী। Time/place: now → then, today → that day, tomorrow → the next day, here → there, ago → before।",
  "প্রশ্ন হলে asked + if/whether (yes-no) বা wh-word; word order সোজা হয়, question mark থাকে না: He asked where I lived.",
  "আদেশ/অনুরোধ: told/ordered/requested + object + to + verb; নিষেধে not to।",
  "চিরসত্য/অভ্যাস হলে tense বদলায় না: He said that the sun rises in the east."],
  trap: "Pronoun আর time word বদলাতে ভুলে যাওয়াই প্রধান ফাঁদ। আর indirect প্রশ্নে ‘where did I live’ ধাঁচের উল্টানো order রাখা ভুল।",
  hook: "‘Tense পেছাও, pronoun ঘোরাও, time সরাও।’ তিনটা চেক প্রতিবার।",
  ex: ["Direct: He said, \"I am busy today.\" → Indirect: He said that he was busy that day.", "Direct: \"Where do you live?\" → He asked where I lived.", "Direct: \"Please help me.\" → She requested me to help her."] },
"en-verbform": { rule: [
  "কিছু verb-এর পর gerund (-ing) বসে: deny, avoid, enjoy, finish, mind, suggest, admit + -ing: He denied stealing the money.",
  "কিছু verb-এর পর to + verb: want, decide, hope, promise, refuse, agree + to do।",
  "To থাকলেই infinitive না — accustomed to, addicted to, look forward to, with a view to-এর পর -ing: He is accustomed to getting up early.",
  "Modal-এর পর base form: can/must/should + do; ought to + do।",
  "Since/for + perfect continuous ধাঁচ: He has been reading since morning. Yesterday দেখলে past simple।"],
  trap: "‘Accustomed to get up’ ফাঁদ — এখানে to preposition, তাই getting। Deny-এর পর to steal-ও ফাঁদ, হবে stealing।",
  hook: "‘Deny-avoid-enjoy-mind = -ing; accustomed to = -ing; want-decide-hope = to।’",
  ex: ["She avoided meeting him.", "I look forward to hearing from you.", "He refused to answer but admitted making a mistake."] },
"en-correct": { rule: [
  "Correct sentence-এ একটা মাত্র ভুল লুকানো থাকে। প্রতিটা অপশনে আলাদা আলাদা জায়গা পরীক্ষা করো: verb form, preposition, article, comparison, pronoun।",
  "Double comparative ভুল: more better না, শুধু better। One of the + superlative + plural noun: one of the best students।",
  "Each other (দুজন) বনাম one another (দুইয়ের বেশি); between (দুই) বনাম among (অনেক)।",
  "Unless-এর পর not নয়; although-এর সঙ্গে but নয়; because-এর সঙ্গে so নয় — জোড়া conjunction একসঙ্গে বসে না।"],
  trap: "শুনতে ঠিক লাগা বাক্যটাই প্রায়ই ভুল — কানে না, নিয়মে যাচাই করো। তিনটা অপশনে একই ভুল থাকলে চতুর্থটাই উত্তর হওয়ার সম্ভাবনা বেশি।",
  hook: "‘এক বাক্য, এক ভুল।’ প্রতিটা অপশনের ভুলের জায়গাটা আঙুল দিয়ে দেখাও, তারপর বাছো।",
  ex: ["ভুল: He is more smarter than me. ঠিক: He is smarter than I am.", "ভুল: Although he was ill, but he came. ঠিক: Although he was ill, he came.", "ভুল: Unless you do not work hard... ঠিক: Unless you work hard..."] },
"en-idioms": { rule: [
  "Idiom-এর অর্থ আক্ষরিক না, বাগধারার মতোই জোড়া মুখস্থ: at sixes and sevens = বিশৃঙ্খল; a blessing in disguise = ছদ্মবেশী আশীর্বাদ; break the ice = জড়তা ভাঙা; hit the books = পড়তে বসা।",
  "বাক্যে প্রয়োগ থাকলে প্রসঙ্গ থেকে ভাব ধরো — ইতিবাচক না নেতিবাচক, সেটা দিয়েই দুটো অপশন বাদ যায়।"],
  trap: "আক্ষরিক অর্থের অপশন ফাঁদ। ‘Raining cats and dogs’ মানে প্রাণী পড়ছে না, মুষলধারে বৃষ্টি।",
  hook: "Idiom-এর ছবি বানাও: বরফ ভাঙা = প্রথম কথা বলার জড়তা ভাঙা।",
  ex: ["Once in a blue moon = কদাচিৎ", "Cost an arm and a leg = খুব দামি", "Under the weather = অসুস্থ বোধ করা"] },
"en-vocab": { rule: [
  "Antonym/synonym-এ মাত্রা মেলাও: huge-এর synonym enormous, শুধু big নয় সব জায়গায়।",
  "Root/prefix ধরে অর্থ আন্দাজ: bene- = ভালো (benefit), mal- = খারাপ (malice), -phobia = ভয়, -cide = হত্যা (homicide), omni- = সব (omnipotent)।",
  "One-word: যে সব জানে = omniscient; যে মাংস খায় না = vegetarian; হাতে লেখা পাণ্ডুলিপি = manuscript; যে নিজের দেশ ছেড়ে থাকে = expatriate।",
  "Spelling: -ible/-able, ie/ei (receive-এ c-এর পর ei), double letter (accommodate, committee) — চোখে দেখে মুখস্থ তালিকা।",
  "Vocabulary in context: শব্দটা বাক্যে বসিয়ে দেখো কোন অর্থে খাটে, পরিচিত অর্থটা নাও হতে পারে।"],
  trap: "দেখতে একই রকম শব্দ ফাঁদ: affect (verb) বনাম effect (noun); principal (প্রধান/অধ্যক্ষ) বনাম principle (নীতি)।",
  hook: "‘Root জানলে অজানা শব্দও ধরা যায়।’ bene/mal/omni/phobia — এই চারটা আগে।",
  ex: ["Candid-এর synonym frank; antonym evasive", "A person who loves mankind = philanthropist", "Receive: c-এর পর ei, বাকি জায়গায় ie (believe)"] },
"en-passage": { rule: [
  "আগে প্রশ্ন পড়ো, তারপর passage-এ উত্তর খোঁজো। পুরো passage মুখস্থ পড়ার সময় নেই।",
  "Vocab-in-context: শব্দের আগের-পরের বাক্য থেকে অর্থ আন্দাজ করো, তারপর অপশন বসিয়ে যাচাই করো।",
  "EXCEPT / NOT TRUE প্রশ্নে তিনটা অপশন passage-এ সত্য থাকবে, একটা থাকবে না বা উল্টো থাকবে — সেটাই উত্তর। প্রতিটা অপশনের পাশে টিক/ক্রস দাও।",
  "Main idea প্রশ্নে খুব সংকীর্ণ (একটা detail) আর খুব বিস্তৃত অপশন বাদ দাও; মাঝের, পুরো passage জুড়ে থাকা ভাবটাই উত্তর।",
  "Inference প্রশ্নে passage-এর বাইরের জ্ঞান না, passage-এর তথ্য থেকে যুক্তি।"],
  trap: "EXCEPT প্রশ্নে তাড়াহুড়ো করে প্রথম সত্য অপশনটা দাগানোই সবচেয়ে বড় ফাঁদ। প্রশ্নে EXCEPT/NOT দেখলেই আন্ডারলাইন করো।",
  hook: "‘EXCEPT দেখলে উল্টো খোঁজো: তিনটা সত্য, একটা মিথ্যা — মিথ্যাটাই উত্তর।’",
  ex: ["প্রশ্ন: Which is NOT mentioned? → তিনটা passage-এ আছে, যেটা নেই সেটাই দাগাও।", "শব্দের অর্থ না জানলে বাক্যের ভাব ইতিবাচক/নেতিবাচক কিনা দেখে দুটো অপশন বাদ দাও।"] },
"en-voice": { rule: [
  "Passive = be verb (tense অনুযায়ী) + past participle। Object সামনে আসে, subject by দিয়ে পেছনে (দরকার হলে)।",
  "Tense মেলাও: writes → is written; wrote → was written; has written → has been written; will write → will be written; is writing → is being written।",
  "দুই object থাকলে যেকোনো একটা সামনে আনা যায়: He gave me a book → I was given a book / A book was given to me।",
  "Imperative passive: Let + object + be + participle: Let the door be opened."],
  trap: "Be verb-এর tense ভুল করাই ফাঁদ — মূল বাক্য past হলে was/were, perfect হলে been যোগ হবে।",
  hook: "‘Object আগে, be + participle, by পরে।’ Tense মূল বাক্যেরটাই।",
  ex: ["Active: She has finished the work. → Passive: The work has been finished by her.", "Active: Open the window. → Let the window be opened."] },
"en-tag": { rule: [
  "বাক্য positive হলে tag negative, negative হলে tag positive। Auxiliary verb-টাই tag-এ ফিরে আসে, subject pronoun হয়।",
  "Auxiliary না থাকলে do/does/did: He plays well, doesn't he? She came late, didn't she?",
  "বিশেষ: I am → aren't I? Let's → shall we? Imperative → will you? Nobody/everybody থাকলে tag-এ they।",
  "Never/hardly/seldom থাকলে বাক্য negative ধরা হয়, tag positive: He never lies, does he?"],
  trap: "I am-এর tag ‘amn't I’ ফাঁদ — সঠিক aren't I। Never-ওয়ালা বাক্যে negative tag দেওয়াও ফাঁদ।",
  hook: "‘Positive বাক্য, negative tag; auxiliary ধার করো।’",
  ex: ["You are a student, aren't you?", "Let's go, shall we?", "Nobody came, did they?"] },
"en-articles": { rule: [
  "A/an: অনির্দিষ্ট একটা, প্রথম উল্লেখ। An হয় vowel sound-এর আগে: an hour (h silent), a university (yu sound), an honest man।",
  "The: নির্দিষ্ট, দ্বিতীয় উল্লেখ, একমাত্র জিনিস (the sun), নদী/সাগর/পত্রিকা (the Padma, the Daily Star), superlative-এর আগে (the best)।",
  "Article বসে না: সাধারণ অর্থে plural/uncountable (Water is life), ভাষা/বিষয়ের নাম, খেলার নাম।"],
  trap: "বানান দেখে a/an বাছা ফাঁদ — শব্দের ধ্বনি দেখো: a one-eyed man (wa sound), an MA (em sound)।",
  hook: "‘ধ্বনি শোনো, বানান না।’ Hour = আওয়ার → an; University = ইউ → a।",
  ex: ["He is an honest man but a university student.", "The Padma is a big river.", "Honesty is the best policy."] },
"en-degree": { rule: [
  "Positive: as + adjective + as; Comparative: adjective-er/more + than; Superlative: the + adjective-est/most।",
  "এক syllable হলে -er/-est (tall, taller, tallest); লম্বা শব্দে more/most (more beautiful)।",
  "অনিয়মিত: good–better–best; bad–worse–worst; far–farther–farthest; little–less–least।",
  "Than-এর পর pronoun: than I (am) আনুষ্ঠানিক রূপ; পরীক্ষায় than me-ও আসে প্রসঙ্গ অনুযায়ী — অপশনে দুটো থাকলে than I বাছো।"],
  trap: "Double comparative (more better) আর superlative-এর আগে the ভুলে যাওয়া ফাঁদ।",
  hook: "‘ছোট শব্দে -er, লম্বা শব্দে more; সবার সেরায় the।’",
  ex: ["Dhaka is bigger than Rajshahi.", "He is the most intelligent boy in the class.", "No other metal is as useful as iron."] },
"en-phrasal": { rule: [
  "Phrasal verb জোড়া মুখস্থ: look after = দেখাশোনা; look into = তদন্ত; look up = খুঁজে দেখা/উন্নতি; put off = স্থগিত; put up with = সহ্য করা; give up = ছেড়ে দেওয়া; bring up = লালন করা; call off = বাতিল; run out of = ফুরিয়ে যাওয়া।",
  "একই verb-এর particle বদলালে অর্থ পুরো বদলে যায় — look after বনাম look into।"],
  trap: "Verb-এর মূল অর্থ ধরে আন্দাজ ফাঁদ — put off মানে ‘রাখা বন্ধ’ না, স্থগিত করা।",
  hook: "Particle ধরে দল বানাও: up = শেষ/উপরে (give up, bring up), off = বন্ধ/দূরে (call off, put off)।",
  ex: ["The meeting was put off till Monday.", "She looks after her younger brother.", "We ran out of time."] },
"en-phraseclause": { rule: [
  "Phrase: শব্দের দল, subject-verb নেই (in the morning)। Clause: subject + verb আছে (when he came)।",
  "Independent clause একা দাঁড়াতে পারে; dependent clause পারে না (because he was ill)।"],
  trap: "Verb-এর -ing রূপ দেখলেই clause ভাবা ফাঁদ — subject না থাকলে phrase।",
  hook: "‘Subject + verb থাকলে clause, না থাকলে phrase।’",
  ex: ["Walking in the garden (phrase) — I saw him.", "When the bell rang (dependent clause), we left."] },
"gk-constitution": { rule: [
  "সংবিধান প্রশ্নে অনুচ্ছেদ নম্বর জোড়া ধরে মুখস্থ: অনুচ্ছেদ ৩৬ = চলাফেরার স্বাধীনতা; ৭৭ = ন্যায়পাল (Ombudsman); ২৭ = আইনের দৃষ্টিতে সমতা; ৩৯ = চিন্তা ও বাক্‌স্বাধীনতা; ৪১ = ধর্মীয় স্বাধীনতা; ১৭ = অবৈতনিক ও বাধ্যতামূলক শিক্ষা।",
  "কাঠামো: গণপরিষদে গৃহীত ৪ নভেম্বর ১৯৭২, কার্যকর ১৬ ডিসেম্বর ১৯৭২। ভাগ ১১টি, অনুচ্ছেদ ১৫৩টি।",
  "মূলনীতি চারটি: জাতীয়তাবাদ, সমাজতন্ত্র, গণতন্ত্র, ধর্মনিরপেক্ষতা।"],
  trap: "কাছাকাছি অনুচ্ছেদ নম্বর ফাঁদ (৩৬ বনাম ৩৯)। নম্বর-বিষয় জোড়াটা এক লাইনে মুখস্থ করো, আলাদা আলাদা না।",
  hook: "‘৩৬ চলাফেরা, ৩৯ কথা, ৪১ ধর্ম, ৭৭ ন্যায়পাল।’",
  ex: ["অনুচ্ছেদ ৭৭-এ কোন পদ? ন্যায়পাল", "সংবিধান কার্যকর হয় কবে? ১৬ ডিসেম্বর ১৯৭২"] },
"gk-muktijuddha": { rule: [
  "সময়রেখা ধরে মুখস্থ: ৭ মার্চ ভাষণ → ২৫ মার্চ অপারেশন সার্চলাইট → ২৬ মার্চ স্বাধীনতা ঘোষণা → ১০ এপ্রিল মুজিবনগর সরকার গঠন → ১৭ এপ্রিল শপথ → ১৬ ডিসেম্বর বিজয়।",
  "সেক্টর ১১টি; সর্বাধিনায়ক জেনারেল এম এ জি ওসমানী; ৭ বীরশ্রেষ্ঠ; বীর প্রতীক/বিক্রম/উত্তম খেতাবের ক্রম।",
  "ব্যক্তি-ভূমিকা জোড়া: তাজউদ্দীন আহমদ = প্রথম প্রধানমন্ত্রী; সৈয়দ নজরুল ইসলাম = অস্থায়ী রাষ্ট্রপতি; এ এইচ এম কামারুজ্জামান, এম মনসুর আলী, খন্দকার মোশতাক।"],
  trap: "১০ এপ্রিল (সরকার গঠন) বনাম ১৭ এপ্রিল (শপথ) গুলিয়ে যায়। তারিখ দুটো জোড়ায় মনে রাখো।",
  hook: "‘৭–২৫–২৬ মার্চ, ১০–১৭ এপ্রিল, ১৬ ডিসেম্বর’ — ছয় তারিখের শিকল।",
  ex: ["মুজিবনগর সরকারের প্রধানমন্ত্রী কে? তাজউদ্দীন আহমদ", "মুক্তিযুদ্ধে সেক্টর কয়টি? ১১টি"] },
"gk-language": { rule: [
  "১৯৪৮: ধীরেন্দ্রনাথ দত্ত গণপরিষদে বাংলার দাবি; ১৯৫২: ২১ ফেব্রুয়ারি গুলিতে শহিদ সালাম, বরকত, রফিক, জব্বার; ১৯৫৬: সংবিধানে বাংলা রাষ্ট্রভাষা; ১৯৯৯: ইউনেস্কো ২১ ফেব্রুয়ারিকে আন্তর্জাতিক মাতৃভাষা দিবস ঘোষণা (কার্যকর ২০০০ থেকে)।"],
  trap: "ঘোষণার সাল (১৯৯৯) বনাম প্রথম পালন (২০০০) ফাঁদ।",
  hook: "‘৪৮ দাবি, ৫২ রক্ত, ৫৬ স্বীকৃতি, ৯৯ বিশ্ব।’",
  ex: ["বাংলা রাষ্ট্রভাষার স্বীকৃতি পায় কোন সালে? ১৯৫৬ (পাকিস্তানের সংবিধানে)"] },
"gk-intlorg": { rule: [
  "সংস্থা–সদর দপ্তর জোড়া মুখস্থ: জাতিসংঘ–নিউইয়র্ক; ইউনেস্কো–প্যারিস; WHO–জেনেভা; WTO–জেনেভা; IMF–ওয়াশিংটন ডিসি; বিশ্বব্যাংক–ওয়াশিংটন ডিসি; ADB–ম্যানিলা; AIIB–বেইজিং; সার্ক–কাঠমান্ডু; ওআইসি–জেদ্দা; আসিয়ান–জাকার্তা।",
  "প্রতিষ্ঠার সাল জোড়া: জাতিসংঘ ১৯৪৫, সার্ক ১৯৮৫, WTO ১৯৯৫, AIIB ২০১৬ (কার্যকর)।",
  "আন্তর্জাতিক দিবস: ২১ ফেব্রুয়ারি মাতৃভাষা, ৮ মার্চ নারী, ২২ এপ্রিল ধরিত্রী, ৫ জুন পরিবেশ, ১০ ডিসেম্বর মানবাধিকার।"],
  trap: "ADB (ম্যানিলা) বনাম AIIB (বেইজিং) আর IMF বনাম বিশ্বব্যাংক (দুটোই ওয়াশিংটন) গুলিয়ে যায়। জোড়া ধরে পড়ো।",
  hook: "‘ADB ম্যানিলা, AIIB বেইজিং; টাকার দুই ব্যাংক ওয়াশিংটনে।’",
  ex: ["সার্কের সদর দপ্তর কোথায়? কাঠমান্ডু", "বিশ্ব পরিবেশ দিবস কবে? ৫ জুন"] },
"gk-bdgeo": { rule: [
  "নদী জোড়া: পদ্মা (গঙ্গার শাখা), যমুনা (ব্রহ্মপুত্রের শাখা), মেঘনা — তিনের মিলন চাঁদপুরের কাছে। সবচেয়ে দীর্ঘ নদী সুরমা-মেঘনা ধাঁচের হিসাব প্রশ্নভেদে বদলায়, অপশন দেখে ঠিক করো।",
  "বিভাগ ৮টি, জেলা ৬৪টি। সবচেয়ে বড় জেলা রাঙ্গামাটি, ছোট নারায়ণগঞ্জ (আয়তনে)। সর্বোচ্চ শৃঙ্গ তাজিংডং/বিজয় বিতর্কিত — প্রশ্নে যেটা চায় সেটা দেখো।",
  "হাওর: হাকালুকি সবচেয়ে বড়; বিল: চলন বিল; দ্বীপ: সেন্ট মার্টিন একমাত্র প্রবাল দ্বীপ, ভোলা সবচেয়ে বড় দ্বীপ।"],
  trap: "‘সবচেয়ে বড়’ প্রশ্নে আয়তন না জনসংখ্যা — প্রশ্নের শব্দটা পড়ো।",
  hook: "‘পদ্মা-যমুনা-মেঘনা চাঁদপুরে মেলে; ৮ বিভাগ ৬৪ জেলা।’",
  ex: ["বাংলাদেশের একমাত্র প্রবাল দ্বীপ কোনটি? সেন্ট মার্টিন", "সবচেয়ে বড় হাওর কোনটি? হাকালুকি"] },
"gk-worldgeo": { rule: [
  "জলপ্রপাত: অ্যাঞ্জেল (ভেনেজুয়েলা, সবচেয়ে উঁচু), নায়াগ্রা (যুক্তরাষ্ট্র-কানাডা), ভিক্টোরিয়া (জাম্বিয়া-জিম্বাবুয়ে), ইগুয়াজু (আর্জেন্টিনা-ব্রাজিল)।",
  "নদী/হ্রদ: নীল দীর্ঘতম ধাঁচের প্রশ্নে আমাজন বনাম নীল বিতর্ক — অপশন অনুযায়ী; বৈকাল গভীরতম হ্রদ, কাস্পিয়ান বৃহত্তম হ্রদ।",
  "প্রণালী: বসফরাস তুরস্কে (ইউরোপ-এশিয়া), মালাক্কা মালয়েশিয়া-ইন্দোনেশিয়া, জিব্রাল্টার স্পেন-মরক্কো।",
  "রাজধানী-মুদ্রা জোড়া দেশ ধরে মুখস্থ করো, আলাদা তালিকা না।"],
  trap: "বসফরাস বনাম দার্দানেলিস দুটোই তুরস্কে — কোনটা কোন সাগর জোড়ে, সেটা ফাঁদ।",
  hook: "‘অ্যাঞ্জেল সবচেয়ে উঁচু, ভিক্টোরিয়া সবচেয়ে চওড়া ধাঁচের।’",
  ex: ["বৈকাল হ্রদ কোন দেশে? রাশিয়া", "জিব্রাল্টার প্রণালী কোন দুই মহাদেশ আলাদা করে? ইউরোপ-আফ্রিকা"] },
"gk-science": { rule: [
  "একক জোড়া: বল–নিউটন, শক্তি/কাজ–জুল, ক্ষমতা–ওয়াট, চাপ–প্যাসকেল, কম্পাঙ্ক–হার্টজ।",
  "ভিটামিন: A–রাতকানা, C–স্কার্ভি, D–রিকেট, B1–বেরিবেরি। রক্তের গ্রুপে সর্বজনীন দাতা O নেগেটিভ, গ্রহীতা AB পজিটিভ।",
  "আবিষ্কারক জোড়া: টেলিফোন–গ্রাহাম বেল, বাল্ব–এডিসন, পেনিসিলিন–ফ্লেমিং, আপেক্ষিকতা–আইনস্টাইন।"],
  trap: "শক্তি (জুল) বনাম ক্ষমতা (ওয়াট) গুলিয়ে যায় — ক্ষমতা মানে সময়ে শক্তি।",
  hook: "‘বল নিউটন, কাজ জুল, ক্ষমতা ওয়াট।’",
  ex: ["স্কার্ভি কোন ভিটামিনের অভাবে? C", "সর্বজনীন রক্তদাতা কোন গ্রুপ? O নেগেটিভ"] },
"gk-sports": { rule: [
  "খেলা–শিরোপা/মাঠ জোড়া: ক্রিকেট বিশ্বকাপ, ফুটবল বিশ্বকাপ (৪ বছর পরপর), অলিম্পিক (৪ বছর), এশিয়ান গেমস।",
  "বাংলাদেশের অর্জন সালসহ জোড়া মুখস্থ: টেস্ট মর্যাদা ২০০০, প্রথম টেস্ট ভারতের বিপক্ষে।"],
  trap: "আয়োজক দেশ আর বিজয়ী দেশ গুলিয়ে যায় — প্রশ্নে কোনটা চাইছে পড়ো।",
  hook: "সাল-আয়োজক-বিজয়ী ত্রয়ী ধরে মুখস্থ।",
  ex: ["বাংলাদেশ টেস্ট মর্যাদা পায় কবে? ২০০০ সালে"] },
"gk-ict": { rule: [
  "সংক্ষেপের পূর্ণরূপ জোড়া: CPU, RAM, ROM, URL, HTTP, WWW, AI, ICT।",
  "প্রজন্ম: প্রথম ভ্যাকুয়াম টিউব, দ্বিতীয় ট্রানজিস্টর, তৃতীয় IC, চতুর্থ মাইক্রোপ্রসেসর।",
  "সংখ্যা পদ্ধতি: বাইনারি (২), অক্টাল (৮), দশমিক (১০), হেক্সাডেসিমাল (১৬)।"],
  trap: "RAM (অস্থায়ী) বনাম ROM (স্থায়ী) উল্টে যায়।",
  hook: "‘RAM ভুলে যায়, ROM মনে রাখে।’",
  ex: ["কম্পিউটারের মস্তিষ্ক কোনটি? CPU", "হেক্সাডেসিমালে ভিত্তি কত? ১৬"] },
"gk-economy": { rule: [
  "প্রতিষ্ঠান জোড়া: বাংলাদেশ ব্যাংক (কেন্দ্রীয়, ১৯৭১), অর্থমন্ত্রণালয়, NBR (রাজস্ব), BSEC (পুঁজিবাজার)।",
  "ধারণা: GDP দেশের ভেতরের উৎপাদন, GNP নাগরিকদের আয়সহ; মুদ্রাস্ফীতি মানে দাম বাড়া, টাকার মান কমা।",
  "LDC থেকে উত্তরণের তারিখ ২৪ নভেম্বর ২০২৯ — এই তারিখটা পাকা রাখো।"],
  trap: "GDP বনাম GNP আর অর্থবছর (জুলাই-জুন) বনাম ক্যালেন্ডার বছর ফাঁদ।",
  hook: "‘GDP দেশে, GNP দেশের মানুষে।’",
  ex: ["বাংলাদেশের অর্থবছর কখন শুরু? ১ জুলাই", "কেন্দ্রীয় ব্যাংক কোনটি? বাংলাদেশ ব্যাংক"] },
"gk-ancient": { rule: [
  "সময়রেখা: মৌর্য → গুপ্ত → পাল (বৌদ্ধ, মহীপাল, রামপাল) → সেন (বল্লাল সেন, লক্ষ্মণ সেন) → মুসলিম শাসন (বখতিয়ার খলজি ১২০৪) → মুঘল → ব্রিটিশ।",
  "ব্যক্তি-কাজ জোড়া: শশাঙ্ক গৌড়ের রাজা, হর্ষবর্ধন, আকবর (দীন-ই-ইলাহি), শের শাহ (গ্র্যান্ড ট্রাঙ্ক রোড)।"],
  trap: "পাল বনাম সেন ক্রম উল্টে যায় — পাল আগে, সেন পরে।",
  hook: "‘পালের পর সেন, সেনের পর খলজি।’",
  ex: ["বাংলায় মুসলিম শাসনের সূচনা করেন কে? বখতিয়ার খলজি", "গ্র্যান্ড ট্রাঙ্ক রোড নির্মাণ করেন কে? শের শাহ"] },
"gk-ru": { rule: [
  "রাজশাহী বিশ্ববিদ্যালয় প্রতিষ্ঠা ১৯৫৩, কার্যক্রম শুরু ১৯৫৪ ধাঁচের তারিখ জোড়া যাচাই করে মুখস্থ রাখো। মতিহার ক্যাম্পাস, পদ্মা তীরে।"],
  trap: "প্রতিষ্ঠার সাল আর প্রথম ভর্তির সাল আলাদা হতে পারে — প্রশ্নের শব্দ পড়ো।",
  hook: "‘RU মানেই মতিহার, পদ্মার পাড়।’",
  ex: ["রাবি কোন নদীর তীরে? পদ্মা"] },
"gk-math": { rule: [
  "সিরিজে আগে পার্থক্য দেখো, তারপর অনুপাত, তারপর বর্গ/ঘন। ২, ৬, ১২, ২০ = n²+n ধাঁচ।",
  "শতকরা/অনুপাতে ভিত্তি কোনটা সেটা ঠিক করো — ‘কার সাপেক্ষে’ সেটাই ফাঁদ।"],
  trap: "তাড়াহুড়োয় প্রথম পার্থক্য দেখেই উত্তর দাগানো ফাঁদ; দুই ধাপ যাচাই করো।",
  hook: "‘পার্থক্য, অনুপাত, বর্গ — এই ক্রমে খোঁজো।’",
  ex: ["৩, ৯, ২৭, ৮১, ? = ২৪৩ (×৩)", "৫, ১০, ২০, ৪০, ? = ৮০ (×২)"] }
};

/* ---------- helpers ---------- */
function chapterEsc(s, H) { return H.esc(s); }
function firstSentence(s) {
  var t = String(s || "").trim();
  var m = t.match(/^[^।.!?]+[।.!?]?/);
  return m ? m[0].trim() : t;
}
function shortQ(q) {
  var t = String(q.question || "").replace(/\s+/g, " ").trim();
  return t.length > 90 ? t.slice(0, 90) + "…" : t;
}
function fallbackTeaching(cluster, items) {
  var rules = [];
  items.forEach(function (it) {
    var e = String(it.q.explanation || "").trim();
    if (e && rules.indexOf(e) === -1 && rules.length < 5) rules.push(e);
  });
  if (!rules.length) rules.push("এই টপিকের প্রশ্নগুলো তথ্যভিত্তিক — সঠিক উত্তরগুলো জোড়া ধরে মুখস্থ করাই রাস্তা। নিচের ‘এক নজরে’ তালিকাটা বারবার পড়ো।");
  var wrong = items.filter(function (i) { return i.info.status === "wrong"; }).length;
  var skip = items.length - wrong;
  return {
    rule: rules,
    trap: wrong && skip
      ? "এই ক্লাস্টারে " + wrong + "টা ভুল আর " + skip + "টা skip — ভুলগুলোতে কাছাকাছি অপশন ফাঁদ পেতেছে, skipগুলোতে তথ্যটা জানা ছিল না। দুটোরই ওষুধ এক: সঠিক জোড়াটা মুখস্থ লাইনে বেঁধে ফেলা।"
      : wrong
        ? "এই ক্লাস্টারে " + wrong + "টা ভুল — কাছাকাছি অপশন দেখে তাড়াহুড়োয় দাগানোই ফাঁদ। অপশন বাছার আগে সঠিক জোড়াটা মনে মনে বলো।"
        : "এই ক্লাস্টারে " + skip + "টা skip — তথ্যটা জানা ছিল না বলে ছেড়ে দিয়েছ। Skip করা ঠিক ছিল (নেগেটিভ মার্ক বাঁচে), এখন তথ্যটা মুখস্থ করে ফেললেই পরের বার নম্বর।",
    hook: "নিচের ‘এক নজরে’ তালিকার প্রতিটা লাইন জোড়া ধরে মুখস্থ করো — প্রশ্নের ইঙ্গিত দেখলেই উত্তর মুখে আসতে হবে।",
    ex: items.slice(0, 3).map(function (it) {
      return shortQ(it.q) + " → " + it.q.options[it.q.answer];
    })
  };
}

/* Active errors = store.errors keys (same source as Errors badge/retry).
   Picked/status from the latest attempt that touched the question. */
function chapterItems(H) {
  var store = H.loadStore();
  var latest = {};
  store.attempts.forEach(function (a) {
    (a.perQuestion || []).forEach(function (p) {
      latest[p.id] = { status: p.status, picked: p.picked, setTitle: a.title };
    });
  });
  var items = [], missing = 0;
  Object.keys(store.errors).forEach(function (id) {
    var q = store.questions[id];
    if (!q) { missing++; return; }
    var info = latest[id] || { status: store.errors[id].lastStatus === "skipped" ? "skipped" : "wrong", picked: null, setTitle: "" };
    if (info.status === "correct") {
      /* answered right once in a set but not yet cleared by drill rule:
         keep in chapter as wrong/skip history until it graduates */
      info = { status: store.errors[id].lastStatus === "skipped" ? "skipped" : "wrong", picked: null, setTitle: info.setTitle };
    }
    items.push({ q: q, info: info, cluster: clusterFor(q) });
  });
  return { items: items, missing: missing, totalActive: Object.keys(store.errors).length };
}

function teachingHTML(cluster, items, H) {
  var t = TEACHING[cluster.key] || fallbackTeaching(cluster, items);
  return '<div class="teach">' +
    '<h4>📘 আগে নিয়মটা বুঝো</h4><ul class="tight">' +
    t.rule.map(function (r) { return "<li>" + H.esc(r) + "</li>"; }).join("") + "</ul>" +
    '<div class="teach-trap"><strong>⚠️ ফাঁদটা কোথায়:</strong> ' + H.esc(t.trap) + "</div>" +
    '<div class="teach-hook"><strong>🧠 মনে রাখার কৌশল:</strong> ' + H.esc(t.hook) + "</div>" +
    '<h4>✏️ নতুন উদাহরণ</h4><ul class="tight">' +
    t.ex.map(function (e) { return "<li>" + H.esc(e) + "</li>"; }).join("") + "</ul></div>";
}
function glanceHTML(items, H) {
  return '<div class="glance"><h4>👀 এক নজরে — সঠিক তথ্যগুলো</h4><ul class="tight">' +
    items.map(function (it) {
      return "<li>" + H.esc(shortQ(it.q)) + " → <strong>" + H.esc(it.q.options[it.q.answer]) + "</strong></li>";
    }).join("") + "</ul></div>";
}
function chapterCardHTML(it, H) {
  var q = it.q, info = it.info;
  var correct = q.options[q.answer];
  var mine = info.status === "wrong" && info.picked != null
    ? '<div class="ans mine">✘ তোমার উত্তর: <strong>' + H.esc(q.options[info.picked]) + "</strong></div>"
    : '<div class="ans skip">⏭️ তুমি skip করেছিলে</div>';
  var whyWrong = info.status === "wrong" && info.picked != null
    ? "তুমি ‘" + q.options[info.picked] + "’ বেছেছিলে — দেখতে কাছাকাছি হলেও নিয়ম/তথ্য অনুযায়ী ওটা খাটে না। সঠিক জোড়াটা হলো ‘" + correct + "’।"
    : "Skip মানে তখন নিশ্চিত ছিলে না — সিদ্ধান্তটা ঠিক ছিল, নেগেটিভ মার্ক বেঁচেছে। এখন তথ্যটা পাকা করে ফেলো, পরের বার এটা নম্বর দেবে।";
  var searchText = (q.question + " " + q.options.join(" ") + " " + q.topic + " " + (q.explanation || "")).toLowerCase();
  return '<article class="errcard" data-search="' + H.esc(searchText) + '">' +
    '<div class="qmeta"><span>' + H.esc(q.topic) + (info.setTitle ? ' <span class="muted">(' + H.esc(info.setTitle) + ")</span>" : "") + "</span>" +
    (info.status === "wrong" ? '<span class="pill danger">✘ Wrong −0.25</span>' : '<span class="pill warn">Skip 0</span>') + "</div>" +
    '<div class="errq">' + H.esc(q.question) + "</div>" + mine +
    '<div class="ans right">✔ সঠিক উত্তর: <strong>' + H.esc(correct) + "</strong></div>" +
    '<div class="why"><strong>কেন সঠিক:</strong> ' + H.esc(q.explanation || "সঠিক উত্তর উপরে দেওয়া আছে।") +
    "<br><strong>কেন ভুল হলো:</strong> " + H.esc(whyWrong) + "</div>" +
    '<div class="memoline">📌 মুখস্থ লাইন: <strong>' + H.esc(correct) + "</strong> — " + H.esc(firstSentence(q.explanation)) + "</div>" +
    "</article>";
}

/* ---------- main render ---------- */
function renderChapter(app, H) {
  var data = chapterItems(H);
  var items = data.items;
  if (data.missing > 0 && H.ensureQuestions && !renderChapter._ensured) {
    renderChapter._ensured = true;
    app.innerHTML = '<div class="card"><p class="muted">ভুলের অধ্যায় সাজাচ্ছি…</p></div>';
    H.ensureQuestions().then(function () { renderChapter(app, H); }).catch(function () { renderChapter(app, H); });
    return;
  }
  var done = chapterLoadDone().done;
  var wrongN = items.filter(function (i) { return i.info.status === "wrong"; }).length;
  var skipN = items.length - wrongN;

  /* group: section -> cluster, clusters sorted by error count desc */
  var sections = ["bangla", "english", "gk"];
  var bySection = {};
  sections.forEach(function (s) { bySection[s] = {}; });
  items.forEach(function (it) {
    var bucket = bySection[it.q.section] || (bySection[it.q.section] = {});
    if (!bucket[it.cluster.key]) bucket[it.cluster.key] = { cluster: it.cluster, items: [] };
    bucket[it.cluster.key].items.push(it);
  });
  var allClusters = [];
  sections.forEach(function (s) {
    Object.keys(bySection[s]).forEach(function (k) { allClusters.push(bySection[s][k]); });
  });
  var doneClusters = allClusters.filter(function (c) { return done[c.cluster.key]; }).length;
  var pct = allClusters.length ? Math.round(doneClusters / allClusters.length * 100) : 0;

  var html = '<div class="card chapter-head"><h2>📖 ভুলের অধ্যায়</h2>' +
    "<p>তোমার সব mock ভুল আর skip এখানে অধ্যায়ের মতো সাজানো — টপিক ধরে, নিয়ম বুঝিয়ে, মুখস্থ লাইনসহ। " +
    "<strong>নতুন set দিলেই নতুন ভুল নিজে নিজে এখানে ঢুকবে</strong>, আর Errors tab-এ দুইবার ঠিক করে clear করলে এখান থেকেও বেরিয়ে যাবে।</p>" +
    "<p><strong>" + items.length + "</strong>টা ভুল/skip এখন অধ্যায়ে আছে (✘ " + wrongN + " wrong · ⏭️ " + skipN + " skip) · " +
    allClusters.length + "টা টপিক-ক্লাস্টার</p>" +
    (data.missing ? '<p class="muted">' + data.missing + "টা পুরনো ভুলের প্রশ্নের data এই browser-এ পাওয়া যায়নি — সংশ্লিষ্ট set একবার খুললেই এখানে চলে আসবে।</p>" : "") +
    '<div class="progress"><div id="chapterBar" style="width:' + pct + '%"></div></div>' +
    '<p class="muted" id="chapterProgress">পড়া হয়েছে: ' + doneClusters + "/" + allClusters.length + " ক্লাস্টার (" + pct + "%)</p>" +
    '<p class="muted">কীভাবে পড়বে: ১) ক্লাস্টারের নিয়মটা বুঝো ২) নিজের ভুলগুলো দেখো ৩) মুখস্থ লাইনগুলো জোরে পড়ো ৪) ‘পড়া হয়েছে’ টিক দাও ৫) শেষে ঝালাইয়ে নিজেকে পরীক্ষা করো।</p></div>';

  if (!items.length) {
    html += '<div class="card"><p>🎉 এখন কোনো ভুল অধ্যায়ে নেই। Set practice করলে ভুল/skip নিজে নিজে এখানে জমা হবে।</p></div>';
    app.innerHTML = html;
    return;
  }

  html += '<div class="card chapter-tools"><div class="chips" id="chapterChips">' +
    '<button class="chip active" data-chsec="all">সব section</button>' +
    '<button class="chip" data-chsec="bangla">বাংলা</button>' +
    '<button class="chip" data-chsec="english">English</button>' +
    '<button class="chip" data-chsec="gk">GK</button></div>' +
    '<input id="chapterSearch" class="searchbox" type="search" placeholder="🔍 খুঁজো — যেমন: সন্ধি, committee, অনুচ্ছেদ ৩৬">' +
    '<p class="muted" id="chapterSearchNote" hidden></p></div>';

  sections.forEach(function (sec) {
    var clusters = Object.keys(bySection[sec]).map(function (k) { return bySection[sec][k]; })
      .sort(function (a, b) { return b.items.length - a.items.length; });
    if (!clusters.length) return;
    var secWrong = clusters.reduce(function (a, c) { return a + c.items.filter(function (i) { return i.info.status === "wrong"; }).length; }, 0);
    var secTotal = clusters.reduce(function (a, c) { return a + c.items.length; }, 0);
    html += '<section class="chapter-section" data-section="' + sec + '">' +
      '<h2 class="section-title">' + (sec === "bangla" ? "বাংলা" : sec === "english" ? "English" : "সাধারণ জ্ঞান (GK)") +
      ' <span class="muted">— ' + secTotal + "টা (✘ " + secWrong + " · ⏭️ " + (secTotal - secWrong) + ")</span></h2>";
    clusters.forEach(function (c, idx) {
      var cw = c.items.filter(function (i) { return i.info.status === "wrong"; }).length;
      var isDone = !!done[c.cluster.key];
      html += '<details class="cluster card" data-cluster="' + H.esc(c.cluster.key) + '"' + (idx === 0 && sec === "bangla" ? " open" : "") + ">" +
        "<summary><span class=\"cluster-title\">" + H.esc(c.cluster.title) + "</span> " +
        '<span class="pill' + (cw ? " danger" : " warn") + '">' + c.items.length + "টা · ✘ " + cw + " · ⏭️ " + (c.items.length - cw) + "</span>" +
        (isDone ? ' <span class="pill">✔ পড়া হয়েছে</span>' : "") + "</summary>" +
        teachingHTML(c.cluster, c.items, H) +
        glanceHTML(c.items, H) +
        '<h4 class="cards-title">তোমার ভুলগুলো একে একে</h4>' +
        c.items.map(function (it) { return chapterCardHTML(it, H); }).join("") +
        '<label class="done-check"><input type="checkbox" data-done="' + H.esc(c.cluster.key) + '"' + (isDone ? " checked" : "") +
        "> এই ক্লাস্টার পড়া হয়েছে — মুখস্থ লাইনগুলো মনে আছে</label>" +
        "</details>";
    });
    html += "</section>";
  });

  /* rapid recall */
  var recall = items.slice().sort(function (a, b) {
    return (a.q.section + a.cluster.title + a.q.id) < (b.q.section + b.cluster.title + b.q.id) ? -1 : 1;
  });
  html += '<div class="card" id="rapidRecall"><h2>⚡ শেষ মুহূর্তের ঝালাই</h2>' +
    '<p class="muted">প্রশ্নটা পড়ে আগে নিজে উত্তর বলো, তারপর ট্যাপ করে মেলাও। যেটা আটকাবে, সেই ক্লাস্টারে ফিরে যাও।</p>' +
    recall.map(function (it) {
      return '<details class="recall"><summary>' + H.esc(shortQ(it.q)) +
        ' <span class="muted">(' + H.esc(it.cluster.title) + ")</span></summary>" +
        '<div class="ans right">✔ <strong>' + H.esc(it.q.options[it.q.answer]) + "</strong> — " +
        H.esc(firstSentence(it.q.explanation)) + "</div></details>";
    }).join("") + "</div>";

  app.innerHTML = html;

  /* section filter + search: DOM filtering, no re-render (keeps focus/scroll) */
  var activeSec = "all";
  function applyFilter() {
    var query = (document.getElementById("chapterSearch").value || "").trim().toLowerCase();
    var visibleCards = 0;
    document.querySelectorAll(".chapter-section").forEach(function (secEl) {
      var secOk = activeSec === "all" || secEl.dataset.section === activeSec;
      var secVisible = 0;
      secEl.querySelectorAll(".cluster").forEach(function (cl) {
        var clVisible = 0;
        cl.querySelectorAll(".errcard").forEach(function (card) {
          var ok = secOk && (!query || card.dataset.search.indexOf(query) !== -1 ||
            cl.querySelector(".cluster-title").textContent.toLowerCase().indexOf(query) !== -1);
          card.style.display = ok ? "" : "none";
          if (ok) { clVisible++; visibleCards++; }
        });
        cl.style.display = clVisible ? "" : "none";
        if (query && clVisible) cl.open = true;
        secVisible += clVisible;
      });
      secEl.style.display = secVisible ? "" : "none";
    });
    var note = document.getElementById("chapterSearchNote");
    if (query || activeSec !== "all") {
      note.hidden = false;
      note.textContent = visibleCards + "টা ভুল দেখাচ্ছে" + (query ? " — ‘" + query + "’ খোঁজে" : "") + "।";
    } else note.hidden = true;
  }
  document.querySelectorAll("[data-chsec]").forEach(function (b) {
    b.onclick = function () {
      activeSec = b.dataset.chsec;
      document.querySelectorAll("[data-chsec]").forEach(function (x) { x.classList.toggle("active", x === b); });
      applyFilter();
    };
  });
  document.getElementById("chapterSearch").addEventListener("input", applyFilter);

  /* পড়া হয়েছে checkboxes + progress */
  document.querySelectorAll("[data-done]").forEach(function (box) {
    box.onchange = function () {
      var d = chapterLoadDone().done;
      if (box.checked) d[box.dataset.done] = true; else delete d[box.dataset.done];
      chapterSaveDone(d);
      var n = allClusters.filter(function (c) { return d[c.cluster.key]; }).length;
      var p = allClusters.length ? Math.round(n / allClusters.length * 100) : 0;
      document.getElementById("chapterBar").style.width = p + "%";
      document.getElementById("chapterProgress").textContent =
        "পড়া হয়েছে: " + n + "/" + allClusters.length + " ক্লাস্টার (" + p + "%)";
    };
  });
}
window.RUChapter = { renderChapter: renderChapter, clusterFor: clusterFor };
