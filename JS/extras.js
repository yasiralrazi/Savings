// নতুন ফিচার: রিং, খালি অবস্থা, লক্ষ্য, ব্যাজ, একসাথে জমা, নির্দেশিকা
const MILESTONES = [7, 30, 100, 182, 365];
let bulkMode = false;
let chosen = new Set();

function totalOf(days) {
  return [...days].reduce(function (sum, n) { return sum + n; }, 0);
}

// HTML লেখা থেকে একটা অংশ বানিয়ে নির্দিষ্ট জায়গায় বসায়
function place(target, position, html) {
  target.insertAdjacentHTML(position, html);
}

const totalCard = document.querySelector(".total-card");
place(totalCard, "afterbegin", '<div id="ring"><b id="ringText"></b></div>');
place($("add").parentElement, "afterend",
  '<section class="box empty-state" id="emptyState"><h2>যাত্রা শুরু করুন</h2><p>প্রথম দিনের জমা মাত্র ৳১।</p><button class="primary" id="firstDay">প্রথম ৳১ জমান</button></section>');
place(document.querySelector(".stats"), "afterend",
  '<section class="box"><h2>লক্ষ্যের অগ্রগতি</h2><div class="goal-bar"><i id="goalFill"></i></div><p class="muted" id="goalText"></p></section>' +
  '<section class="box"><h2>আমার ব্যাজ</h2><div id="badges"></div></section>');
place($("cal"), "beforeend",
  '<button id="bulkBtn">একসাথে কয়েক দিন বাছুন</button><div id="bulkBar" class="row" hidden><span id="bulkText"></span><button id="bulkSave" class="primary">জমা করুন</button></div>');

// ---------- স্ক্রিন আপডেট ----------
function drawExtras() {
  const total = totalOf(saved);
  const percent = total / ALL * 100;
  $("ring").style.setProperty("--p", percent);
  $("ringText").textContent = bn(Math.round(percent)) + "%";
  $("emptyState").hidden = saved.size > 0;

  const goal = +profile().goal || 0;
  $("goalFill").style.width = goal ? Math.min(100, total / goal * 100) + "%" : "0%";
  if (!goal) {
    $("goalText").textContent = "প্রোফাইলে গিয়ে সঞ্চয়ের লক্ষ্য লিখুন।";
  } else if (total >= goal) {
    $("goalText").textContent = "অভিনন্দন! লক্ষ্য পূরণ হয়েছে।";
  } else {
    $("goalText").textContent = `৳${bn(goal)} পর্যন্ত আর ৳${bn(goal - total)} বাকি।`;
  }

  $("badges").innerHTML = MILESTONES.map(function (days) {
    const done = saved.size >= days;
    return `<span class="badge ${done ? "done" : ""}">${done ? "★" : "☆"} ${bn(days)} দিন</span>`;
  }).join("");

  document.querySelectorAll("[data-day]").forEach(function (box) {
    box.classList.toggle("chosen", chosen.has(+box.dataset.day));
  });
  $("bulkText").textContent = `${bn(chosen.size)} দিন, মোট ৳${bn(totalOf(chosen))}`;
  $("bulkSave").disabled = chosen.size === 0;
}

// আগের update() এর সাথে নতুন কাজ জুড়ে দেওয়া
const oldUpdate = update;
update = function () {
  oldUpdate();
  drawExtras();
};

// ---------- একসাথে কয়েক দিন জমা ----------
const oldToggle = toggle;
toggle = function (n) {
  if (!bulkMode) {
    oldToggle(n);
    return;
  }
  if (saved.has(n)) {
    toast("এই দিন আগেই জমা হয়েছে", false);
    return;
  }
  if (chosen.has(n)) {
    chosen.delete(n);
  } else {
    chosen.add(n);
  }
  drawExtras();
};

function setBulk(on) {
  bulkMode = on;
  chosen = new Set();
  $("bulkBar").hidden = !on;
  $("bulkBtn").textContent = on ? "বাছাই বন্ধ করুন" : "একসাথে কয়েক দিন বাছুন";
  drawExtras();
}

$("bulkBtn").onclick = function () { setBulk(!bulkMode); };
$("bulkSave").onclick = function () {
  const days = [...chosen].filter(function (n) { return !saved.has(n); });
  setBulk(false);
  apply(days, true);
};
$("firstDay").onclick = function () { toggle(1); };

// ---------- প্রথমবারের নির্দেশিকা ----------
const STEPS = [
  ["নিয়ম", "যত নম্বর দিন, তত টাকা। হাতের টাকা অনুযায়ী দিন বাছুন।"],
  ["জমা", "ক্যালেন্ডারে দিনে চাপ দিয়ে ‘হ্যাঁ’ বলুন।"],
  ["লক্ষ্য", "প্রোফাইলে নাম আর সঞ্চয়ের লক্ষ্য যোগ করুন।"]
];
let step = 0;

place(document.body, "beforeend",
  '<dialog id="guide"><h2 id="guideTitle"></h2><p id="guideText"></p><div class="row"><button id="guideSkip">বাদ দিন</button><button id="guideNext" class="primary">পরের</button></div></dialog>');

function showStep() {
  $("guideTitle").textContent = `${bn(step + 1)}/৩ · ${STEPS[step][0]}`;
  $("guideText").textContent = STEPS[step][1];
  $("guideNext").textContent = step === 2 ? "শুরু করি" : "পরের";
}

$("guideNext").onclick = function () {
  if (step === 2) {
    $("guide").close();
    return;
  }
  step = step + 1;
  showStep();
};
$("guideSkip").onclick = function () { $("guide").close(); };
$("guide").onclose = function () { store("onboarded", true); };

if (session) {
  update();
  if (!load("onboarded", false)) {
    showStep();
    $("guide").showModal();
  }
}
