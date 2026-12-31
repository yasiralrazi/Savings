// ---------- ট্যাবের জায়গা ঠিক করা ----------
// ফোনে ট্যাব থাকবে নিচে আটকানো, ডেস্কটপে উপরের মেনুতে
const tabs = document.querySelector(".tabs");
const phoneScreen = window.matchMedia("(max-width: 800px)");

function placeTabs() {
  if (phoneScreen.matches) {
    document.body.append(tabs);
    tabs.classList.add("bottom");
    tabs.classList.remove("in-nav");
  } else {
    $("links").prepend(tabs);
    tabs.classList.add("in-nav");
    tabs.classList.remove("bottom");
  }
}

phoneScreen.addEventListener("change", placeTabs);
placeTabs();

// ---------- প্রোফাইল: এডিট বাটন চাপলে তবেই ফর্ম আসবে ----------
const editForm = $("pform");
const editButton = document.createElement("button");
editButton.type = "button";
editButton.className = "primary";
$("info").parentElement.append(editButton);

function showForm(show) {
  editForm.hidden = !show;
  editButton.textContent = show ? "বন্ধ করুন" : "তথ্য এডিট করুন";
}

editButton.addEventListener("click", function () {
  showForm(editForm.hidden);
  if (!editForm.hidden) {
    editForm.scrollIntoView({ behavior: "smooth" });
  }
});

// সেভ করার পর ফর্ম আবার লুকিয়ে যাবে
editForm.addEventListener("submit", function () {
  showForm(false);
});

showForm(false);
