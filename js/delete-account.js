/* Account deletion from the website: sign in with the account's phone and
   password, then confirm. The password is sent once, over HTTPS, to the
   MazadPay server and kept nowhere: not stored, not logged, not in the URL.
   Only mazadpay.com talks to the production server; every other host
   (previews, local copies) talks to the test server. The CSP in _headers
   enforces the same split. */
(function () {
  "use strict";
  var host = location.hostname;
  var API = (host === "mazadpay.com" || host === "www.mazadpay.com")
    ? "https://mazadpay-re73.onrender.com"
    : "https://mazadpay-validation-backend.onrender.com";
  var BASE = API + "/v2/api/account-deletion/web/";

  var form, confirmBox, doneBox, msg, ack, delBtn, token = null, timer = null;

  function t(key) {
    var d = window.I18N && window.I18N[window.__lang || "ar"];
    return (d && d[key]) || key;
  }
  function say(key, kind) {
    msg.setAttribute("data-i18n", key);
    msg.innerHTML = t(key);
    msg.className = "da-msg" + (kind ? " da-msg--" + kind : "");
  }
  function quiet() { msg.removeAttribute("data-i18n"); msg.textContent = ""; msg.className = "da-msg"; }

  var CODE_KEYS = {
    invalid_credentials: "dw_e_invalid",
    account_deletion_too_many_attempts: "dw_e_locked",
    account_deletion_session_expired: "dw_e_session",
    account_deletion_staff_account: "dw_e_staff",
    account_deletion_recent_account_change: "dw_e_recent",
    account_deletion_unavailable: "dw_e_unavail",
    rate_limited: "dw_e_locked",
    maintenance: "dw_e_unavail"
  };
  function keyFor(status, code) {
    if (code && code.indexOf("account_deletion_blocked_") === 0) return "dw_b_" + code.slice(25);
    if (CODE_KEYS[code]) return CODE_KEYS[code];
    if (status === 429) return "dw_e_locked";
    if (status === 401) return "dw_e_invalid";
    return "dw_e_unavail";
  }

  function post(path, body) {
    return fetch(BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }

  function reset() {
    token = null;
    if (timer) { clearTimeout(timer); timer = null; }
    confirmBox.hidden = true;
    form.hidden = false;
    ack.checked = false;
    delBtn.disabled = true;
  }

  function busy(btn, on) { btn.disabled = on; btn.setAttribute("aria-busy", on ? "true" : "false"); }

  document.addEventListener("DOMContentLoaded", function () {
    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
    document.querySelectorAll("form.header__search").forEach(function (f) {
      f.addEventListener("submit", function (e) { e.preventDefault(); });
    });
    form = document.getElementById("dw-form");
    if (!form) return;
    confirmBox = document.getElementById("dw-confirm");
    doneBox = document.getElementById("dw-done");
    msg = document.getElementById("dw-msg");
    ack = document.getElementById("dw-ack");
    delBtn = document.getElementById("dw-delete");
    var pass = document.getElementById("dw-pass");
    var phone = document.getElementById("dw-phone");
    var country = document.getElementById("dw-country");
    var signBtn = document.getElementById("dw-signin");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      quiet();
      var p = phone.value.trim(), w = pass.value;
      pass.value = "";
      if (p.length < 6 || !w) { say("dw_e_fill", "err"); return; }
      busy(signBtn, true);
      say("dw_wait");
      post("sign-in", { phone: p, country_iso: country.value, password: w }).then(function (r) {
        w = null;
        busy(signBtn, false);
        if (r.status === 200 && r.body.data && r.body.data.deletion_token) {
          quiet();
          token = r.body.data.deletion_token;
          document.getElementById("dw-masked").textContent = r.body.data.phone || "";
          form.hidden = true;
          confirmBox.hidden = false;
          timer = setTimeout(function () { reset(); say("dw_e_session", "err"); }, (r.body.data.expires_in_seconds || 600) * 1000 - 5000);
          return;
        }
        var code = r.body.error && r.body.error.code;
        say(keyFor(r.status, code), "err");
      }).catch(function () { w = null; busy(signBtn, false); say("dw_e_network", "err"); });
    });

    ack.addEventListener("change", function () { delBtn.disabled = !ack.checked || !token; });
    document.getElementById("dw-cancel").addEventListener("click", function () { reset(); quiet(); });

    delBtn.addEventListener("click", function () {
      if (!token || !ack.checked) return;
      var tk = token;
      token = null;
      busy(delBtn, true);
      say("dw_wait");
      post("confirm", { deletion_token: tk, confirm: true }).then(function (r) {
        busy(delBtn, false);
        if (r.status === 200) {
          if (timer) clearTimeout(timer);
          confirmBox.hidden = true;
          doneBox.hidden = false;
          quiet();
          return;
        }
        reset();
        say(keyFor(r.status, r.body.error && r.body.error.code), "err");
      }).catch(function () { busy(delBtn, false); reset(); say("dw_e_network", "err"); });
    });
  });
})();
