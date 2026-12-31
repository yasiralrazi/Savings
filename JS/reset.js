const say = (t, ok) => { $("authMsg").textContent = t; $("authMsg").classList.toggle("ok", !!ok); };
const MSG = { code: "কোড ভুল বা মেয়াদ শেষ।", wait: "অনেকবার চেষ্টা হয়েছে। ১ ঘণ্টা পরে আবার করুন।", input: "তথ্য ঠিক নেই।" };
async function call(button, body, done) {
  if (!SCRIPT_URL.startsWith("https://")) return say("সাইটটি এখনও চালু হয়নি।");
  button.disabled = true;
  say("অপেক্ষা করুন…", true);
  try {
    const data = await api(body);
    if (data.error) say(MSG[data.error] || "কাজ হয়নি।");
    else done(data);
  } catch { say("সার্ভারে যাওয়া যাচ্ছে না।"); }
  button.disabled = false;
}
const email = () => $("email").value.trim().toLowerCase();
$("send").onclick = () => {
  if (!$("email").reportValidity()) return;
  call($("send"), { action: "forgot", email: email() }, () => say("অ্যাকাউন্ট থাকলে কোড পাঠানো হয়েছে। স্প্যাম ফোল্ডারও দেখুন।", true));
};
$("reset").onsubmit = e => {
  e.preventDefault();
  call(e.submitter, { action: "reset", email: email(), code: $("code").value.trim(), pass: $("pass").value }, data => {
    store("session", { user: data.user, token: data.token });
    location.href = "dashboard.html";
  });
};
document.querySelectorAll("[data-eye]").forEach(b => b.onclick = () => {
  const i = $(b.dataset.eye);
  const show = i.type === "password";
  i.type = show ? "text" : "password";
  b.innerHTML = `<i class="fa-solid fa-eye${show ? "-slash" : ""}" aria-hidden="true"></i>`;
  b.setAttribute("aria-label", show ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন");
});
