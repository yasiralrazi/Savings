const ALL = 66795; // 1 + 2 + ... + 365
const MONTHS = "জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর".split(" ");
const bn = n => Number(n).toLocaleString("bn-BD");
const dayNo = (m, d) => (Date.UTC(2027, m, d) - Date.UTC(2027, 0, 1)) / 864e5 + 1;
const length = m => new Date(2027, m + 1, 0).getDate();

let session = load("session", null);
let saved = new Set(), pending = {}, plan = [];
let now = new Date();
let today = now.getFullYear() === 2027 ? dayNo(now.getMonth(), now.getDate()) : 0;
let month = today ? now.getMonth() : 0;
let shown = 0, last, timer, busy = false;

const profile = () => load("profile:" + session.user, {});
function tab(name) {
  document.querySelector(".tabs").style.setProperty("--i", ["home", "calp", "prof"].indexOf(name));
  document.querySelectorAll("[data-panel]").forEach(p => p.hidden = p.dataset.panel !== name);
  document.querySelectorAll("[data-tab]").forEach(b => b.dataset.tab === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
}
function drawProfile() {
  const p = profile();
  $("pname").textContent = p.name || "আপনার নাম যোগ করুন";
  $("pmail").textContent = session.user;
  document.querySelectorAll(".avatar").forEach(a => {
    a.style.backgroundImage = p.photo ? `url("${p.photo}")` : "";
    a.innerHTML = p.photo ? "" : '<i class="fa-solid fa-user"></i>';
  });
  const info = $("info");
  info.innerHTML = "";
  const add = (k, v) => { const t = document.createElement("dt"), d = document.createElement("dd"); t.textContent = k; d.textContent = v || "যোগ করা হয়নি"; info.append(t, d); };
  add("ইমেইল/ইউজার", session.user);
  for (const input of $("pform").querySelectorAll("input")) {
    input.value = p[input.name] || "";
    add(input.parentElement.textContent.trim(), p[input.name]);
  }
}
function saveProfile(changes) {
  try { localStorage.setItem("profile:" + session.user, JSON.stringify({ ...profile(), ...changes })); }
  catch { toast("সেভ হয়নি, ডিভাইসে জায়গা নেই", false); return; }
  drawProfile(); update();
  if (changes.photo) {
    store("newphoto:" + session.user, true);
    syncPhoto().then(ok => toast(ok ? "ছবি সেভ হলো" : "ছবি অনলাইনে যায়নি, পরে আবার চেষ্টা হবে", false));
    return;
  }
  store("unsent:" + session.user, true);
  syncProfile().then(ok => toast(ok ? "প্রোফাইল সেভ হলো" : "অনলাইনে সেভ হয়নি, পরে আবার চেষ্টা হবে", false));
}

// অনলাইনের প্রোফাইল আনে; না-পাঠানো বদল থাকলে আগে পাঠায়
async function syncProfile() {
  const who = session;
  if (!who) return false;
  const key = "unsent:" + who.user;
  const send = () => {
    const { photo, phone, ...fields } = profile();
    return api({ action: "profile", token: who.token, profile: fields });
  };
  try {
    const unsent = load(key, false);
    let data = unsent ? await send() : await api({ action: "profile", token: who.token });
    if (session !== who || !data.profile) return false;
    const local = profile(), merged = { ...local };
    for (const k in data.profile) if (data.profile[k]) merged[k] = data.profile[k];
    // আগে শুধু ডিভাইসে থাকা তথ্য একবার অনলাইনে তুলে দেয়
    const onlyHere = Object.keys(data.profile).some(k => k !== "phone" && !data.profile[k] && local[k]);
    store("profile:" + who.user, merged);
    if (onlyHere && !unsent && !(await send()).profile) return false;
    store(key, false);
    drawProfile(); update();
    return true;
  } catch { return false; }
}

// নতুন ছবি থাকলে Drive-এ পাঠায়, না হলে Drive থেকে আনে
async function syncPhoto() {
  const who = session;
  if (!who) return false;
  const key = "newphoto:" + who.user;
  const send = () => api({ action: "photo", token: who.token, photo: profile().photo });
  try {
    if (load(key, false)) {
      const sent = profile().photo;
      if (!(await send()).ok || session !== who) return false;
      if (profile().photo === sent) store(key, false);
      return true;
    }
    const data = await api({ action: "photo", token: who.token });
    if (session !== who || load(key, false) || data.error) return false;
    if (data.photo) {
      store("profile:" + who.user, { ...profile(), photo: data.photo });
      drawProfile();
    } else if (profile().photo) return !!(await send()).ok;
    return true;
  } catch { return false; }
}

function drawMonth(anim) {
  const grid = $("grid");
  grid.innerHTML = "রবি সোম মঙ্গল বুধ বৃহ শুক্র শনি".split(" ").map(w => `<span class="muted">${w}</span>`).join("")
    + "<span></span>".repeat(new Date(2027, month, 1).getDay());
  for (let d = 1; d <= length(month); d++) {
    const n = dayNo(month, d), b = document.createElement("button");
    b.dataset.day = n;
    b.innerHTML = `<b>${bn(d)}</b><small>৳${bn(n)}</small>`;
    b.onclick = () => toggle(n);
    grid.append(b);
  }
  $("title").textContent = MONTHS[month] + " ২০২৭";
  $("prev").disabled = month === 0;
  $("next").disabled = month === 11;
  if (anim) { grid.className = "grid"; void grid.offsetWidth; grid.classList.add(anim); }
  update();
}

function countUp(to) {
  const from = shown, start = performance.now();
  shown = to;
  const step = t => {
    if (shown !== to) return;
    const p = Math.min(1, Math.max(0, (t - start) / 900));
    const smooth = 1 - Math.pow(1 - p, 3);
    $("total").textContent = "৳" + bn(Math.round(from + (to - from) * smooth));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function update() {
  const total = [...saved].reduce((a, b) => a + b, 0);
  let run = 0, best = 0;
  for (let n = 1; n <= 365; n++) { run = saved.has(n) ? run + 1 : 0; best = Math.max(best, run); }
  countUp(total);
  $("stats").textContent = `বাকি ৳${bn(ALL - total)}। ${bn(saved.size)}/৩৬৫ দিন জমা। সবচেয়ে লম্বা টানা ${bn(best)} দিন।`;

  document.querySelectorAll("[data-day]").forEach(b => {
    const n = +b.dataset.day;
    b.classList.toggle("saved", saved.has(n));
    b.classList.toggle("today", n === today);
    b.setAttribute("aria-pressed", saved.has(n));
  });

  let monthTotal = 0;
  $("months").innerHTML = "";
  MONTHS.forEach((name, m) => {
    let count = 0;
    for (let d = 1; d <= length(m); d++) {
      const n = dayNo(m, d);
      if (saved.has(n)) { count++; if (m === month) monthTotal += n; }
    }
    const b = document.createElement("button");
    b.innerHTML = `<i style="height:${count / length(m) * 60}px"></i>${bn(m + 1)}`;
    b.setAttribute("aria-label", `${name}: ${bn(count)} দিন জমা`);
    b.onclick = () => { month = m; tab("calp"); drawMonth("next"); $("cal").scrollIntoView({ behavior: "smooth" }); };
    $("months").append(b);
  });
  $("monthSum").textContent = `${MONTHS[month]} মাসে জমা ৳${bn(monthTotal)}`;

  $("monthName").textContent = MONTHS[month] + " মাসে";
  const target = [7, 30, 100, 182, 365].find(function (days) {
    return days > saved.size;
  });
  $("nextGoal").textContent = target
    ? `পরের মাইলফলক ${bn(target)} দিন, আর ${bn(target - saved.size)} দিন বাকি`
    : "পুরো বছর সম্পূর্ণ!";
  const goal = +profile().goal || 0;
  num($("sMonth"), monthTotal, "৳");
  $("sGoal").textContent = goal ? `৳${bn(goal)} (${bn(Math.min(100, Math.round(total / goal * 100)))}%)` : "ঠিক করা হয়নি";

  const days = Math.ceil((new Date(2027, 0, 1) - new Date()) / 864e5);
  $("todayBtn").disabled = !today || saved.has(today);
  $("todayBtn").innerHTML = today ? (saved.has(today) ? 'আজকের জমা হয়েছে <i class="fa-solid fa-check" aria-hidden="true"></i>' : `আজ ৳${bn(today)} জমা দিন`)
    : days > 0 ? `${bn(days)} দিন পরে শুরু` : "২০২৭ শেষ";
  $("todayHome").disabled = $("todayBtn").disabled;
  $("todayHome").innerHTML = $("todayBtn").innerHTML;
  $("lucky").disabled = saved.size === 365;
}

function toast(text, canUndo) {
  $("msg").textContent = text;
  $("undo").hidden = !canUndo;
  $("toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("show"), 4000);
}

function confetti() {
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.cssText = `left:${Math.random() * 100}vw;background:${["#e0a526","#2f6b4f","#e4572e","#4a90d9"][i % 4]};animation-delay:${Math.random() * .5}s`;
    document.body.append(c);
    setTimeout(() => c.remove(), 2700);
  }
}

// বড় দিন আগে: ৩৬৫ থেকে নিচের দিকে খালি দিন বেছে নেয়
function pick(amount) {
  const days = [];
  for (let n = 365; n >= 1 && amount > 0; n--)
    if (!saved.has(n) && n <= amount) { days.push(n); amount -= n; }
  return days;
}

function preview() {
  const text = $("amount").value.replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/[,৳\s]/g, "");
  const amount = /^\d+$/.test(text) ? +text : 0;
  plan = amount ? pick(Math.min(amount, ALL)) : [];
  const sum = plan.reduce((a, b) => a + b, 0);
  $("addBtn").disabled = !plan.length || notStarted();
  $("preview").textContent = !$("amount").value ? ""
    : !amount ? "শুধু পূর্ণ সংখ্যা লিখুন।"
    : !plan.length ? "এই অঙ্কে মেলে এমন কোনো খালি দিন নেই।"
    : `৳${bn(sum)} জমা হবে, ${bn(plan.length)}টি দিন: ${plan.slice(0, 12).map(bn).join(", ")}${plan.length > 12 ? "…" : ""} নম্বর।`
      + (sum < amount ? ` বাকি ৳${bn(amount - sum)} কোনো দিনে মিলছে না।` : "");
}

const notStarted = () => new Date() < new Date(2027, 0, 1);
function apply(days, on) {
  if (on && notStarted()) return toast("১ জানুয়ারি থেকে জমা শুরু হবে", false);
  const before = saved.size;
  for (const n of days) { on ? saved.add(n) : saved.delete(n); pending[n] = on; }
  last = { days, on };
  keep();
  update();
  for (const n of days) document.querySelector(`[data-day="${n}"]`)?.classList.add("pop");
  navigator.vibrate?.(20);
  const sum = days.reduce((a, b) => a + b, 0);
  const goal = on && [7, 30, 100, 182, 365].some(g => before < g && saved.size >= g);
  if (goal) confetti();
  toast(`৳${bn(sum)} ${on ? "জমা" : "বাতিল"} হলো`, true);
  if (goal) $("msg").insertAdjacentHTML("beforeend", ' <i class="fa-solid fa-trophy"></i>');
  preview();
  sync();
}

// কোন দিনের জন্য প্রশ্ন করা হচ্ছে, সেটা এখানে থাকে
let askDay = 0;
let askSave = true;

// দিনে চাপ দিলে সাথে সাথে জমা না করে আগে জিজ্ঞেস করে
function toggle(n) {
  askDay = n;
  askSave = !saved.has(n);

  if (askSave) {
    $("askTitle").textContent = "জমা করবেন?";
    $("askText").textContent = `দিন ${bn(n)}: ৳${bn(n)} জমা হবে।`;
    $("askYes").textContent = "হ্যাঁ, জমা করুন";
  } else {
    $("askTitle").textContent = "জমা বাতিল করবেন?";
    $("askText").textContent = `দিন ${bn(n)}: ৳${bn(n)} হিসাব থেকে বাদ যাবে।`;
    $("askYes").textContent = "হ্যাঁ, বাতিল করুন";
  }

  $("ask").showModal();
}

// "হ্যাঁ" চাপলে আসল কাজটা হবে
function confirmToggle() {
  $("ask").close();
  const box = document.querySelector(`[data-day="${askDay}"]`);
  if (box) {
    box.classList.remove("pop");
    void box.offsetWidth; // অ্যানিমেশন আবার চালানোর জন্য
  }
  apply([askDay], askSave);
}

function keep() {
  store("days:" + session.user, [...saved]);
  store("pending:" + session.user, pending);
}

async function sync() {
  if (!session || busy) return;
  busy = true;
  $("sync").textContent = "সেভ হচ্ছে…";
  const who = session, changes = { ...pending };
  let label = 'সেভ আছে <i class="fa-solid fa-cloud" aria-hidden="true"></i>', again = false;
  try {
    const data = await api({ action: "sync", token: who.token, changes });
    if (session !== who) again = true;
    else if (data.error === "auth") signOut(true);
    else if (!Array.isArray(data.days)) throw new Error();
    else {
      for (const k in changes) if (pending[k] === changes[k]) delete pending[k];
      saved = new Set(data.days);
      for (const k in pending) pending[k] ? saved.add(+k) : saved.delete(+k);
      keep();
      update();
      preview();
      again = Object.keys(pending).length > 0;
    }
  } catch { label = "সেভ হয়নি, আবার চেষ্টা করুন"; }
  busy = false;
  $("sync").innerHTML = label;
  if (again) sync();
}

function start() {
  if (!session) return location.replace("login.html");
  document.querySelector("main").hidden = false;
  saved = new Set(load("days:" + session.user, []));
  pending = load("pending:" + session.user, {});
  preview();
  tab(location.hash === "#profile" ? "prof" : "home");
  drawProfile();
  drawMonth();
  sync();
  syncProfile();
  syncPhoto();
}

function signOut(expired) {
  session = null;
  store("session", null);
  location.href = "login.html" + (expired ? "#again" : "");
}

function go(step) {
  const m = month + step;
  if (m < 0 || m > 11) return;
  month = m;
  drawMonth(step > 0 ? "next" : "prev");
}

$("askYes").onclick = confirmToggle;
$("askNo").onclick = function () {
  $("ask").close();
};

// মেনুর "প্রোফাইল" বা "ড্যাশবোর্ড" চাপলে সেই ট্যাব খুলবে
$("links").addEventListener("click", function (event) {
  const address = event.target.getAttribute("href");
  if (address === "dashboard.html#profile") {
    tab("prof");
  }
  if (address === "dashboard.html#home") {
    tab("home");
  }
});

$("prev").onclick = () => go(-1);
$("next").onclick = () => go(1);
let x, y;
$("grid").ontouchstart = e => { x = e.touches[0].clientX; y = e.touches[0].clientY; };
$("grid").ontouchend = e => {
  const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
};
$("todayBtn").onclick = () => { month = now.getMonth(); drawMonth(); toggle(today); };
$("todayHome").onclick = $("todayBtn").onclick;
$("lucky").onclick = () => {
  const left = [...Array(365)].map((_, i) => i + 1).filter(n => !saved.has(n));
  const n = left[Math.floor(Math.random() * left.length)];
  month = new Date(2027, 0, n).getMonth();
  drawMonth("next"); toggle(n);
};
$("undo").onclick = () => apply(last.days, !last.on);
$("sync").onclick = () => sync();
$("amount").oninput = preview;
$("add").onsubmit = e => {
  e.preventDefault();
  if (!plan.length) return;
  const days = plan;
  $("amount").value = "";
  apply(days, true);
};
document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => tab(b.dataset.tab));
$("pform").onsubmit = e => { e.preventDefault(); saveProfile(Object.fromEntries(new FormData(e.target))); };
$("photo").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const img = await createImageBitmap(file), side = Math.min(img.width, img.height), c = document.createElement("canvas");
    c.width = c.height = 240;
    c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 240, 240);
    saveProfile({ photo: c.toDataURL("image/jpeg", .85) });
  } catch { toast("এই ছবিটি খোলা যাচ্ছে না", false); }
  e.target.value = "";
};
addEventListener("online", () => { sync(); syncProfile(); syncPhoto(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  now = new Date();
  today = now.getFullYear() === 2027 ? dayNo(now.getMonth(), now.getDate()) : 0;
  if (session) { update(); preview(); sync(); }
});
start();
