/* Job Sprint. No framework, no server. Progress lives in this browser's localStorage. */
"use strict";
const KEY = "job-sprint-v1";
const TYPES = { study: "Study", build: "Build", jobs: "Job search", mock: "Interview practice" };
const STATUSES = ["Applied", "Recruiter call", "Interview", "Offer", "Closed"];
const FIELDS = ["type", "title", "learn", "make", "done", "extra", "tiny", "res"];
const DAYS = WEEKS.flatMap((w, wi) => w.days.map(row => {
  const d = Object.fromEntries(FIELDS.map((f, i) => [f, row[i]]));
  return { ...d, week: wi, res: d.res.split(" ") };
}));
const PHASES = [["Learn", 25], ["Break", 5], ["Do", 25]];

/* ---------- state ---------- */
const blank = () => ({ start: "2026-12-28", days: {}, apps: [], questions: [] });
/* Accept only the shapes we expect, so a bad backup file cannot break the app. */
function clean(raw) {
  const s = blank();
  if (!raw || typeof raw !== "object") return s;
  if (validDate(raw.start)) s.start = raw.start;
  if (raw.days && typeof raw.days === "object") for (const [k, v] of Object.entries(raw.days)) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 0 || n >= DAYS.length || !v || typeof v !== "object") continue;
    s.days[n] = { status: ["done", "small"].includes(v.status) ? v.status : "", a: !!v.a, b: !!v.b, c: !!v.c, note: String(v.note || "") };
  }
  if (Array.isArray(raw.apps)) s.apps = raw.apps.filter(a => a && a.company).map(a => ({
    company: String(a.company), role: String(a.role || ""), date: validDate(a.date) ? a.date : iso(new Date()),
    status: STATUSES.includes(a.status) ? a.status : STATUSES[0] }));
  if (Array.isArray(raw.questions)) s.questions = raw.questions.filter(q => q && q.text).map(q => ({ text: String(q.text), done: !!q.done }));
  return s;
}
function validDate(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parse(s)) && iso(parse(s)) === s; }
function iso(d) { return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); }
function parse(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
let S = blank();
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch { /* first run or unreadable data */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { toast("Could not save. Check that this browser allows site data."); return false; }
}
const dayState = n => S.days[n] || (S.days[n] = { status: "", a: false, b: false, c: false, note: "" });
const statusOf = n => S.days[n]?.status || "";

/* ---------- dates ---------- */
const dateOf = n => { const d = parse(S.start); d.setDate(d.getDate() + n); return d; };
const calendarDay = () => { const t = new Date(); return Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - parse(S.start)) / 864e5); };
const clampDay = n => Math.min(Math.max(n, 0), DAYS.length - 1);
const fmt = (d, o = { weekday: "short", day: "numeric", month: "short" }) => d.toLocaleDateString("en-IN", o);

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let toastTimer;
function toast(t) { $("#toast").textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $("#toast").textContent = ""; }, 5000); }
let view = "today", shown = clampDay(calendarDay());

/* ---------- timer: based on the clock, so it stays right in a background tab ---------- */
const T = { phase: 0, left: PHASES[0][1] * 60, end: 0, id: 0 };
let audio;
function beep() {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = 660; g.gain.setValueAtTime(0.2, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.9);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.9);
}
const mmss = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
function setPhase(p) { clearInterval(T.id); T.id = 0; T.phase = p; T.left = PHASES[p][1] * 60; paintTimer(); }
function tick() {
  T.left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000));
  if (T.left > 0) return paintTimer();
  beep();
  const ended = PHASES[T.phase][0], next = (T.phase + 1) % PHASES.length;
  setPhase(next);
  toast(next ? `${ended} finished. Next: ${PHASES[next][0]}.` : "Session finished. Mark the day done.");
}
function toggleTimer() {
  if (T.id) { tick(); clearInterval(T.id); T.id = 0; return paintTimer(); }
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* silent timer is fine */ }
  T.end = Date.now() + T.left * 1000; T.id = setInterval(tick, 500); paintTimer();
}
function paintTimer() {
  document.title = T.id ? `${mmss(T.left)} ${PHASES[T.phase][0]}` : "Job Sprint";
  if (!$("#clock")) return;
  $("#clock").textContent = mmss(T.left);
  $("#phase").textContent = `${PHASES[T.phase][0]}, ${PHASES[T.phase][1]} minutes`;
  $("#go").textContent = T.id ? "Pause" : "Start";
}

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
  const day = `Topic: ${d.title}\nPart of: ${w.title}\nWhat to cover: ${d.learn}\nToday's exercise: ${d.make}\nI am finished when: ${d.done}`;
  const honest = "If you are not sure about something, or it depends on the version, say so and tell me which official documentation page to check.";
  if (kind === "quiz") return `${ABOUT_ME}\n\n${day}\n\nI have finished this. Check whether I really understand it.
1. Ask me 7 questions, ONE at a time, from easy to hard. Wait for my answer each time.
2. Include one "explain it to a beginner" question, one practical problem and one tricky interview follow-up.
3. After each answer say whether it is correct, what I missed, and a strong short answer. Do not be generous.
4. At the end give me a score out of 10, my weak points, and what to revise for 15 minutes.\n${honest}`;
  return `${ABOUT_ME}\n\n${day}\n\n${TEACH[d.type]}\n${honest}\n\nStart now with the first part only.`;
}
let promptKind = "teach";
async function copyPrompt() {
  const box = $("#prompt");
  try { await navigator.clipboard.writeText(box.value); }
  catch { /* older browsers and some local files */
    box.focus(); box.select();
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
function todayView() {
  const n = shown, d = DAYS[n], w = WEEKS[d.week], st = S.days[n] || {}, now = calendarDay();
  const where = n === now ? "Today" : fmt(dateOf(n));
  const banner = now < 0 ? `<div class="notice">Your plan starts on ${fmt(dateOf(0))}. This is day 1.</div>`
    : now >= DAYS.length && n === DAYS.length - 1 ? `<div class="notice">The 12 weeks are over. Set a new start date in Settings to go again.</div>`
    : n !== now && now >= 0 && now < DAYS.length ? `<div class="notice">You are looking at another day. <button type="button" class="link" data-day="${now}">Back to today</button></div>` : "";
  const step = (k, name, text) => `<li><label><input type="checkbox" data-step="${k}"${st[k] ? " checked" : ""}><span><b>${name}</b>${esc(text)}</span></label></li>`;
  return `${banner}
  <p class="mute">${where}, day ${n + 1} of ${DAYS.length}. ${TYPES[d.type]}.</p>
  <h1>${esc(d.title)}</h1>
  ${st.status ? `<div class="notice">${st.status === "done" ? "Done. That is all for today." : "10-minute version done. It counts."} <button type="button" class="link" data-act="undo">Undo</button></div>` : ""}
  <section class="card timer" aria-label="Focus timer">
    <div class="clock" id="clock"></div><div class="label" id="phase"></div>
    <button type="button" class="btn main" id="go" data-act="timer"></button>
    <button type="button" class="btn" data-act="skip">Skip</button>
  </section>
  <section class="card"><ul class="steps">
    ${step("a", "Learn, 25 min", d.learn)}${step("b", "Do, 25 min", d.make)}${step("c", "Finished when", d.done)}
  </ul></section>
  <section class="card"><h2>Learn it with AI</h2>
    <p>Copy a prompt and paste it into ChatGPT, Claude, Gemini or any other AI chat.</p>
    <div class="row" role="group" aria-label="Prompt type">
      <button type="button" class="btn pick" data-kind="teach" aria-pressed="${promptKind === "teach"}">${{ study: "Teach me", build: "Guide me", jobs: "Coach me", mock: "Practise with me" }[d.type]}</button>
      <button type="button" class="btn pick" data-kind="quiz" aria-pressed="${promptKind === "quiz"}">Quiz me after</button></div>
    <textarea id="prompt" class="prompt" readonly aria-label="Prompt text">${esc(promptFor(n, promptKind))}</textarea>
    <button type="button" class="btn main" data-act="copy">Copy prompt</button>
    <p class="mute small" style="margin-top:10px">AI can be wrong. Check anything surprising against the resources below, and never paste company data.</p></section>
  <section class="card"><h2>Resources</h2><ul class="res">${d.res.map(k => `<li><a href="${esc(RESOURCES[k][1])}" target="_blank" rel="noopener noreferrer">${esc(RESOURCES[k][0])}</a></li>`).join("")}</ul>
    <p class="mute small" style="margin-top:10px">Your courses this week: ${esc(w.course)}</p></section>
  <div class="row"><button type="button" class="btn main" data-act="done">Mark day done</button>
    <button type="button" class="btn" data-act="small">I only did 10 minutes</button></div>
  <section class="card"><h2>Low energy? Do only this</h2><p>${esc(d.tiny)}</p>
    <h2 style="margin-top:16px">Still fresh? Extra 30 min</h2><p>${esc(d.extra)}</p></section>
  <label class="f"><span>Notes for this day</span><textarea id="note">${esc(st.note || "")}</textarea></label>
  <div class="row">${n > 0 ? `<button type="button" class="btn" data-day="${n - 1}">Previous day</button>` : ""}
    ${n < DAYS.length - 1 ? `<button type="button" class="btn" data-day="${n + 1}">Next day</button>` : ""}</div>
  <section style="margin-top:26px"><p><b>Week ${d.week + 1}: ${esc(w.title)}</b><br>${esc(w.goal)}</p>${strip()}</section>`;
}
function planView() {
  const now = calendarDay(), cur = DAYS[clampDay(now)].week;
  return `<h1>12-week plan</h1>${strip()}${WEEKS.map((w, wi) => {
    const first = wi * 7, count = w.days.filter((_, i) => statusOf(first + i)).length;
    return `<details class="week"${wi === cur ? " open" : ""}><summary>Week ${wi + 1}: ${esc(w.title)} <span>(${count}/7)</span></summary><div class="in">
      <p>${esc(w.goal)}</p><p class="mute small">Courses: ${esc(w.course)}</p>
      ${w.days.map((row, i) => { const n = first + i, s = statusOf(n);
        return `<button type="button" class="dayrow${n === now ? " now" : ""}" data-day="${n}"><span class="d">${fmt(dateOf(n))}</span><span>${esc(row[1])}</span><span class="s">${s === "done" ? "Done" : s === "small" ? "10 min" : ""}</span></button>`; }).join("")}
    </div></details>`; }).join("")}`;
}
function jobsView() {
  const reached = s => S.apps.filter(a => a.status === s).length;
  const from = parse(iso(new Date())); from.setDate(from.getDate() - 6);
  const week = S.apps.filter(a => parse(a.date) >= from).length;
  return `<h1>Job search</h1>
  <p>${S.apps.length} applications, ${week} in the last 7 days. Now in progress: ${reached("Recruiter call")} recruiter calls, ${reached("Interview")} interviews, ${reached("Offer")} offers.</p>
  <form class="card" id="appForm"><h2>Add an application</h2><div class="two">
    <label class="f"><span>Company</span><input type="text" name="company" required maxlength="80"></label>
    <label class="f"><span>Role</span><input type="text" name="role" maxlength="80"></label></div>
    <button class="btn main">Add application</button></form>
  <section class="card"><h2>Applications</h2>${S.apps.length ? S.apps.map((a, i) => `<div class="item"><span class="t"><b>${esc(a.company)}</b> ${esc(a.role)}<br><span class="mute small">${fmt(parse(a.date))}</span></span>
    <select data-app="${i}" aria-label="Status for ${esc(a.company)}">${STATUSES.map(s => `<option${s === a.status ? " selected" : ""}>${s}</option>`).join("")}</select>
    <button type="button" class="btn" data-delapp="${i}" aria-label="Delete ${esc(a.company)}">Delete</button></div>`).join("") : `<p class="mute">Nothing yet. Add your first one above.</p>`}</section>
  <form class="card" id="qForm"><h2>Questions I could not answer</h2>
    <label class="f"><span>Question</span><input type="text" name="q" required maxlength="300"></label><button class="btn main">Add question</button>
    <div style="margin-top:12px">${S.questions.map((q, i) => `<div class="item"><span class="t${q.done ? " struck" : ""}">${esc(q.text)}</span>
      <button type="button" class="btn" data-q="${i}">${q.done ? "Reopen" : "I know it now"}</button><button type="button" class="btn" data-delq="${i}" aria-label="Delete question">Delete</button></div>`).join("")}</div></form>`;
}
function settingsView() {
  return `<h1>Settings</h1>
  <section class="card"><h2>Start date</h2><p>Missed a few days? Restart from the day you stopped, and the rest of the plan moves with it.</p>
    <label class="f"><span>Day 1 is on</span><input type="date" id="start" value="${S.start}"></label>
    <button type="button" class="btn" data-act="shift">Make my first unfinished day today</button></section>
  <section class="card"><h2>Backup</h2><p>Your progress is saved only in this browser. Download a backup to move it to another device.</p>
    <div class="row"><button type="button" class="btn main" data-act="export">Download backup</button>
    <label class="btn">Restore backup<input type="file" id="import" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px"></label></div></section>
  <section class="card"><h2>Start over</h2><p>This deletes your progress, notes, applications and questions from this browser.</p>
    <button type="button" class="btn danger" data-act="reset">Delete everything</button></section>`;
}
function render(focus) {
  $("#main").innerHTML = { today: todayView, plan: planView, jobs: jobsView, settings: settingsView }[view]();
  document.querySelectorAll("nav button").forEach(b => b.dataset.view === view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  paintTimer();
  if (focus) { scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }
}

/* ---------- events ---------- */
const ACTIONS = {
  timer: toggleTimer,
  copy: copyPrompt,
  skip: () => setPhase((T.phase + 1) % PHASES.length),
  done: () => { dayState(shown).status = "done"; save(); render(true); },
  small: () => { dayState(shown).status = "small"; save(); render(true); },
  undo: () => { dayState(shown).status = ""; save(); render(); },
  shift: () => {
    const n = DAYS.findIndex((_, i) => !statusOf(i));
    if (n < 0) return toast("Every day is finished.");
    const d = new Date(); d.setDate(d.getDate() - n); S.start = iso(d); shown = n; view = "today"; save(); render(true);
    toast(`Plan moved. Today is day ${n + 1}.`);
  },
  export: () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }));
    a.download = `job-sprint-backup-${iso(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  reset: () => { if (confirm("Delete all progress in this browser? This cannot be undone.")) { S = blank(); shown = clampDay(calendarDay()); save(); render(true); } }
};
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.view) { view = d.view; if (view === "today") shown = clampDay(calendarDay()); render(true); }
  else if (d.day) { shown = Number(d.day); view = "today"; promptKind = "teach"; render(true); }
  else if (d.kind) {
    promptKind = d.kind; $("#prompt").value = promptFor(shown, promptKind); $("#prompt").scrollTop = 0;
    document.querySelectorAll("[data-kind]").forEach(k => k.setAttribute("aria-pressed", k.dataset.kind === promptKind));
  }
  else if (d.act) ACTIONS[d.act]();
  else if (d.delapp) { if (confirm("Delete this application?")) { S.apps.splice(Number(d.delapp), 1); save(); render(); } }
  else if (d.q) { const q = S.questions[Number(d.q)]; q.done = !q.done; save(); render(); }
  else if (d.delq) { S.questions.splice(Number(d.delq), 1); save(); render(); }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.step) { dayState(shown)[t.dataset.step] = t.checked; save(); }
  else if (t.dataset.app) { S.apps[Number(t.dataset.app)].status = t.value; save(); render(); }
  else if (t.id === "start" && validDate(t.value)) { S.start = t.value; shown = clampDay(calendarDay()); save(); toast("Start date saved."); }
  else if (t.id === "import" && t.files[0]) {
    try {
      const raw = JSON.parse(await t.files[0].text());
      if (!raw || !validDate(raw.start) || typeof raw.days !== "object") throw new Error("not a backup");
      if (!confirm("Replace the progress in this browser with this backup?")) { t.value = ""; return; }
      S = clean(raw); shown = clampDay(calendarDay()); save(); render(true); toast("Backup restored.");
    } catch { t.value = ""; toast("That file is not a Job Sprint backup. Nothing was changed."); }
  }
});
document.addEventListener("input", e => { if (e.target.id === "note") { dayState(shown).note = e.target.value; save(); } });
document.addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.target);
  if (e.target.id === "appForm" && f.get("company").trim()) S.apps.unshift({ company: f.get("company").trim(), role: f.get("role").trim(), date: iso(new Date()), status: STATUSES[0] });
  else if (e.target.id === "qForm" && f.get("q").trim()) S.questions.unshift({ text: f.get("q").trim(), done: false });
  else return;
  save(); render();
});
/* A tab left open overnight should move on to the new day. */
let seen = calendarDay();
document.addEventListener("visibilitychange", () => {
  const n = calendarDay();
  if (!document.hidden && n !== seen) { seen = n; if (view === "today" && !T.id) { shown = clampDay(n); render(); } }
});

render();
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel="manifest"]')) navigator.serviceWorker.register("sw.js").catch(() => {});
