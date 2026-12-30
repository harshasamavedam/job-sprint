/* Job Sprint. No framework, no server. Progress lives in this browser's localStorage,
   and in the user's own GitHub repository if they turn on sync. */
"use strict";
const KEY = "job-sprint-v1";
const TYPES = { study: "Study", build: "Build", jobs: "Job search", mock: "Interview practice" };
const STATUSES = ["To apply", "Applied", "Recruiter call", "Interview", "Offer", "Rejected", "Closed"];
const REPLIED = ["Recruiter call", "Interview", "Offer"]; // any of these in the history means the company answered
const ENDED = ["Rejected", "Closed"];
const FOLLOW_UP_DAYS = 7;
const FIELDS = ["type", "title", "learn", "make", "done", "extra", "tiny", "res"];
const DAYS = WEEKS.flatMap((w, wi) => w.days.map(row => {
  const d = Object.fromEntries(FIELDS.map((f, i) => [f, row[i]]));
  return { ...d, week: wi, res: d.res.split(" ") };
}));
const TOPICS = SYLLABUS.flatMap(a => a.topics.map(([id, name, day]) => ({ id, name, day: day - 1 })));
const TASKS = PROJECT.flatMap((p, i) => p[3].map((_, j) => `${i}-${j}`));
/* The steps of a day. "tiny" is the 10-minute version. Minutes 0 = no timer. */
const STEPS = { a: ["Learn", 25], b: ["Do", 25], c: ["Check", 0], tiny: ["Quick version", 10] };

/* ---------- state ---------- */
const blank = () => ({ start: "2026-12-28", days: {}, apps: [], questions: [], topics: {}, build: {}, tests: {} });
/* Accept only the shapes we expect, so a bad backup file cannot break the app. */
function clean(raw) {
  const s = blank(), ids = new Set();
  /* Older data has no ids, so build one from the content. Ids must be unique. */
  const uid = (id, fallback) => { let x = String(id || fallback); while (ids.has(x)) x += "+"; ids.add(x); return x; };
  if (!raw || typeof raw !== "object") return s;
  if (validDate(raw.start)) s.start = raw.start;
  if (raw.days && typeof raw.days === "object") for (const [k, v] of Object.entries(raw.days)) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 0 || n >= DAYS.length || !v || typeof v !== "object") continue;
    s.days[n] = { status: ["done", "small"].includes(v.status) ? v.status : "", a: !!v.a, b: !!v.b, c: !!v.c, note: String(v.note || "") };
  }
  if (Array.isArray(raw.apps)) s.apps = raw.apps.filter(a => a && a.company).map(a => {
    const status = STATUSES.includes(a.status) ? a.status : "Applied", date = validDate(a.date) ? a.date : iso(new Date());
    const log = (Array.isArray(a.log) ? a.log : []).filter(l => l && STATUSES.includes(l.status) && validDate(l.date)).map(l => ({ status: l.status, date: l.date }));
    return { id: uid(a.id, `${a.company}|${a.role || ""}|${date}`), company: String(a.company), role: String(a.role || ""), url: webLink(a.url), note: String(a.note || ""),
      next: validDate(a.next) ? a.next : "", date, status, log: log.length ? log : [{ status, date }] };
  });
  if (Array.isArray(raw.questions)) s.questions = raw.questions.filter(q => q && q.text).map(q => ({ id: uid(q.id, `q|${q.text}`), text: String(q.text), done: !!q.done, answer: String(q.answer || ""), day: Number.isInteger(q.day) && q.day >= 0 && q.day < DAYS.length ? q.day : -1 }));
  const known = (from, ok, value) => { const out = {}; if (from && typeof from === "object") for (const k of ok) if (k in from) { const v = value(from[k]); if (v !== undefined) out[k] = v; } return out; };
  s.topics = known(raw.topics, TOPICS.map(t => t.id), v => [0, 1, 2].includes(v) ? v : undefined);
  s.build = known(raw.build, TASKS, v => !!v);
  /* Weekly tests are saved by week number, out of 10. Topic tests are saved by topic id, out of 8. */
  const result = max => v => v && validDate(v.date) && v.score >= 0 && v.score <= max ? { score: Math.round(v.score), date: v.date } : undefined;
  s.tests = { ...known(raw.tests, TESTS.map((_, i) => String(i)), result(10)), ...known(raw.tests, TOPICS.map(t => t.id), result(8)) };
  return s;
}
/* Only real web links, so a pasted "javascript:" address can never run. */
function webLink(u) {
  u = String(u || "").trim(); if (!u) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u;
  try { const l = new URL(u); return /^https?:$/.test(l.protocol) ? l.href : ""; } catch { return ""; }
}
function validDate(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parse(s)) && iso(parse(s)) === s; }
function iso(d) { return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); }
function parse(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
let S = blank(), hadData = false;
try { const raw = JSON.parse(localStorage.getItem(KEY)); hadData = !!raw; S = clean(raw); } catch { /* first run or unreadable data */ }
function save(fromSync) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); if (!fromSync) syncSoon(); return true; }
  catch { toast("Could not save. Check that this browser allows site data."); return false; }
}
const dayState = n => S.days[n] || (S.days[n] = { status: "", a: false, b: false, c: false, note: "" });
const statusOf = n => S.days[n]?.status || "";

/* ---------- dates ---------- */
const dateOf = n => { const d = parse(S.start); d.setDate(d.getDate() + n); return d; };
const calendarDay = () => { const t = new Date(); return Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - parse(S.start)) / 864e5); };
const clampDay = n => Math.min(Math.max(n, 0), DAYS.length - 1);
const fmt = (d, o = { weekday: "short", day: "numeric", month: "short" }) => d.toLocaleDateString("en-IN", o);

const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

/* ---------- applications ---------- */
let filter = "Active", editing = "";
const isDue = a => a.next && a.next <= iso(new Date()) && !ENDED.includes(a.status);
function setStatus(a, status) {
  if (a.status === status) return;
  a.status = status; a.log.push({ status, date: iso(new Date()) });
  if (status === "Applied") { a.date = iso(new Date()); if (!a.next) a.next = inDays(FOLLOW_UP_DAYS); }
  if (ENDED.includes(status)) a.next = "";
}

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let toastTimer;
function toast(t) { $("#toast").textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $("#toast").textContent = ""; }, 5000); }
let view = "today", shown = clampDay(calendarDay());

/* ---------- timer: based on the clock, so it stays right in a background tab ---------- */
const T = { left: 0, end: 0, id: 0 };
let step = ""; // "" = opening screen, or a key of STEPS
let audio;
function beep() {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = 660; g.gain.setValueAtTime(0.2, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.9);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.9);
}
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
function stopTimer() { clearInterval(T.id); T.id = 0; }
function tick() {
  T.left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000));
  if (T.left > 0) return paintTimer();
  stopTimer(); beep(); paintTimer();
  toast(step === "a" ? "Time is up. Take 5 minutes, then go to Do." : "Time is up. Finish your thought, then move on.");
}
function runTimer() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* silent timer is fine */ }
  stopTimer(); T.end = Date.now() + T.left * 1000; T.id = setInterval(tick, 500); paintTimer();
}
function toggleTimer() {
  if (T.id) { tick(); stopTimer(); return paintTimer(); }
  if (!T.left) T.left = 5 * 60; // finished: offer five more minutes
  runTimer();
}
function paintTimer() {
  document.title = T.id ? `${mmss(T.left)} ${STEPS[step]?.[0] || ""}` : "Job Sprint";
  if (!$("#clock")) return;
  $("#clock").textContent = mmss(T.left);
  $("#go").textContent = T.id ? "Pause" : T.left ? "Continue" : "5 more minutes";
}
/* Opening a step starts its timer: the tap on Start is the only decision to make. */
function goStep(k) {
  stopTimer(); step = k; T.left = (STEPS[k]?.[1] || 0) * 60;
  render(true); if (T.left) runTimer();
}
function openDay(n) { stopTimer(); shown = n; step = ""; view = "today"; }

/* ---------- sync: one file in the user's own GitHub repository ----------
   Each device keeps "base", the last version it shared with GitHub. Comparing base, this device and GitHub
   shows who changed what, so edits made on two devices are combined and deletions are not undone. */
const SYNC_KEY = "job-sprint-sync", SYNC_FILE = "job-sprint-progress.json";
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const pick = (b, l, r, both) => same(l, r) || same(r, b) ? l : same(l, b) ? r : both(l, r);
const joinText = (l, r) => l.includes(r) ? l : r.includes(l) ? r : `${l}\n\n${r}`;
const NO_DAY = { status: "", a: false, b: false, c: false, note: "" };
function mergeList(b, l, r, mergeItem) {
  const by = list => new Map(list.map(x => [x.id, x])), B = by(b), L = by(l), R = by(r);
  /* GitHub's order first, so every device ends up with the same order. */
  return [...l.filter(x => !R.has(x.id)), ...r].map(({ id }) => {
    const x = L.get(id), y = R.get(id), old = B.get(id);
    if (x && y) return mergeItem(old || {}, x, y);
    return old && same(x || y, old) ? null : x || y; // unchanged here and gone there means deleted
  }).filter(Boolean);
}
function mergeApp(b, l, r) {
  const m = {}; for (const k of Object.keys(l)) m[k] = pick(b[k], l[k], r[k], mine => mine);
  m.note = pick(b.note, l.note, r.note, joinText);
  m.log = pick(b.log, l.log, r.log, (x, y) => [...x, ...y.filter(e => !x.some(o => same(o, e)))].sort((p, q) => p.date.localeCompare(q.date)));
  m.status = pick(b.status, l.status, r.status, () => m.log[m.log.length - 1].status);
  if (ENDED.includes(m.status)) m.next = "";
  return m;
}
function merge(base, l, r) {
  const b = base || blank(), first = blank().start, m = blank();
  m.start = pick(base?.start, l.start, r.start, (x, y) => y === first ? x : y);
  for (let n = 0; n < DAYS.length; n++) {
    const x = l.days[n] || NO_DAY, y = r.days[n] || NO_DAY, o = b.days[n] || NO_DAY, d = {};
    for (const k of ["a", "b", "c"]) d[k] = pick(o[k], x[k], y[k], (p, q) => p || q);
    const status = pick(o.status, x.status, y.status, (p, q) => [p, q].includes("done") ? "done" : "small");
    const day = { status, ...d, note: pick(o.note, x.note, y.note, joinText) };
    if (!same(day, NO_DAY)) m.days[n] = day;
  }
  m.apps = mergeList(b.apps, l.apps, r.apps, mergeApp);
  m.questions = mergeList(b.questions, l.questions, r.questions, (o, x, y) => ({ ...x, done: pick(o.done, x.done, y.done, (p, q) => p || q), answer: pick(o.answer, x.answer, y.answer, (p, q) => joinText(q, p)) }));
  const mergeMap = (k, both) => { for (const x of new Set([...Object.keys(r[k]), ...Object.keys(l[k])])) { const v = pick(b[k][x], l[k][x], r[k][x], (p, q) => p === undefined ? q : q === undefined ? p : both(p, q)); if (v !== undefined) m[k][x] = v; } };
  mergeMap("topics", Math.max); mergeMap("build", (p, q) => p || q);
  mergeMap("tests", (p, q) => p.date !== q.date ? (p.date > q.date ? p : q) : p.score >= q.score ? p : q);
  return clean(m); // clean() puts the keys in one fixed order, so equal states also look equal
}
/* Y = { repo, token, base, rev, at, error }, or null when sync is off. It is never part of a backup. */
function loadSync() {
  try { const y = JSON.parse(localStorage.getItem(SYNC_KEY)); return y && y.repo && y.token ? { ...y, base: hadData && y.base ? clean(y.base) : null } : null; } catch { return null; }
}
let Y = loadSync(), syncing = false, again = false, syncTimer;
const storeSync = () => { try { Y ? localStorage.setItem(SYNC_KEY, JSON.stringify(Y)) : localStorage.removeItem(SYNC_KEY); } catch { /* it will merge again next time */ } };
const toBase64 = t => { let b = ""; for (const x of new TextEncoder().encode(t)) b += String.fromCharCode(x); return btoa(b); };
const fromBase64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, "")), c => c.charCodeAt(0)));
async function github(y, path, body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
  try {
    return await fetch(`https://api.github.com/repos/${y.repo}${path}`, { method: body ? "PUT" : "GET", body: body && JSON.stringify(body), cache: "no-store", signal: stop.signal,
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${y.token}`, "X-GitHub-Api-Version": "2022-11-28", ...(body && { "Content-Type": "application/json" }) } });
  } catch { throw Object.assign(new Error("Could not reach GitHub. Your changes are saved here and will sync later."), { offline: true }); }
  finally { clearTimeout(t); }
}
const problem = status => new Error(status === 401 ? "GitHub did not accept the token. It may have expired. Create a new one and connect again."
  : status === 404 ? "GitHub cannot find that repository with this token. Check the name and the token's repository access."
  : status === 403 || status === 429 ? "GitHub refused. The token needs Contents: Read and write. If it has that, wait a few minutes."
  : `GitHub had a problem (${status}). It will try again later.`);
/* In a public repository everything is shared except notes: day notes and application notes can name people.
   The file goes to the "data" branch, so a sync does not rebuild the website. */
function shared(s) {
  const days = {};
  for (const [n, d] of Object.entries(s.days)) { const x = { ...d, note: "" }; if (!same(x, NO_DAY)) days[n] = x; }
  return { ...s, days, apps: s.apps.map(a => ({ ...a, note: "" })) };
}
function withPrivate(s, mine) {
  const days = { ...s.days };
  for (const [n, d] of Object.entries(mine.days)) if (d.note) days[n] = { ...(days[n] || NO_DAY), note: d.note };
  const notes = new Map(mine.apps.map(a => [a.id, a.note]));
  return { ...s, days, apps: s.apps.map(a => ({ ...a, note: notes.get(a.id) || "" })) };
}
async function isPublic(y) {
  const r = await github(y, ""); if (!r.ok) throw problem(r.status);
  return (await r.json()).private !== true;
}
/* One round. Returns false when it should be tried again. */
async function syncOnce(y) {
  const pub = await isPublic(y), cut = pub ? shared : x => x;
  if (y.pub !== pub) { y.pub = pub; y.base = null; y.rev = 0; y.appsText = ""; }
  const r = await github(y, `/contents/${SYNC_FILE}${pub ? "?ref=data" : ""}`);
  let remote = null, rev = 0, sha, old = false;
  if (r.ok) {
    try {
      const file = await r.json(), raw = JSON.parse(fromBase64(file.content)); sha = file.sha;
      if (!validDate(raw.start) || !raw.days || !Array.isArray(raw.questions)) throw 0;
      remote = cut(clean(raw)); rev = Number(raw.rev) || 0;
      /* Files without v: 2 came from an app version that left applications out of public files. Missing is not deleted. */
      if (pub && raw.v !== 2) { old = true; if (!remote.apps.length) remote.apps = y.base ? clean(y.base).apps : []; }
    } catch { throw new Error("The sync file on GitHub cannot be read. Nothing was changed."); }
    if (y.base && rev < y.rev) return false; // GitHub answered with an older copy
  } else if (r.status !== 404) throw problem(r.status);
  if (Y !== y) return true; // sync was turned off or changed meanwhile
  const mine = clean(S), merged = remote ? merge(y.base, cut(mine), remote) : cut(mine);
  const full = clean(pub ? withPrivate(merged, mine) : merged);
  /* "full" is a copy: later edits must never change "merged" or "base". */
  if (!same(full, mine)) { adopt(full); if (!save(true)) throw new Error("This browser is out of space, so sync stopped."); refresh(); }
  y.base = remote; y.rev = rev; storeSync();
  if (remote && !old && same(merged, remote)) return true;
  const w = await github(y, `/contents/${SYNC_FILE}`, { message: "Update progress", content: toBase64(JSON.stringify({ v: 2, rev: rev + 1, ...merged }, null, 1)), ...(sha && { sha }), ...(pub && { branch: "data" }) });
  if (w.status === 409 || w.status === 422) return false; // another device saved first
  if (pub && w.status === 404) throw new Error("This public repository needs a branch named data, and a token with Contents: Read and write.");
  if (!w.ok) throw problem(w.status);
  y.base = merged; y.rev = rev + 1;
  return true;
}
/* A second file with the applications in plain words, for people to read. The app writes it after a sync and never reads it back. */
const APPS_FILE = "applications.json";
function readableApps(apps) {
  const counts = {};
  for (const x of STATUSES) { const n = apps.filter(a => a.status === x).length; if (n) counts[x] = n; }
  return JSON.stringify({
    about: "Written by the Job Sprint app. Change applications in the app, because edits here are overwritten.",
    total: apps.length, count_by_status: counts,
    applications: [...apps].sort((a, b) => b.date.localeCompare(a.date)).map(a => ({
      company: a.company, role: a.role || null, status: a.status, added_on: a.date, follow_up_on: a.next || null, job_link: a.url || null,
      ...(a.note && { notes: a.note }), history: a.log.map(l => ({ date: l.date, status: l.status })) }))
  }, null, 2) + "\n";
}
async function writeReadable(y) {
  const text = readableApps(y.base ? y.base.apps : []);
  if (text === y.appsText) return;
  const r = await github(y, `/contents/${APPS_FILE}${y.pub ? "?ref=data" : ""}`);
  if (!r.ok && r.status !== 404) return;
  const file = r.ok ? await r.json() : null;
  if (file ? fromBase64(file.content) !== text : y.base && y.base.apps.length) {
    const w = await github(y, `/contents/${APPS_FILE}`, { message: "Update applications", content: toBase64(text), ...(file && { sha: file.sha }), ...(y.pub && { branch: "data" }) });
    if (!w.ok) return; // the next sync tries again
  }
  y.appsText = text;
}
async function syncNow() {
  clearTimeout(syncTimer); if (!Y) return;
  if (syncing) { again = true; return; }
  syncing = true; again = false; const y = Y; let error = "", offline = false; paintSync();
  try {
    let ok = false;
    for (let i = 0; i < 4 && !ok; i++) { if (i) await new Promise(r => setTimeout(r, 1500)); ok = await syncOnce(y); }
    if (!ok) throw new Error("GitHub's copy keeps changing or is older than this one. Try Sync now again. If it stays, turn sync off and connect again.");
    try { await writeReadable(y); } catch { /* the real sync is done, so this can wait for the next one */ }
  } catch (e) { error = e.message; offline = !!e.offline; }
  syncing = false;
  if (Y === y) {
    const isNew = error && !offline && error !== y.error;
    y.error = error; y.offline = offline; if (!error) y.at = Date.now(); storeSync();
    if (isNew) toast(error);
  }
  paintSync(); if (again) syncSoon();
}
function syncSoon() { if (Y) { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 3000); } }
function syncText() {
  if (syncing) return "Syncing...";
  if (Y.error) return Y.error;
  return Y.at ? `Last synced ${new Date(Y.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}${Y.pub ? ", without notes" : ""}.` : "Not synced yet.";
}
function paintSync() { if ($("#syncText") && Y) $("#syncText").textContent = syncText(); }
/* Take a new state without moving the user away from the day they are looking at. */
function adopt(next) { const today = shown === clampDay(calendarDay()); S = next; if (today && !step) shown = clampDay(calendarDay()); }
/* Show the new state, but never wipe something the user is typing. */
function refresh() {
  if (view === "today" && step) {
    const box = $("#note"), v = S.days[shown]?.note || "";
    if (box && box.value !== v) { const at = box.selectionStart; box.value = v; if (document.activeElement === box) box.setSelectionRange(at, at); }
    return;
  }
  const fields = [...document.querySelectorAll("#main input, #main textarea, #main select")];
  if (quiz) return;
  if (editing || fields.includes(document.activeElement) || fields.some(f => f.tagName !== "SELECT" && f.type !== "file" && f.type !== "checkbox" && f.value !== f.defaultValue)) return;
  keepOpen();
}
function connect(repo, token) {
  repo = repo.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").replace(/(\.git)?\/*$/, ""); token = token.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return toast("Write the repository as your-name/repository-name.");
  if (!/^[\w-]+$/.test(token)) return toast("That token does not look right. Copy it again from GitHub.");
  Y = { repo, token, pub: undefined, base: null, rev: 0, at: 0, error: "" }; storeSync(); render(); syncNow();
}
function disconnect() { clearTimeout(syncTimer); Y = null; storeSync(); }

/* ---------- AI prompts: built from the day's own text, never from notes or applications ---------- */
const ABOUT_ME = "I am a data engineer with 2 to 3 years of experience. I use SQL, PySpark and Databricks at work, and I am preparing for data engineering interviews in India. I lose focus with long text, so keep each message short and use simple English.";
const TEACH = {
  study: `Teach me this topic from the basics to interview level.
1. Start with a simple real-life comparison, then the correct technical explanation.
2. Split the topic into 4 to 6 small parts. Teach ONE part per message, then ask me one question and wait for my answer. If I am wrong, explain it another way.
3. Use online shopping data (orders, customers, products) in examples. Show short SQL or PySpark code, with sample input and output, where it helps.
4. After the last part, guide me through today's exercise. Give hints first and the full answer only when I ask.
5. Finish with: a 5-line summary, 3 common mistakes, and 3 interview questions with strong short answers.`,
  build: `Guide me through building this, one step at a time.
1. First explain in a few lines what we are building, why it matters, and what I need installed.
2. Give me ONE step per message, with the exact commands or code and the result I should see. Wait until I say "done" or paste an error.
3. Explain why each step is needed, not only what to type.
4. If I paste an error, find the cause before suggesting a fix.
5. Finish with: how to check it works, 3 common mistakes, and 3 interview questions about it with strong short answers.
Use free tools and public data only.`,
  jobs: `Be my practical career coach for this task.
1. Explain in a few lines what good looks like, with one short example.
2. Ask me for the details you need, one question at a time.
3. Then help me finish the task. Improve my own words; do not invent experience, numbers or skills I did not give you.
4. Finish with a short checklist so I know I am done.
Remind me to leave out phone numbers, salary details, and confidential company information.`,
  mock: `Coach me for this interview practice.
1. Explain in a few lines what interviewers look for, with one short example of a strong answer.
2. Then act as the interviewer. Ask ONE question at a time and wait for my answer.
3. After each answer give a score out of 5, what was good, what was missing, and a better version.
4. Ask realistic follow-up questions such as "why?" and "what if it fails?".
5. Finish with my 3 weakest points and one exercise for each.`
};
function promptFor(n, kind) {
  const d = DAYS[n], w = WEEKS[d.week];
  const day = `Topic: ${d.title}\nThe question that made me curious: ${HOOKS[n]}\nWhat I want from today: ${GAINS[n]}\nPart of: ${w.title}\nWhat to cover: ${d.learn}\nToday's exercise: ${d.make}\nI am finished when: ${d.done}`;
  const honest = "If you are not sure about something, or it depends on the version, say so and tell me which official documentation page to check.";
  if (kind === "quiz") return `${ABOUT_ME}\n\n${day}\n\nI have finished this. Check whether I really understand it.
1. Ask me 7 questions, ONE at a time, from easy to hard. Wait for my answer each time.
2. Include one "explain it to a beginner" question, one practical problem and one tricky interview follow-up.
3. After each answer say whether it is correct, what I missed, and a strong short answer. Do not be generous.
4. At the end give me a score out of 10, my weak points, and what to revise for 15 minutes.\n${honest}`;
  if (kind === "tiny") return `${ABOUT_ME}\n\n${day}\n\nI have only 10 minutes and low energy today. Help me with just this: ${d.tiny}\nKeep it light. Explain it with one simple example, ask me one easy question, then tell me I am done.\n${honest}`;
  return `${ABOUT_ME}\n\n${day}\n\n${TEACH[d.type]}\n${honest}\n\nOpen with my question above to make me curious, but do not answer it yet. Come back to it at the end. Start now with the first part only.`;
}
/* A test on everything learned so far. "n" is the day being finished, so its topic counts too. */
const learned = n => TOPICS.filter(t => levelOf(t) > 0 || t.day === n).sort((a, b) => a.day - b.day);
function promptSoFar(n) {
  const line = t => { const r = S.tests[t.id]; return `- ${t.name}: ${LEVELS[Math.max(1, levelOf(t))].toLowerCase()}${r ? `, last test ${r.score}/8` : ""}`; };
  const today = TOPICS.filter(t => t.day === n).map(t => t.name);
  const doubts = S.questions.filter(q => !q.done).slice(0, 10).map(q => `- ${q.text}`);
  return `${ABOUT_ME}\n\nTest me on everything I have learned so far. These are my topics:\n${learned(n).map(line).join("\n")}
${doubts.length ? `\nQuestions I still find hard:\n${doubts.join("\n")}\n` : ""}
1. Ask me 10 questions, ONE at a time: 3 easy, then 4 medium, then 3 hard. Wait for my answer each time.
2. Use only the topics above. Mix them. Start with those with low scores, then the hard questions I listed, and include one or two topics marked confident, if there are any, to check that I still know them.
3. Make every hard question a real problem that joins two or three of my topics${today.length ? `, and use today's topic (${today.join(" and ")}) in at least one` : ""}. After my answer, show in one line how those topics link, such as A -> B -> C.
4. After each answer say correct, partly or wrong, what I missed, and a strong answer in 2 or 3 sentences. Do not be generous, and do not give hints before I answer.
5. At the end give me: a score out of 10, one line per topic saying strong or revise, the 3 things to revise first, and each question I missed on its own line so I can save it as a doubt.
If you are not sure about something, or it depends on the version, say so and tell me which official documentation page to check.
Start with question 1 now.`;
}
async function copySoFar(n) {
  try { await navigator.clipboard.writeText(promptSoFar(n)); toast("Test prompt copied. Paste it into any AI chat."); }
  catch { toast("Could not copy. Open \"See the test prompt\" and copy the text there."); const x = $("#soFar"); if (x) x.open = true; }
}
const soFarCard = n => { const c = learned(n).length;
  return `<section class="card"><h2>Test me on everything so far</h2>${c ? `<p>10 questions from easy to hard, on the ${c === 1 ? "one topic" : `${c} topics`} you have learned. Your weak topics come first.</p>
    <button type="button" class="btn" data-sofar="${n}">Copy test prompt</button>
    <details class="more" id="soFar"><summary>See the test prompt</summary><textarea class="prompt" readonly aria-label="Test prompt text">${esc(promptSoFar(n))}</textarea></details>` : "<p>Finish your first day, then come back here.</p>"}</section>`; };
async function copyPrompt() {
  const box = $("#prompt");
  const showBox = () => { box.closest("details").open = true; };
  try { await navigator.clipboard.writeText(box.value); }
  catch { /* older browsers and some local files */
    showBox(); box.focus(); box.select();
    if (!document.execCommand("copy")) return toast("Could not copy. Press and hold the prompt text to copy it.");
  }
  toast("Prompt copied. Paste it into any AI chat.");
}

/* ---------- views ---------- */
function strip() {
  const now = calendarDay();
  const done = DAYS.filter((_, i) => statusOf(i)).length;
  return `<div class="strip" role="img" aria-label="${done} of ${DAYS.length} days finished">${DAYS.map((_, i) =>
    `<i class="${statusOf(i) === "done" ? "done" : statusOf(i) === "small" ? "small-done" : ""}${i === now ? " here" : ""}"></i>`).join("")}</div>
    <p class="mute small">${done} of ${DAYS.length} days finished</p>`;
}
const links = d => `<ul class="res">${d.res.map(k => `<li><a href="${esc(RESOURCES[k][1])}" target="_blank" rel="noopener noreferrer">${esc(RESOURCES[k][0])}</a></li>`).join("")}</ul>`;
const weekDots = n => { const first = n - n % 7; return `<div class="dots" role="img" aria-label="${[0, 1, 2, 3, 4, 5, 6].filter(i => statusOf(first + i)).length} of 7 days done this week">${[0, 1, 2, 3, 4, 5, 6].map(i =>
  `<span class="${statusOf(first + i) ? "on" : ""}${first + i === n ? " me" : ""}">${fmt(dateOf(first + i), { weekday: "narrow" })}</span>`).join("")}</div>`; };
function todayView() {
  const n = shown, d = DAYS[n], st = S.days[n] || {}, now = calendarDay();
  const where = n === now ? "Today" : fmt(dateOf(n));
  if (step) return stepView(n, d, st);
  const due = S.apps.filter(isDue).length, finished = DAYS.filter((_, i) => statusOf(i)).length;
  const banner = now < 0 ? `<div class="notice">Your plan starts on ${fmt(dateOf(0))}. This is day 1.</div>`
    : now >= DAYS.length && n === DAYS.length - 1 ? `<div class="notice">The 12 weeks are over. Set a new start date in Settings to go again.</div>`
    : n !== now && now >= 0 && now < DAYS.length ? `<div class="notice">You are looking at another day. <button type="button" class="link" data-day="${now}">Back to today</button></div>` : "";
  const resume = st.b ? "c" : st.a ? "b" : "a";
  const panel = st.status ? `<svg class="tick" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 34l12 12 24-28"/></svg>
      <h1>Day ${n + 1} is done.</h1>
      <p class="lead">${st.status === "small" ? "Ten minutes on a hard day counts. " : ""}${finished} ${finished === 1 ? "day" : "days"} finished. You can close the app now.</p>
      ${n < DAYS.length - 1 ? `<p class="next"><b>Next:</b> ${esc(HOOKS[n + 1])}</p>` : ""}
      <div class="row"><button type="button" class="ghost" data-act="undo">Not done yet</button></div>`
    : `<p class="tag">${where}, day ${n + 1}. ${TYPES[d.type]}</p>
      <h1>${esc(HOOKS[n])}</h1>
      <p class="lead"><b>${esc(d.title)}</b><br>${esc(GAINS[n])}</p>
      <div class="row"><button type="button" class="go" data-go="${resume}">${resume === "a" ? "Start" : "Carry on"}</button>
        <button type="button" class="ghost" data-go="tiny">I only have 10 minutes</button></div>`;
  return `${banner}<section class="hero ${d.type}">${panel}${weekDots(n)}</section>
  ${due ? `<div class="notice">${due === 1 ? "1 application needs" : `${due} applications need`} a follow-up. <button type="button" class="link" data-filter="Follow up">Show</button></div>` : ""}
  ${Y && Y.error && !Y.offline ? `<div class="notice">Sync has stopped. <button type="button" class="link" data-view="settings">Fix it in Settings</button></div>` : ""}
  <div class="row">${n > 0 ? `<button type="button" class="link" data-day="${n - 1}">Previous day</button>` : ""}
    ${n < DAYS.length - 1 ? `<button type="button" class="link" data-day="${n + 1}">Next day</button>` : ""}</div>`;
}
function courseCard(n) {
  const c = COURSE[n + 1]; if (!c) return "";
  return `<section class="card"><h2>Prefer a video? Use your course</h2><p><b>${esc(c[0])}</b></p><p>Watch only: ${esc(c[1])}</p>${c[2] ? `<p class="mute">Skip: ${esc(c[2])}</p>` : ""}
    <p class="mute small">Stop when you have seen these parts, then go to Do. <a href="${esc(COURSE_LINK)}" target="_blank" rel="noopener noreferrer">Open the course page</a></p></section>`;
}
function courseGuide() {
  const label = { all: "Watch", part: "Part", skip: "Skip" };
  return `<details class="week"><summary>Your AWS course: what to watch <span>(14 modules)</span></summary><div class="in"><p>The course is 225 hours. You do not need all of it. Each day tells you the exact class.</p>
    ${COURSE_GUIDE.map(([m, k, why]) => `<div class="topic"><span>${esc(m)}<small>${esc(why)}</small></span><b>${label[k]}</b></div>`).join("")}</div></details>`;
}
function stepView(n, d, st) {
  const kind = step === "c" ? "quiz" : step === "tiny" ? "tiny" : "teach";
  /* Study days end by answering the opening question. Other days end with a result, so they show that instead. */
  const answer = step === "c" && d.type === "study";
  const text = answer ? HOOKS[n] : { a: d.learn, b: d.make, c: d.done, tiny: d.tiny }[step];
  const small = { a: "Learn just this", b: "Now do it yourself", c: answer ? "Now answer your question out loud" : "You are finished when", tiny: "Do only this" }[step];
  const ask = { a: "Let an AI teach you", b: "Stuck? Ask the AI for a hint", c: "Let the AI quiz you on today", tiny: "Let an AI help you" }[step];
  const tabs = step === "tiny" ? "" : `<div class="steptabs" role="group" aria-label="Steps">${["a", "b", "c"].map((k, i) =>
    `<button type="button" data-go="${k}"${k === step ? ' aria-current="step"' : ""}>${i + 1}. ${STEPS[k][0]}</button>`).join("")}</div>`;
  const next = { a: '<button type="button" class="btn main big" data-next="b">I get it. Next: do it</button>', b: '<button type="button" class="btn main big" data-next="c">Done. Next: check myself</button>',
    c: '<button type="button" class="btn main big" data-act="done">Finish the day</button>', tiny: '<button type="button" class="btn main big" data-act="small">Done with my 10 minutes</button>' }[step];
  return `<div class="${d.type} steps"><button type="button" class="link" data-act="leave">Back</button>${tabs}
  ${answer ? "" : `<p class="question">${esc(HOOKS[n])}</p>`}
  <p class="mute">${small}</p><h1 class="task">${esc(text)}</h1>
  ${answer ? `<p>You are finished when: ${esc(d.done)}</p>` : step === "a" ? `<p>${esc(GAINS[n])}</p>` : ""}
  ${STEPS[step][1] ? `<div class="timer"><span class="clock" id="clock"></span><button type="button" class="btn" id="go" data-act="timer"></button></div>` : ""}
  ${step === "c" ? topicTests(n) : ""}
  <section class="card"><h2>${ask}</h2><p>Copy this and paste it into any AI chat.</p>
    <button type="button" class="btn${step === "c" && TOPICS.some(t => t.day === n) ? "" : " main"}" data-act="copy">Copy prompt</button>
    <details class="more"><summary>See the prompt</summary><textarea id="prompt" class="prompt" readonly aria-label="Prompt text">${esc(promptFor(n, kind))}</textarea>
      <p class="mute small">AI can be wrong. Check surprises against the official links, and never paste company data.</p></details>
    ${step === "c" ? "" : `<details class="more"><summary>Read it yourself instead</summary>${links(d)}</details>`}</section>
  ${step === "a" ? courseCard(n) : ""}
  ${step === "a" ? "" : `<label class="f"><span>Notes in your own words</span><textarea id="note">${esc(st.note || "")}</textarea></label>`}
  ${step === "c" && n % 7 === 6 ? `<section class="card"><h2>This week's test</h2><p>5 questions, about 10 minutes.${S.tests[d.week] ? ` Last score: ${S.tests[d.week].score}/10.` : ""}</p><button type="button" class="btn" data-test="${d.week}">Start the test</button></section>` : ""}
  ${step === "c" ? soFarCard(n) : ""}
  ${step === "c" ? `<details class="more"><summary>Still fresh? An extra 30 minutes</summary><p>${esc(d.extra)}</p></details>` : ""}
  ${step === "tiny" ? "" : `<details class="more"><summary>I have a doubt</summary>${doubtForm("What is not clear?")}</details>`}
  <div class="nextbar">${next}</div></div>`;
}
function planView() {
  const now = calendarDay(), cur = DAYS[clampDay(now)].week;
  return `<h1>12-week plan</h1>${strip()}${courseGuide()}${WEEKS.map((w, wi) => {
    const first = wi * 7, count = w.days.filter((_, i) => statusOf(first + i)).length;
    return `<details class="week"${wi === cur ? " open" : ""}><summary>Week ${wi + 1}: ${esc(w.title)} <span>(${count}/7)</span></summary><div class="in">
      <p>${esc(w.goal)}</p><p class="mute small">Courses: ${esc(w.course)}</p>
      ${w.days.map((row, i) => { const n = first + i, s = statusOf(n);
        return `<button type="button" class="dayrow${n === now ? " now" : ""}" data-day="${n}"><span class="d">${fmt(dateOf(n))}</span><span>${esc(row[1])}</span><span class="s">${s === "done" ? "Done" : s === "small" ? "10 min" : ""}</span></button>`; }).join("")}
    </div></details>`; }).join("")}`;
}
/* A topic is "learning" once its day is done. The user decides when it is "confident". */
const LEVELS = ["Not started", "Learning", "Confident"];
const levelOf = t => S.topics[t.id] ?? (statusOf(t.day) ? 1 : 0);
let quiz = null; // { id, i, score, open, back } while a test is running. "id" is a week number or a topic id.
const MARKS = ["Easy", "Medium", "Hard", "Connect"];
const quizList = () => TOPIC_TESTS[quiz.id] ? [...TOPIC_TESTS[quiz.id], TOPIC_LINKS[quiz.id]] : TESTS[quiz.id];
const topicTests = n => TOPICS.filter(t => t.day === n).map(t => { const r = S.tests[t.id];
  return `<section class="card"><h2>Test yourself: ${esc(t.name)}</h2><p>4 questions: easy, medium, hard, and one that connects it to what you already know. About 5 minutes.${r ? ` Last score: ${r.score}/8.` : ""}</p><button type="button" class="btn main" data-test="${t.id}">${r ? "Test me again" : "Start the test"}</button></section>`; }).join("");
const doubtForm = label => `<form id="qForm"><label class="f"><span>${label}</span><input type="text" name="q" required maxlength="300" autocomplete="off"></label><button class="btn">Save my doubt</button>
  ${Y && Y.pub ? '<p class="mute small">Doubts are synced to a public repository. Leave out names, companies and private details.</p>' : ""}</form>`;
function doubtsCard() {
  const list = [...S.questions].sort((a, b) => a.done - b.done), open = list.filter(q => !q.done).length;
  return `<section class="card"><h2>My doubts and missed questions</h2><p class="mute">${open} open. A doubt is closed when you can explain the answer aloud.</p>${doubtForm("Add a doubt")}
    ${list.map(q => `<div class="doubt"><p${q.done ? ' class="struck"' : ""}>${esc(q.text)}${q.day >= 0 ? ` <span class="mute small">(day ${q.day + 1})</span>` : ""}</p>
      ${q.answer ? `<details class="more"><summary>Show the answer</summary><p class="note">${esc(q.answer)}</p></details>` : ""}
      <div class="row"><button type="button" class="btn" data-ask="${esc(q.id)}">Copy for AI</button><button type="button" class="btn" data-q="${esc(q.id)}">${q.done ? "Reopen" : "I know it now"}</button><button type="button" class="btn" data-delq="${esc(q.id)}" aria-label="Delete this doubt">Delete</button></div></div>`).join("")}</section>`;
}
async function askAI(q) {
  const text = `${ABOUT_ME}\n\nI have this doubt${q.day >= 0 ? ` from the topic "${DAYS[q.day].title}"` : ""}:\n${q.text}\n\nExplain it with one simple example, then the correct technical answer in 3 or 4 sentences, as I would say it in an interview. Then ask me one question to check that I understood, and wait for my answer. If you are not sure, say so and name the official page to check.`;
  try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into any AI chat."); } catch { toast("Could not copy in this browser."); }
}
function syllabusView() {
  if (quiz) return quizView();
  const count = l => TOPICS.filter(t => levelOf(t) === l).length;
  let k = 0;
  return `<h1>Syllabus</h1><p class="mute">Everything to cover, in one place. Tap a level to change it. Choose Confident only if you can explain the topic aloud without notes.</p>
  <div class="stats"><div><b>${count(2)}</b>confident</div><div><b>${count(1)}</b>learning</div><div><b>${count(0)}</b>not started</div></div>
  ${SYLLABUS.map(a => { const list = a.topics.map(() => TOPICS[k++]), sure = list.filter(t => levelOf(t) === 2).length;
    return `<details class="week"><summary>${esc(a.area)} <span>(${sure}/${list.length})</span></summary><div class="in">${list.map(t => { const l = levelOf(t);
      return `<div class="topic"><button type="button" class="link" data-day="${t.day}">${esc(t.name)}<small>Day ${t.day + 1}${S.tests[t.id] ? `, test ${S.tests[t.id].score}/8` : ""}</small></button><button type="button" class="link" data-test="${t.id}" aria-label="Test me on ${esc(t.name)}">Test</button><button type="button" class="level l${l}" data-level="${t.id}" aria-label="${esc(t.name)}: ${LEVELS[l]}. Change">${LEVELS[l]}</button></div>`; }).join("")}</div></details>`; }).join("")}
  ${soFarCard(-1)}
  ${doubtsCard()}
  <section class="card"><h2>Weekly tests</h2><p>5 questions, about 10 minutes. Say each answer aloud before you look.</p>
    ${WEEKS.map((w, i) => { const r = S.tests[i];
      return `<button type="button" class="dayrow" data-test="${i}"><span class="d">Week ${i + 1}</span><span>${esc(w.title)}</span><span class="s">${r ? `${r.score}/10` : ""}</span></button>`; }).join("")}</section>`;
}
function quizView() {
  const list = quizList(), [q, a] = list[quiz.i] || [], topic = TOPICS.find(t => t.id === quiz.id), full = list.length * 2, part = quiz.score / full;
  if (!q) return `<h1>${quiz.score} out of ${full}</h1><p>${part >= 0.8 ? `Strong. Mark ${topic ? "this topic" : "these topics"} as confident if you can still explain ${topic ? "it" : "them"} tomorrow.` : part >= 0.5 ? "Good base. Go through your missed questions once this week." : `Now you know exactly what to work on. Repeat ${topic ? "this day" : "one of these days"} before moving on.`}</p>
    ${part < 1 ? "<p>Questions you missed are saved on the Syllabus page, with their answers.</p>" : ""}<button type="button" class="btn main" data-act="quizEnd">${quiz.back ? "Back to my day" : "Back to the syllabus"}</button>`;
  return `<button type="button" class="link" data-act="quizEnd">Stop the test</button><p class="mute">${topic ? `${MARKS[quiz.i]}. ${esc(topic.name)}` : `Week ${Number(quiz.id) + 1} test`}, question ${quiz.i + 1} of ${list.length}</p><h1 class="task">${esc(q)}</h1>
  ${quiz.open ? `<section class="card"><h2>A good answer</h2><p>${esc(a)}</p></section><p>How close were you?</p><div class="row"><button type="button" class="btn main" data-mark="2">I knew it</button><button type="button" class="btn" data-mark="1">Partly</button><button type="button" class="btn" data-mark="0">No</button></div>`
    : `<p>Say your answer aloud first, in 2 or 3 sentences.</p><button type="button" class="btn main big" data-act="quizShow">Show the answer</button>`}`;
}
function projectView() {
  const cur = DAYS[clampDay(calendarDay())].week + 1, done = TASKS.filter(k => S.build[k]).length;
  const openAt = PROJECT.findIndex((p, i) => p[3].some((_, j) => !S.build[`${i}-${j}`]));
  return `<h1>Your project</h1><p>An online orders platform. It starts as one tested script and grows every week into a full data platform with AI on top.</p>
  <p class="mute">Use the public <a href="${esc(RESOURCES.olist[1])}" target="_blank" rel="noopener noreferrer">Olist dataset</a>. Never use company data. ${done} of ${TASKS.length} parts finished.</p>
  ${PROJECT.map(([week, title, why, tasks], i) => { const n = tasks.filter((_, j) => S.build[`${i}-${j}`]).length;
    return `<details class="week"${i === openAt ? " open" : ""}><summary>${esc(title)} <span>(week ${week}${week === cur ? ", now" : ""}, ${n}/${tasks.length})</span></summary><div class="in"><p>${esc(why)}</p>
      ${tasks.map((t, j) => `<label class="check"><input type="checkbox" data-build="${i}-${j}"${S.build[`${i}-${j}`] ? " checked" : ""}><span>${esc(t)}</span></label>`).join("")}
      <button type="button" class="link" data-day="${(week - 1) * 7}">Open week ${week}</button></div></details>`; }).join("")}`;
}
function jobsView() {
  const sent = S.apps.filter(a => a.status !== "To apply"), replied = sent.filter(a => a.log.some(l => REPLIED.includes(l.status)));
  const week = sent.filter(a => a.date > inDays(-7)).length, due = S.apps.filter(isDue).length;
  const match = { All: () => true, Active: a => !ENDED.includes(a.status), "Follow up": isDue };
  const test = match[filter] || (a => a.status === filter);
  const chips = ["Active", "Follow up", ...STATUSES, "All"].map(f => [f, S.apps.filter(match[f] || (a => a.status === f)).length]);
  const list = S.apps.map((a, i) => ({ a, i })).filter(x => test(x.a)).sort((x, y) => isDue(y.a) - isDue(x.a) || y.a.date.localeCompare(x.a.date) || x.i - y.i);
  const e = S.apps.find(a => a.id === editing) || { company: "", role: "", url: "", note: "", next: "", status: "Applied" };
  const text = (name, label, max, more = "") => `<label class="f"><span>${label}</span><input type="text" name="${name}" maxlength="${max}" value="${esc(e[name])}" ${more}></label>`;
  const options = cur => STATUSES.map(s => `<option${s === cur ? " selected" : ""}>${s}</option>`).join("");
  return `<h1>Job applications</h1>
  <div class="stats"><div><b>${sent.length}</b>sent</div><div><b>${week}</b>in the last 7 days</div><div><b>${replied.length}</b>replied${sent.length ? ` (${Math.round(100 * replied.length / sent.length)}%)` : ""}</div><div><b>${due}</b>to follow up</div></div>
  <details class="card" id="appBox"${editing || !S.apps.length ? " open" : ""}><summary>${editing ? `Edit ${esc(e.company)}` : "Add an application"}</summary>
  <form id="appForm"><div class="two">
    ${text("company", "Company", 80, "required")}${text("role", "Role", 80)}
    ${text("url", "Job link", 500, 'inputmode="url" autocapitalize="off"')}
    <label class="f"><span>Status</span><select name="status">${options(e.status)}</select></label></div>
    <label class="f"><span>Follow up on (leave empty for ${FOLLOW_UP_DAYS} days after applying)</span><input type="date" name="next" value="${e.next}"></label>
    <label class="f"><span>Notes: contact person, referral, next round${Y && Y.pub ? ". Only this stays private, on this device" : ""}</span><textarea name="note" maxlength="2000">${esc(e.note)}</textarea></label>
    <div class="row"><button class="btn main">${editing ? "Save changes" : "Add application"}</button>${editing ? '<button type="button" class="btn" data-act="cancelEdit">Cancel</button>' : ""}</div></form></details>
  <div class="row chips" role="group" aria-label="Show">${chips.filter(([f, n]) => n || f === filter || f === "Active").map(([f, n]) => `<button type="button" class="btn pick" data-filter="${f}" aria-pressed="${f === filter}">${f} ${n}</button>`).join("")}</div>
  ${list.length ? list.map(({ a }) => `<article class="card app"><div class="apphead"><div><b>${esc(a.company)}</b>${a.role ? `<br>${esc(a.role)}` : ""}</div>
      <select data-app="${esc(a.id)}" aria-label="Status for ${esc(a.company)}">${options(a.status)}</select></div>
    ${isDue(a) ? `<div class="notice">Follow up now. It was due ${fmt(parse(a.next))}. <button type="button" class="link" data-followed="${esc(a.id)}">I followed up</button></div>` : a.next ? `<p class="small">Follow up on ${fmt(parse(a.next))}</p>` : ""}
    ${a.note ? `<p class="small note">${esc(a.note)}</p>` : ""}
    <p class="mute small">${a.log.map(l => `${l.status} ${fmt(parse(l.date), { day: "numeric", month: "short" })}`).join(" → ")}</p>
    <div class="row">${a.url ? `<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">Open job</a>` : ""}<button type="button" class="btn" data-editapp="${esc(a.id)}" aria-label="Edit ${esc(a.company)}">Edit</button>
      <button type="button" class="btn" data-delapp="${esc(a.id)}" aria-label="Delete ${esc(a.company)}">Delete</button></div></article>`).join("")
    : `<p class="mute">${S.apps.length ? "Nothing here. Choose another filter above." : "Nothing yet. Add a job you want to apply to, and set its status to To apply."}</p>`}`;
}
function syncCard() {
  if (Y) return `<section class="card"><h2>Sync between devices</h2><p>On, using <b>${esc(Y.repo)}</b>. <span id="syncText" role="status">${esc(syncText())}</span></p>
    ${Y.pub ? "<p>This repository is public. Anyone can read your progress, scores, doubts and job applications: company, role, link, status and dates. Your notes are not uploaded and stay on this device.</p>" : ""}
    <div class="row"><button type="button" class="btn main" data-act="syncNow">Sync now</button><button type="button" class="btn" data-act="syncOff">Turn off on this device</button></div></section>`;
  const out = 'target="_blank" rel="noopener noreferrer"';
  return `<section class="card"><h2>Sync between devices</h2><p>Keep the same progress on your phone and laptop. It is saved in a GitHub repository that you own.</p>
    <details class="more"><summary>How to set it up, about 5 minutes</summary><ol>
      <li>Choose the repository. A <a href="https://github.com/new?name=job-sprint-data&visibility=private" ${out}>new private one</a> syncs everything. A public one, with a branch named <b>data</b>, syncs everything except notes, and anyone can read it.</li>
      <li><a href="https://github.com/settings/personal-access-tokens/new?name=job-sprint-sync&contents=write" ${out}>Create a token</a>. Under Repository access choose <b>Only select repositories</b> and pick only that one. Under Permissions set <b>Contents</b> to <b>Read and write</b>.</li>
      <li>Paste both below. Do the same on your other device.</li></ol>
      <p class="mute small">Treat the token like a password. It stays in this browser and is sent only to GitHub. Do not do this on a shared computer.</p></details>
    <form id="syncForm" autocomplete="off"><label class="f"><span>Repository, for example your-name/job-sprint</span><input type="text" name="repo" required maxlength="140" autocapitalize="off" spellcheck="false"></label>
      <label class="f"><span>Token</span><input type="password" name="token" required maxlength="300" autocomplete="off"></label>
      <button class="btn main">Connect</button></form></section>`;
}
function settingsView() {
  return `<h1>Settings</h1>
  <section class="card"><h2>Start date</h2><p>Missed a few days? Restart from the day you stopped, and the rest of the plan moves with it.</p>
    <label class="f"><span>Day 1 is on</span><input type="date" id="start" value="${S.start}"></label>
    <button type="button" class="btn" data-act="shift">Make my first unfinished day today</button></section>
  ${syncCard()}
  <section class="card"><h2>Backup</h2><p>${Y ? `Sync copies mistakes too${Y.pub ? ", and does not include notes" : ""}, so keep a backup now and then.` : "Your progress is saved only in this browser. Download a backup now and then."}</p>
    <div class="row"><button type="button" class="btn main" data-act="export">Download backup</button>
    <label class="btn">Restore backup<input type="file" id="import" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px"></label></div></section>
  <section class="card"><h2>Start over</h2><p>This deletes your progress, topics, project ticks, notes, applications and questions from this browser.${Y ? " It also turns off sync here. The copy on GitHub and your other devices stays." : ""}</p>
    <button type="button" class="btn danger" data-act="reset">Delete everything</button></section>`;
}
function render(focus) {
  $("#main").innerHTML = { today: todayView, plan: planView, syllabus: syllabusView, project: projectView, jobs: jobsView, settings: settingsView }[view]();
  document.querySelectorAll("nav button").forEach(b => b.dataset.view === view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  paintTimer();
  if (focus) { scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }
}

/* Redraw without closing the sections the user has open or moving the page. */
function keepOpen() {
  const open = [...document.querySelectorAll("#main details")].map(x => x.open), y = scrollY; render();
  document.querySelectorAll("#main details").forEach((x, i) => { x.open = !!open[i]; }); scrollTo(0, y);
}

/* ---------- events ---------- */
const ACTIONS = {
  timer: toggleTimer,
  copy: copyPrompt,
  quizShow: () => { quiz.open = true; render(true); },
  quizEnd: () => { if (quiz.back) { view = "today"; step = "c"; } quiz = null; render(true); },
  cancelEdit: () => { editing = ""; render(true); },
  leave: () => { openDay(shown); render(true); },
  done: () => { Object.assign(dayState(shown), { status: "done", a: true, b: true, c: true }); save(); openDay(shown); render(true); },
  small: () => { dayState(shown).status = "small"; save(); openDay(shown); render(true); },
  undo: () => { dayState(shown).status = ""; save(); render(); },
  shift: () => {
    const n = DAYS.findIndex((_, i) => !statusOf(i));
    if (n < 0) return toast("Every day is finished.");
    const d = new Date(); d.setDate(d.getDate() - n); S.start = iso(d); openDay(n); save(); render(true);
    toast(`Plan moved. Today is day ${n + 1}.`);
  },
  export: () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }));
    a.download = `job-sprint-backup-${iso(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  syncNow: () => { syncNow(); },
  syncOff: () => { if (confirm("Turn off sync on this device? Your progress stays here and on GitHub.")) { disconnect(); render(); } },
  reset: () => { if (confirm("Delete all progress in this browser? This cannot be undone.")) { disconnect(); S = blank(); editing = ""; openDay(clampDay(calendarDay())); save(); render(true); } }
};
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.view) { view = d.view; editing = ""; quiz = null; if (view === "today" && shown !== clampDay(calendarDay())) openDay(clampDay(calendarDay())); render(true); }
  else if (d.day) { openDay(Number(d.day)); render(true); }
  else if (d.level) { const t = TOPICS.find(x => x.id === d.level); S.topics[t.id] = (levelOf(t) + 1) % 3; save(); keepOpen(); [...document.querySelectorAll("[data-level]")].find(x => x.dataset.level === t.id).focus({ preventScroll: true }); }
  else if (d.test) { stopTimer(); quiz = { id: d.test, i: 0, score: 0, open: false, back: view === "today" && step === "c" }; step = ""; view = "syllabus"; render(true); }
  else if (d.mark) {
    const list = quizList(), [q, answer] = list[quiz.i], topic = TOPICS.find(t => t.id === quiz.id); quiz.score += Number(d.mark);
    if (d.mark !== "2") {
      const old = S.questions.find(x => x.text === q);
      if (old) old.done = false; // missed again, so open it again
      else S.questions.unshift({ id: newId(), text: q, done: false, answer, day: topic ? topic.day : -1 });
    }
    quiz.i++; quiz.open = false;
    if (quiz.i === list.length) S.tests[quiz.id] = { score: quiz.score, date: iso(new Date()) };
    save(); render(true);
  }
  else if (d.sofar) copySoFar(Number(d.sofar));
  else if (d.go) goStep(d.go);
  else if (d.next) { dayState(shown)[d.next === "b" ? "a" : "b"] = true; save(); goStep(d.next); }
  else if (d.act) ACTIONS[d.act]();
  else if (d.filter) { filter = d.filter; view = "jobs"; render(); }
  else if (d.editapp) { editing = d.editapp; render(true); $("#appForm [name=company]").focus(); }
  else if (d.followed) { const a = S.apps.find(x => x.id === d.followed); if (a) a.next = inDays(FOLLOW_UP_DAYS); save(); render(); toast(`Good. Next follow-up in ${FOLLOW_UP_DAYS} days.`); }
  else if (d.delapp) { if (confirm("Delete this application?")) { S.apps = S.apps.filter(a => a.id !== d.delapp); editing = ""; save(); render(); } }
  else if (d.q) { const q = S.questions.find(x => x.id === d.q); if (q) q.done = !q.done; save(); render(); }
  else if (d.ask) { const q = S.questions.find(x => x.id === d.ask); if (q) askAI(q); }
  else if (d.delq) { S.questions = S.questions.filter(q => q.id !== d.delq); save(); render(); }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.build) { S.build[t.dataset.build] = t.checked; save(); keepOpen(); [...document.querySelectorAll("[data-build]")].find(x => x.dataset.build === t.dataset.build).focus({ preventScroll: true }); }
  else if (t.dataset.app) { const a = S.apps.find(x => x.id === t.dataset.app); if (a) setStatus(a, t.value); save(); render(); }
  else if (t.id === "start" && validDate(t.value)) { S.start = t.value; openDay(clampDay(calendarDay())); view = "settings"; save(); toast("Start date saved."); }
  else if (t.id === "import" && t.files[0]) {
    try {
      const raw = JSON.parse(await t.files[0].text());
      if (!raw || !validDate(raw.start) || typeof raw.days !== "object") throw new Error("not a backup");
      if (!confirm(`Replace the progress in this browser${Y ? " and on your synced devices" : ""} with this backup?`)) { t.value = ""; return; }
      S = clean(raw); editing = ""; openDay(clampDay(calendarDay())); save(); render(true); toast("Backup restored.");
    } catch { t.value = ""; toast("That file is not a Job Sprint backup. Nothing was changed."); }
  }
});
document.addEventListener("input", e => { if (e.target.id === "note") { dayState(shown).note = e.target.value; save(); } });
document.addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.target);
  if (e.target.id === "syncForm") return connect(f.get("repo"), f.get("token"));
  if (e.target.id === "appForm" && f.get("company").trim()) {
    const link = f.get("url").trim(), url = webLink(link);
    if (link && !url) return toast("That job link does not look right. Paste the full web address.");
    const status = f.get("status"), next = validDate(f.get("next")) ? f.get("next") : "";
    const old = S.apps.find(x => x.id === editing), a = old || { id: newId(), date: iso(new Date()), status, log: [{ status, date: iso(new Date()) }], next: "" };
    Object.assign(a, { company: f.get("company").trim(), role: f.get("role").trim(), url, note: f.get("note").trim(), next });
    if (old) setStatus(a, status);
    else { if (!next && status === "Applied") a.next = inDays(FOLLOW_UP_DAYS); S.apps.unshift(a); }
    if (ENDED.includes(a.status)) a.next = "";
    editing = ""; filter = "Active"; toast(old ? "Changes saved." : "Application added.");
  }
  else if (e.target.id === "qForm" && f.get("q").trim()) { S.questions.unshift({ id: newId(), text: f.get("q").trim(), done: false, answer: "", day: view === "today" ? shown : -1 }); toast("Doubt saved. Carry on, and come back to it later."); }
  else return;
  save(); render();
});
/* A tab left open overnight should move on to the new day. */
let seen = calendarDay();
document.addEventListener("visibilitychange", () => {
  const n = calendarDay();
  if (Y) syncNow(); // send changes when leaving, fetch them when coming back
  if (!document.hidden && n !== seen) { seen = n; if (view === "today" && !step) { openDay(clampDay(n)); render(); } }
});
addEventListener("online", syncNow);
setInterval(() => { if (!document.hidden) syncNow(); }, 120000);
/* Another tab saved: use its data, so an old tab never overwrites newer progress. */
addEventListener("storage", e => {
  if (e.key === KEY && e.newValue) { try { adopt(clean(JSON.parse(e.newValue))); hadData = true; refresh(); } catch { /* keep what we have */ } }
  if (e.key === SYNC_KEY) { Y = loadSync(); if (view === "settings") refresh(); }
});

render(); syncNow();
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel="manifest"]')) navigator.serviceWorker.register("sw.js").catch(() => {});
