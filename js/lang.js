/* The pages are written in Arabic. For another chosen language, keep the first paint
   until i18n.js has put the text in place, so nothing jumps. Never longer than 1.5 s. */
(function () {
  var l = "ar", c = document.documentElement.classList;
  try { l = localStorage.getItem("mazadpay_lang") || l; } catch (e) {}
  var q = /[?&]lang=(ar|fr|en)\b/.exec(location.search);
  if ((q ? q[1] : l) === "ar") return;
  c.add("wait-lang");
  setTimeout(function () { c.remove("wait-lang"); }, 1500);
})();
