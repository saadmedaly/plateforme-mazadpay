/* MazadPay — behaviour shared by every page: header, mobile menu, languages, year. */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());

    var nav = document.querySelector(".nav");
    if (nav) {
      var solid = function () { nav.classList.toggle("is-solid", window.scrollY > 24); };
      solid();
      window.addEventListener("scroll", solid, { passive: true });
    }

    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.addEventListener("click", function () { window.setLang(b.getAttribute("data-set-lang")); });
    });

    var burger = document.querySelector(".burger"), sheet = document.querySelector(".sheet");
    if (!burger || !sheet) return;
    var main = document.querySelector("main");
    var set = function (open) {
      sheet.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
      if (main) main.inert = open;
    };
    burger.addEventListener("click", function () { set(!sheet.classList.contains("is-open")); });
    sheet.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { set(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheet.classList.contains("is-open")) { set(false); burger.focus(); }
    });
    window.matchMedia("(min-width:1001px)").addEventListener("change", function (e) { if (e.matches) set(false); });
  });
})();
