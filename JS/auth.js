const digits = v => v.replace(/[০-৯]/g, c => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/[\s-]/g, "");
const ERRORS = { taken: "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে।", wrong: "ইমেইল বা পাসওয়ার্ড ভুল।", input: "দেওয়া তথ্য ঠিক নেই।", wait: "অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।" };
const say = (t, ok) => { $("authMsg").textContent = t; $("authMsg").classList.toggle("ok", !!ok); };
if (location.hash === "#again") say("আবার লগইন করুন।");
document.querySelectorAll("[data-eye]").forEach(b => b.onclick = () => {
  const i = $(b.dataset.eye);
  const show = i.type === "password";
  i.type = show ? "text" : "password";
  b.innerHTML = `<i class="fa-solid fa-eye${show ? "-slash" : ""}" aria-hidden="true"></i>`;
  b.setAttribute("aria-label", show ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন");
});
$("auth").onsubmit = async e => {
  e.preventDefault();
  const form = e.target, action = form.dataset.action, signup = action === "signup";
  const phone = signup ? digits($("phone").value) : "";
  if (signup && !/^(\+?88)?01[3-9]\d{8}$/.test(phone)) return say("সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)।");
  if (signup && $("pass").value !== $("pass2").value) return say("দুটি পাসওয়ার্ড মিলছে না।");
  if (!SCRIPT_URL.startsWith("https://")) return say("সাইটটি এখনও চালু হয়নি। পরে চেষ্টা করুন।");
  const button = form.querySelector(".btn");
  button.disabled = true;
  say("অপেক্ষা করুন…");
  try {
    const data = await api({ action, email: $("email").value.trim().toLowerCase(), phone, name: signup ? $("name").value.trim() : "", pass: $("pass").value });
    if (data.token) {
      store("session", { user: data.user, token: data.token });
      if (signup) store("profile:" + data.user, { name: $("name").value.trim(), phone });
      location.href = "dashboard.html";
      return;
    }
    say(ERRORS[data.error] || "কাজ হয়নি। আবার চেষ্টা করুন।");
  } catch { say("সার্ভারে যাওয়া যাচ্ছে না। ইন্টারনেট দেখুন।"); }
  button.disabled = false;
};

// পাসওয়ার্ড লেখার সময়ই জানিয়ে দেয় দুটো মিলছে কিনা
if ($("pass2")) {
  const checkMatch = function () {
    if ($("pass2").value === "") {
      say("");
    } else if ($("pass").value === $("pass2").value) {
      say("✓ পাসওয়ার্ড মিলেছে", true);
    } else {
      say("পাসওয়ার্ড এখনও মেলেনি");
    }
  };
  $("pass").addEventListener("input", checkMatch);
  $("pass2").addEventListener("input", checkMatch);
}
