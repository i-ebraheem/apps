// apps.ebraheem.dev: language and theme toggles, WhatsApp links and the contact form.
// No data leaves the page except through the WhatsApp link the visitor opens themselves.

// ---- Settings: fill these in before publishing ----------------------------------
const SITE = {
  // WhatsApp number in international format, digits only (Egypt: 20 + number without the leading 0),
  // for example "201001234567". While empty, the WhatsApp buttons scroll to the contact section instead.
  whatsapp: "201095197459",
};
// -----------------------------------------------------------------------------------

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: ignore */ } },
};

// Language: ?lang=en|ar, then a saved manual choice, then the browser language.
function setLang(lang, remember = false) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "ar" ? "rtl" : "ltr";
  const t = document.querySelector("title");
  if (t && t.dataset[lang]) t.textContent = t.dataset[lang];
  document.querySelectorAll("[data-ph-ar]").forEach((el) => {
    el.placeholder = lang === "ar" ? el.dataset.phAr : el.dataset.phEn;
  });
  document.querySelectorAll("option[data-ar]").forEach((o) => { o.textContent = o.dataset[lang]; });
  if (remember) store.set("lang-choice", lang);
}
const urlLang = new URLSearchParams(location.search).get("lang");
const savedLang = store.get("lang-choice");
// Many buyers in Egypt use a browser set to English, so Arabic also wins when the visitor's
// time zone is in the Arab region. Everyone else gets their browser's choice of Arabic or English.
const browserLangs = (navigator.languages?.length ? navigator.languages : [navigator.language || "en"])
  .map((l) => String(l).toLowerCase());
let timeZone = "";
try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { /* old browser */ }
const arabTimeZones = /^(Africa\/(Cairo|Khartoum|Tripoli|Tunis|Algiers|Casablanca)|Asia\/(Riyadh|Dubai|Kuwait|Qatar|Bahrain|Muscat|Amman|Baghdad|Beirut|Damascus|Aden|Gaza|Hebron))$/;
const defaultLang = browserLangs[0].startsWith("ar") || arabTimeZones.test(timeZone)
  || (!browserLangs[0].startsWith("en") && browserLangs.some((l) => l.startsWith("ar")))
  ? "ar" : "en";
setLang(
  urlLang === "en" || urlLang === "ar"
    ? urlLang
    : savedLang === "en" || savedLang === "ar"
      ? savedLang
      : defaultLang,
);

document.querySelectorAll("[data-toggle-lang]").forEach((b) =>
  b.addEventListener("click", () => {
    setLang(document.documentElement.lang === "ar" ? "en" : "ar", true);
    refreshWaLinks();
  }),
);

// Theme: follows the system until the visitor picks one.
const savedTheme = store.get("theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
document.querySelectorAll("[data-toggle-theme]").forEach((b) =>
  b.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    store.set("theme", next);
  }),
);

// WhatsApp
// Lead source: every WhatsApp message ends with a short "Ref:" line, so each chat shows where the lead came from.
// It joins the page (<body data-page="kp">), the button (data-src="hero") and an optional ?src= in the URL
// (for example ?src=leaflet-alex on a printed QR code). The URL value is kept for the rest of the visit.
const urlSrc = (new URLSearchParams(location.search).get("src") || "").replace(/[^\w-]/g, "").slice(0, 32);
if (urlSrc) { try { sessionStorage.setItem("src", urlSrc); } catch { /* private mode: ignore */ } }
let visitSrc = urlSrc;
if (!visitSrc) { try { visitSrc = sessionStorage.getItem("src") || ""; } catch { visitSrc = ""; } }
function withRef(text, src) {
  const ref = [document.body?.dataset.page, src, visitSrc].filter(Boolean).join("-");
  return ref ? `${text}\n\nRef: ${ref}` : text;
}
function waLink(text) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
}
function openWhatsApp(text) {
  if (!SITE.whatsapp) {
    document.getElementById("contact")?.scrollIntoView();
    return;
  }
  window.open(waLink(text), "_blank", "noopener");
}
function waMessage(a) {
  return withRef((document.documentElement.lang === "ar" ? a.dataset.waAr : a.dataset.waEn) || "", a.dataset.src);
}
// The link address is used when someone copies it or opens it in a new tab, so it follows the page's language too.
function refreshWaLinks() {
  if (!SITE.whatsapp) return;
  document.querySelectorAll("[data-wa]").forEach((a) => { a.href = waLink(waMessage(a)); });
}
refreshWaLinks();
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    openWhatsApp(waMessage(a));
  });
});

// Contact form: builds a WhatsApp message from the fields (nothing is sent to a server).
// The form's data-product-ar / data-product-en say which product the message is about.
// Every field with a data-label-ar / data-label-en attribute is added to the message.
const form = document.getElementById("lead-form");
form?.addEventListener("submit", (e) => {
  e.preventDefault();
  const ar = document.documentElement.lang === "ar";
  const product = ar ? form.dataset.productAr : form.dataset.productEn;
  const lines = [ar ? `السلام عليكم، أنا مهتم بـ ${product}.` : `Hello, I'm interested in ${product}.`];
  form.querySelectorAll("[data-label-ar]").forEach((el) => {
    const value = (el.value || "").trim();
    if (value) lines.push(`${ar ? el.dataset.labelAr : el.dataset.labelEn}: ${value}`);
  });
  const text = withRef(lines.join("\n"), "form");
  if (!SITE.whatsapp) {
    const out = document.getElementById("form-fallback");
    if (out) out.hidden = false;
    return;
  }
  window.open(waLink(text), "_blank", "noopener");
});

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();
