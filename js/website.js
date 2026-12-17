// Published overrides are plain text, never HTML or executable translations.
export function applyWebsite(data, store, screens) {
  const links = { wa: 'https://wa.me/', tel: 'tel:', email: 'mailto:' };
  for (const [key, prefix] of Object.entries(links)) {
    const field = data[key];
    if (!field) continue;
    let value = field.value || "";
    if (key !== "email") {
      value = value.replace(/\D/g, "").replace(/^00/, "");
      if (value.length === 8) value = "222" + value;
    }
    for (const a of document.querySelectorAll('a[href^="' + prefix + '"]')) {
      if (field.enabled === false) { (a.closest("li") || a).hidden = true; continue; }
      if (key === "email" ? !/^[^\s?#@]+@[^\s?#@]+$/.test(value) : !/^\d{8,15}$/.test(value)) continue;
      a.href = prefix + (key === "tel" ? "+" : "") + value;
      const label = a.querySelector("bdi");
      if (label) label.textContent = key === "email" ? value : "+" + value;
    }
  }
  const pkg = data.play?.value?.match(/^https:\/\/play\.google\.com\/store\/apps\/details\?id=([\w.]+)$/);
  if (pkg) store.googlePlayPackage = pkg[1];
  for (const key of Object.keys(screens)) {
    if (data["screen." + key] === true) screens[key] = "/api/website?screen=" + key;
  }
  const rows = [...document.querySelectorAll(".cats__row")];
  const order = data.categories?.items;
  if (Array.isArray(order) && order.length === rows.length && order.every(x => x && typeof x.enabled === "boolean")
      && rows.every(r => order.some(x => x.id === r.dataset.cat)) && order.some(x => x.enabled)) {
    const visible = order.filter(x => x.enabled).map(x => rows.find(r => r.dataset.cat === x.id));
    visible.forEach((r, i) => {
      r.classList.toggle("is-on", i === 0);
      r.setAttribute("aria-pressed", String(i === 0));
    });
    document.querySelector(".cats__list").replaceChildren(...visible);
  }
  function render() {
    const lang = window.__lang || "ar";
    const text = k => Object.hasOwn(data, k) && typeof data[k]?.[lang] === "string" ? data[k][lang] : "";
    for (const el of document.querySelectorAll("[data-i18n]")) {
      const value = text(el.dataset.i18n);
      if (value && !el.children.length) el.textContent = value;
    }
    if (text("doc_title")) document.title = text("doc_title");
    if (text("doc_desc")) document.querySelector('meta[name="description"]').content = text("doc_desc");
    if (text("d_say")) window.I18N[lang].d_say = text("d_say");
    const lead = document.querySelector("#home .lead");
    if (lead && data.notice) {
      let notice = document.querySelector("#site-notice");
      if (!notice) {
        notice = document.createElement("p");
        notice.id = "site-notice";
        lead.after(notice);
      }
      notice.textContent = text("notice");
      notice.hidden = !notice.textContent;
    }
    const faq = document.querySelector("#faq > div");
    if (faq && Array.isArray(data.faq?.sections)) {
      const fixed = faq.querySelector('[data-i18n="q7"]')?.closest("details");
      const entries = data.faq.sections.filter(s => s.enabled && s.title?.ar && s.body?.ar).map(s => {
        const item = document.createElement("details");
        const question = document.createElement("summary");
        const answer = document.createElement("p");
        question.textContent = s.title[lang] || s.title.ar;
        answer.textContent = s.body[lang] || s.body.ar;
        item.append(question, answer);
        return item;
      });
      if (fixed && entries.length) faq.replaceChildren(...entries, fixed);
    }
    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema) schema.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [...document.querySelectorAll("#faq details")].map(item => ({
        "@type": "Question", name: item.querySelector("summary").textContent,
        acceptedAnswer: { "@type": "Answer", text: item.querySelector("p").textContent }
      }))
    });
  }
  document.addEventListener("mazadpay:lang", render);
  render();
}
