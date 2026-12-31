const $ = id => document.getElementById(id);
const load = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
async function api(body) {
  // Content-Type হেডার দেওয়া যাবে না, দিলে Apps Script CORS error দেয়
  const res = await fetch(SCRIPT_URL, { method: "POST", body: JSON.stringify(body) });
  if (!res.ok) throw new Error();
  return res.json();
}
const theme = t => {
  document.documentElement.dataset.theme = t;
  store("theme3", t);
  document.querySelectorAll("[data-t]").forEach(b => b.setAttribute("aria-pressed", b.dataset.t === t));
};
theme(load("theme3", "blue"));
document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => theme(b.dataset.t));
const menu = open => { $("links").classList.toggle("open", open); $("menu").setAttribute("aria-expanded", open); };
$("menu").onclick = () => menu(!$("links").classList.contains("open"));
$("links").onclick = () => menu(false);

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const bnum = n => Number(n).toLocaleString("bn-BD");
// সংখ্যা আগের মান থেকে নতুন মানে গুনে যায় (বাড়ে বা কমে)
function num(el, to, before = "", after = "") {
  const from = el.value_ ?? 0, t0 = performance.now();
  el.value_ = to;
  const step = t => {
    if (el.value_ !== to) return;
    const p = still ? 1 : Math.min(1, Math.max(0, (t - t0) / 900));
    el.textContent = before + bnum(Math.round(from + (to - from) * p)) + after;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
document.addEventListener("pointerdown", e => {
  const b = e.target.closest(".btn, .primary");
  if (!b || b.disabled) return;
  const box = b.getBoundingClientRect(), r = document.createElement("span");
  r.className = "ripple";
  r.style.left = e.clientX - box.left + "px";
  r.style.top = e.clientY - box.top + "px";
  b.append(r);
  setTimeout(() => r.remove(), 600);
});
if ("IntersectionObserver" in window) {
  const seen = new IntersectionObserver(list => list.forEach(x => {
    if (!x.isIntersecting) return;
    x.target.classList.add("seen");
    x.target.querySelectorAll("strong").forEach(s => num(s, +s.textContent.replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, ""), "৳"));
    seen.unobserve(x.target);
  }), { threshold: .15 });
  document.querySelectorAll(".land > section, .story, .tips").forEach(el => { el.classList.add("reveal"); seen.observe(el); });
}
const hero = document.querySelector(".hero");
if (hero) {
  for (let i = 0; i < 10; i++) {
    const c = document.createElement("i");
    c.className = "sky";
    c.textContent = "৳";
    c.style.cssText = `left:${i * 10 + 3}%;animation-delay:-${(i * 2.7 % 7).toFixed(1)}s`;
    hero.prepend(c);
  }
  const box = $("count"), names = ["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"];
  box.innerHTML = names.map(n => `<span><b></b>${n}</span>`).join("");
  const tick = () => {
    const left = Math.floor((new Date(2027, 0, 1) - new Date()) / 1000);
    if (left <= 0) { box.textContent = "চ্যালেঞ্জ শুরু হয়ে গেছে!"; return; }
    const v = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
    box.querySelectorAll("b").forEach((b, i) => {
      const t = bnum(v[i]);
      if (b.textContent === t) return;
      b.textContent = t;
      b.classList.remove("tick"); void b.offsetWidth; b.classList.add("tick");
    });
    setTimeout(tick, 1000);
  };
  tick();
}

// ---------- লগইন করা থাকলে মেনু বদলানো ----------
const savedSession = load("session", null);

// একটা নতুন লিংক বানিয়ে নির্দিষ্ট জায়গায় যোগ করে
function addLink(parent, address, text, className) {
  const link = document.createElement("a");
  link.href = address;
  link.textContent = text;
  link.className = className;
  parent.append(link);
  return link;
}

if (savedSession) {
  // "লগইন" আর "সাইন আপ" লিংক সরিয়ে দেওয়া
  const oldLinks = document.querySelectorAll(
    '#links a[href="login.html"], #links a[href="signup.html"], .btns a[href="login.html"], .btns a[href="signup.html"]'
  );
  oldLinks.forEach(function (link) {
    link.remove();
  });

  addLink($("links"), "dashboard.html#home", "ড্যাশবোর্ড", "");
  addLink($("links"), "dashboard.html#profile", "প্রোফাইল", "");

  const signOutLink = addLink($("links"), "login.html", "সাইন আউট", "btn");
  signOutLink.onclick = function () {
    clearLocalData(savedSession.user);
    store("session", null);
  };

  // হোম পেজের বড় বাটনগুলোর জায়গা
  const heroButtons = document.querySelector(".btns");
  if (heroButtons) {
    addLink(heroButtons, "dashboard.html", "ড্যাশবোর্ডে যান", "btn");
  }
}

// সাইন আউটের সময় ডিভাইসে থাকা হিসাব মুছে দেয়।
// অনলাইনে এখনও পাঠানো হয়নি এমন কিছু থাকলে সেটা মোছা হবে না।
function clearLocalData(user) {
  const waiting = load("pending:" + user, {});
  if (Object.keys(waiting).length === 0) {
    localStorage.removeItem("days:" + user);
    localStorage.removeItem("pending:" + user);
  }
  if (!load("unsent:" + user, false)) {
    const photo = load("profile:" + user, {}).photo;
    store("profile:" + user, { photo: photo });
  }
}
