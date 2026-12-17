# MazadPay — الموقع التعريفي الرسمي

موقع تعريفي احترافي لمنصة **MazadPay / مزاد باي** — أول منصة مزادات رقمية في موريتانيا.

**نوع المشروع:** Static HTML + CSS + JavaScript — بدون أي إطار عمل، بدون backend.
**اللغات المدعومة:** العربية (RTL) والفرنسية والإنجليزية (LTR). الخصوصية والشروط بالعربية والفرنسية فقط.

---

## التشغيل محلياً

```bash
# Python 3
python -m http.server 5500
```

ثم افتح: `http://localhost:5500`

لتجربة ترويسات الأمان (CSP) وفحص App Store محليًا كما في الإنتاج:

```bash
node tooling/serve.mjs 5500
```

---

## روابط الإنتاج

| الرابط | الوصف |
|--------|-------|
| `https://mazadpay.com` | الصفحة الرئيسية |
| `https://mazadpay.com/privacy.html` | سياسة الخصوصية |
| `https://mazadpay.com/terms.html` | الشروط والأحكام |

---

## النشر

**Cloudflare Pages** مربوط بـ GitHub repository تلقائياً.

| الإعداد | القيمة |
|---------|--------|
| GitHub repo | `saadmedaly/plateforme-mazadpay` |
| Cloudflare project | `mazadpay-site` |
| Build command | `exit 0` (أو فارغ) |
| Output directory | `.` |
| Custom domains | `mazadpay.com` · `www.mazadpay.com` |
| SSL/TLS mode | **Full** |

> تفاصيل كاملة في [DEPLOYMENT.md](DEPLOYMENT.md)

---

## بنية الملفات

```
index.html                 الصفحة الرئيسية
privacy.html · privacy-policy.html · terms.html · support.html · delete-account.html
_headers · _redirects · robots.txt · sitemap.xml
css/site.css               أنماط كل الصفحات
js/store-config.js         معرّفات المتاجر + صور الشاشات الحقيقية (المصدر الوحيد)
js/i18n.js                 نصوص مشتركة + محرك اللغات   (?lang=fr يفتح الصفحة بالفرنسية)
js/home-i18n.js            نصوص الصفحة الرئيسية
js/privacy-i18n.js · js/terms-i18n.js
js/main.js                 الترويسة والقائمة واللغات
js/home.js                 سلوك الصفحة الرئيسية
js/screens.js              صور التطبيق الحقيقية على الهاتف
js/scene.js                مشهد Three.js (ملف ناتج، مصدره tooling/src/scene.js)
js/delete-account.js       حذف الحساب
functions/api/ios-status.js  فحص نشر التطبيق على App Store (Cloudflare Pages Function)
assets/app                 صور شاشات التطبيق
assets/img · assets/fonts
tooling/                   بناء المشهد والخادم المحلي
```

## المتاجر وصور التطبيق

كلها في `js/store-config.js`:

- **Google Play:** `com.mezadpay.app.mezad_pay`. كل أزرار التحميل تفتح صفحته مباشرة.
- **App Store:** `com.mezadpay.app.mezadPay`. يسأل الموقع Apple عن متجر موريتانيا، ويتفعّل الزر وحده يوم النشر (خلال ساعة تقريبًا).
- **الشاشات:** `SCREENSHOTS`، صور حقيقية 674×1536 في `assets/app/`. لتحديث شاشة استبدل ملفها بالمقاس نفسه.

## الهوية البصرية

| العنصر | القيمة |
|--------|--------|
| الخلفية | `#05070A` · `#0D1117` |
| النص | `#FFFFFF` · `#A1A1AA` |
| أزرق الشعار | `#0C58D4` (ونفس اللون أفتح للنص: `#7FAEFF`) |
| الخط | IBM Plex Sans Arabic، مستضاف محليًا |

---

## ملاحظات مهمة

- **لا تستخدم `/privacy` أو `/terms` كروابط** — تسبب redirect loop على Cloudflare Pages.
  استخدم دائماً `privacy.html` و`terms.html`.
- **لا تضف SPA fallback** في `_redirects` (`/* /index.html 200`) — المشروع Static وليس SPA.
- **لا تضع أسرار أو `.env`** داخل الكود أو الـ repository.
- **روابط المتاجر** كلها في `js/store-config.js` فقط. لا تكتب فيه معرّفًا غير مؤكد.
- **لا تضع سكربتًا مضمّنًا** في الصفحات: سياسة CSP تحجبه.

---

© 2026 MazadPay — نواكشوط، موريتانيا
