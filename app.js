/* Job Sprint. No framework, no server. Progress lives in this browser's localStorage. */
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
/* The steps of a day. "tiny" is the 10-minute version. Minutes 0 = no timer. */
const STEPS = { a: ["Learn", 25], b: ["Do", 25], c: ["Check", 0], tiny: ["Quick version", 10] };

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
  if (Array.isArray(raw.apps)) s.apps = raw.apps.filter(a => a && a.company).map(a => {
    const status = STATUSES.includes(a.status) ? a.status : "Applied", date = validDate(a.date) ? a.date : iso(new Date());
    const log = (Array.isArray(a.log) ? a.log : []).filter(l => l && STATUSES.includes(l.status) && validDate(l.date)).map(l => ({ status: l.status, date: l.date }));
    return { company: String(a.company), role: String(a.role || ""), url: webLink(a.url), note: String(a.note || ""),
      next: validDate(a.next) ? a.next : "", date, status, log: log.length ? log : [{ status, date }] };
  });
  if (Array.isArray(raw.questions)) s.questions = raw.questions.filter(q => q && q.text).map(q => ({ text: String(q.text), done: !!q.done }));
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

const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

/* ---------- applications ---------- */
let filter = "Active", editing = -1;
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
  <div class="row">${n > 0 ? `<button type="button" class="link" data-day="${n - 1}">Previous day</button>` : ""}
    ${n < DAYS.length - 1 ? `<button type="button" class="link" data-day="${n + 1}">Next day</button>` : ""}</div>`;
}
function stepView(n, d, st) {
  const kind = step === "c" ? "quiz" : step === "tiny" ? "tiny" : "teach";
  /* Study days end by answering the opening question. Other days end with a result, so they show that instead. */
  const answer = step === "c" && d.type === "study";
  const text = answer ? HOOKS[n] : { a: d.learn, b: d.make, c: d.done, tiny: d.tiny }[step];
  const small = { a: "Learn just this", b: "Now do it yourself", c: answer ? "Now answer your question out loud" : "You are finished when", tiny: "Do only this" }[step];
  const ask = { a: "Let an AI teach you", b: "Stuck? Ask the AI for a hint", c: "Let the AI quiz you", tiny: "Let an AI help you" }[step];
  const tabs = step === "tiny" ? "" : `<div class="steptabs" role="group" aria-label="Steps">${["a", "b", "c"].map((k, i) =>
    `<button type="button" data-go="${k}"${k === step ? ' aria-current="step"' : ""}>${i + 1}. ${STEPS[k][0]}</button>`).join("")}</div>`;
  const next = { a: '<button type="button" class="btn main big" data-next="b">I get it. Next: do it</button>', b: '<button type="button" class="btn main big" data-next="c">Done. Next: check myself</button>',
    c: '<button type="button" class="btn main big" data-act="done">Finish the day</button>', tiny: '<button type="button" class="btn main big" data-act="small">Done with my 10 minutes</button>' }[step];
  return `<div class="${d.type} steps"><button type="button" class="link" data-act="leave">Back</button>${tabs}
  ${answer ? "" : `<p class="question">${esc(HOOKS[n])}</p>`}
  <p class="mute">${small}</p><h1 class="task">${esc(text)}</h1>
  ${answer ? `<p>You are finished when: ${esc(d.done)}</p>` : step === "a" ? `<p>${esc(GAINS[n])}</p>` : ""}
  ${STEPS[step][1] ? `<div class="timer"><span class="clock" id="clock"></span><button type="button" class="btn" id="go" data-act="timer"></button></div>` : ""}
  <section class="card"><h2>${ask}</h2><p>Copy this and paste it into any AI chat.</p>
    <button type="button" class="btn main" data-act="copy">Copy prompt</button>
    <details class="more"><summary>See the prompt</summary><textarea id="prompt" class="prompt" readonly aria-label="Prompt text">${esc(promptFor(n, kind))}</textarea>
      <p class="mute small">AI can be wrong. Check surprises against the official links, and never paste company data.</p></details>
    ${step === "c" ? "" : `<details class="more"><summary>Read it yourself instead</summary>${links(d)}<p class="mute small">In your courses this week: ${esc(WEEKS[d.week].course)}</p></details>`}</section>
  ${step === "a" ? "" : `<label class="f"><span>Notes in your own words</span><textarea id="note">${esc(st.note || "")}</textarea></label>`}
  ${step === "c" ? `<details class="more"><summary>Still fresh? An extra 30 minutes</summary><p>${esc(d.extra)}</p></details>` : ""}
  <div class="nextbar">${next}</div></div>`;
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
  const sent = S.apps.filter(a => a.status !== "To apply"), replied = sent.filter(a => a.log.some(l => REPLIED.includes(l.status)));
  const week = sent.filter(a => a.date > inDays(-7)).length, due = S.apps.filter(isDue).length;
  const match = { All: () => true, Active: a => !ENDED.includes(a.status), "Follow up": isDue };
  const test = match[filter] || (a => a.status === filter);
  const chips = ["Active", "Follow up", ...STATUSES, "All"].map(f => [f, S.apps.filter(match[f] || (a => a.status === f)).length]);
  const list = S.apps.map((a, i) => ({ a, i })).filter(x => test(x.a)).sort((x, y) => isDue(y.a) - isDue(x.a) || y.a.date.localeCompare(x.a.date) || x.i - y.i);
  const e = S.apps[editing] || { company: "", role: "", url: "", note: "", next: "", status: "Applied" };
  const text = (name, label, max, more = "") => `<label class="f"><span>${label}</span><input type="text" name="${name}" maxlength="${max}" value="${esc(e[name])}" ${more}></label>`;
  const options = cur => STATUSES.map(s => `<option${s === cur ? " selected" : ""}>${s}</option>`).join("");
  return `<h1>Applications</h1>
  <div class="stats"><div><b>${sent.length}</b>sent</div><div><b>${week}</b>in the last 7 days</div><div><b>${replied.length}</b>replied${sent.length ? ` (${Math.round(100 * replied.length / sent.length)}%)` : ""}</div><div><b>${due}</b>to follow up</div></div>
  <details class="card" id="appBox"${editing >= 0 || !S.apps.length ? " open" : ""}><summary>${editing >= 0 ? `Edit ${esc(e.company)}` : "Add an application"}</summary>
  <form id="appForm"><div class="two">
    ${text("company", "Company", 80, "required")}${text("role", "Role", 80)}
    ${text("url", "Job link", 500, 'inputmode="url" autocapitalize="off"')}
    <label class="f"><span>Status</span><select name="status">${options(e.status)}</select></label></div>
    <label class="f"><span>Follow up on (leave empty for ${FOLLOW_UP_DAYS} days after applying)</span><input type="date" name="next" value="${e.next}"></label>
    <label class="f"><span>Notes: contact person, referral, next round</span><textarea name="note" maxlength="2000">${esc(e.note)}</textarea></label>
    <div class="row"><button class="btn main">${editing >= 0 ? "Save changes" : "Add application"}</button>${editing >= 0 ? '<button type="button" class="btn" data-act="cancelEdit">Cancel</button>' : ""}</div></form></details>
  <div class="row chips" role="group" aria-label="Show">${chips.filter(([f, n]) => n || f === filter || f === "Active").map(([f, n]) => `<button type="button" class="btn pick" data-filter="${f}" aria-pressed="${f === filter}">${f} ${n}</button>`).join("")}</div>
  ${list.length ? list.map(({ a, i }) => `<article class="card app"><div class="apphead"><div><b>${esc(a.company)}</b>${a.role ? `<br>${esc(a.role)}` : ""}</div>
      <select data-app="${i}" aria-label="Status for ${esc(a.company)}">${options(a.status)}</select></div>
    ${isDue(a) ? `<div class="notice">Follow up now. It was due ${fmt(parse(a.next))}. <button type="button" class="link" data-followed="${i}">I followed up</button></div>` : a.next ? `<p class="small">Follow up on ${fmt(parse(a.next))}</p>` : ""}
    ${a.note ? `<p class="small note">${esc(a.note)}</p>` : ""}
    <p class="mute small">${a.log.map(l => `${l.status} ${fmt(parse(l.date), { day: "numeric", month: "short" })}`).join(" → ")}</p>
    <div class="row">${a.url ? `<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">Open job</a>` : ""}<button type="button" class="btn" data-editapp="${i}" aria-label="Edit ${esc(a.company)}">Edit</button>
      <button type="button" class="btn" data-delapp="${i}" aria-label="Delete ${esc(a.company)}">Delete</button></div></article>`).join("")
    : `<p class="mute">${S.apps.length ? "Nothing here. Choose another filter above." : "Nothing yet. Add a job you want to apply to, and set its status to To apply."}</p>`}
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
  cancelEdit: () => { editing = -1; render(true); },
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
  reset: () => { if (confirm("Delete all progress in this browser? This cannot be undone.")) { S = blank(); editing = -1; openDay(clampDay(calendarDay())); save(); render(true); } }
};
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.view) { view = d.view; editing = -1; if (view === "today" && shown !== clampDay(calendarDay())) openDay(clampDay(calendarDay())); render(true); }
  else if (d.day) { openDay(Number(d.day)); render(true); }
  else if (d.go) goStep(d.go);
  else if (d.next) { dayState(shown)[d.next === "b" ? "a" : "b"] = true; save(); goStep(d.next); }
  else if (d.act) ACTIONS[d.act]();
  else if (d.filter) { filter = d.filter; view = "jobs"; render(); }
  else if (d.editapp) { editing = Number(d.editapp); render(true); $("#appForm [name=company]").focus(); }
  else if (d.followed) { S.apps[Number(d.followed)].next = inDays(FOLLOW_UP_DAYS); save(); render(); toast(`Good. Next follow-up in ${FOLLOW_UP_DAYS} days.`); }
  else if (d.delapp) { if (confirm("Delete this application?")) { S.apps.splice(Number(d.delapp), 1); editing = -1; save(); render(); } }
  else if (d.q) { const q = S.questions[Number(d.q)]; q.done = !q.done; save(); render(); }
  else if (d.delq) { S.questions.splice(Number(d.delq), 1); save(); render(); }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.app) { setStatus(S.apps[Number(t.dataset.app)], t.value); save(); render(); }
  else if (t.id === "start" && validDate(t.value)) { S.start = t.value; openDay(clampDay(calendarDay())); view = "settings"; save(); toast("Start date saved."); }
  else if (t.id === "import" && t.files[0]) {
    try {
      const raw = JSON.parse(await t.files[0].text());
      if (!raw || !validDate(raw.start) || typeof raw.days !== "object") throw new Error("not a backup");
      if (!confirm("Replace the progress in this browser with this backup?")) { t.value = ""; return; }
      S = clean(raw); editing = -1; openDay(clampDay(calendarDay())); save(); render(true); toast("Backup restored.");
    } catch { t.value = ""; toast("That file is not a Job Sprint backup. Nothing was changed."); }
  }
});
document.addEventListener("input", e => { if (e.target.id === "note") { dayState(shown).note = e.target.value; save(); } });
document.addEventListener("submit", e => {
  e.preventDefault(); const f = new FormData(e.target);
  if (e.target.id === "appForm" && f.get("company").trim()) {
    const link = f.get("url").trim(), url = webLink(link);
    if (link && !url) return toast("That job link does not look right. Paste the full web address.");
    const status = f.get("status"), next = validDate(f.get("next")) ? f.get("next") : "";
    const old = S.apps[editing], a = old || { date: iso(new Date()), status, log: [{ status, date: iso(new Date()) }], next: "" };
    Object.assign(a, { company: f.get("company").trim(), role: f.get("role").trim(), url, note: f.get("note").trim(), next });
    if (old) setStatus(a, status);
    else { if (!next && status === "Applied") a.next = inDays(FOLLOW_UP_DAYS); S.apps.unshift(a); }
    if (ENDED.includes(a.status)) a.next = "";
    editing = -1; filter = "Active"; toast(old ? "Changes saved." : "Application added.");
  }
  else if (e.target.id === "qForm" && f.get("q").trim()) S.questions.unshift({ text: f.get("q").trim(), done: false });
  else return;
  save(); render();
});
/* A tab left open overnight should move on to the new day. */
let seen = calendarDay();
document.addEventListener("visibilitychange", () => {
  const n = calendarDay();
  if (!document.hidden && n !== seen) { seen = n; if (view === "today" && !step) { openDay(clampDay(n)); render(); } }
});

render();
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel="manifest"]')) navigator.serviceWorker.register("sw.js").catch(() => {});
