# MazadPay — قائمة فحص ما قبل النشر

نفّذ هذه القائمة قبل كل `git push` يستهدف الإنتاج.

---

## الصفحات

- [ ] `http://localhost:5500/` تفتح بدون أخطاء
- [ ] `http://localhost:5500/privacy.html` تفتح بدون أخطاء
- [ ] `http://localhost:5500/terms.html` تفتح بدون أخطاء
- [ ] لا توجد صفحة 404 على الروابط الأساسية

## الشعار والصور

- [ ] شعار الهيدر يظهر (`assets/img/logo-light.webp`)
- [ ] شعار الفوتر يظهر (`assets/img/logo-light.webp`)
- [ ] لا توجد صور مكسورة (broken images)
- [ ] favicon يظهر في تاب المتصفح

## CSS والتصميم

- [ ] الخط IBM Plex Sans Arabic يُحمَّل من `assets/fonts`
- [ ] الألوان متناسقة (خلفية `#05070A`، أزرق الشعار `#0C58D4`)
- [ ] لا تداخل بين العناصر
- [ ] Hero section يظهر بشكل صحيح
- [ ] Cards لا تتداخل

## JavaScript

- [ ] لا توجد `console.error` في Developer Tools
- [ ] لا توجد `console.warn` مهمة
- [ ] `window.I18N` موجود ومحمّل
- [ ] `window.toggleLang` يعمل
- [ ] المشهد ثلاثي الأبعاد يعمل، ويظهر البديل مع «تقليل الحركة» أو بدون WebGL

## Mobile Menu

- [ ] زر Burger يظهر على الشاشات الصغيرة (أقل من 1000px)
- [ ] القائمة تنفتح وتنغلق بضغطة واحدة
- [ ] `aria-expanded` يتغيّر بشكل صحيح
- [ ] الضغط على Escape يغلق القائمة

## RTL والعربية

- [ ] `<html dir="rtl">` عند تشغيل العربية
- [ ] `<html dir="ltr">` عند تشغيل الفرنسية
- [ ] النصوص العربية غير مكسورة
- [ ] الاتجاه صحيح في Navbar وFooter والبطاقات
- [ ] أسهم الروابط في الاتجاه الصحيح

## Responsive

- [ ] الموقع يعمل على Desktop (1280px+)
- [ ] الموقع يعمل على Tablet (768px)
- [ ] الموقع يعمل على Mobile (375px)
- [ ] Hero section لا ينكسر على الموبايل
- [ ] Footer لا ينكسر على الموبايل

## Language Toggle

- [ ] أزرار ع / FR / EN تبدّل اللغة
- [ ] كل النصوص تتغيّر عند التبديل
- [ ] الاتجاه (RTL/LTR) يتغيّر
- [ ] اختيار اللغة يُحفظ في localStorage

## المتاجر

- [ ] `js/store-config.js` فيه اسم الحزمة الصحيح من Play Console
- [ ] زر Google Play يفتح تطبيق MazadPay نفسه (توجد تطبيقات بأسماء مشابهة)
- [ ] زر App Store يعرض «قريبًا» إلى أن يُنشر التطبيق

## الروابط

- [ ] جميع روابط Navbar تعمل (scroll إلى الأقسام)
- [ ] `privacy.html` يفتح بشكل صحيح (ليس `/privacy`)
- [ ] `terms.html` يفتح بشكل صحيح (ليس `/terms`)
- [ ] رابط واتساب يفتح (`https://wa.me/22222224667`)
- [ ] رابط البريد الإلكتروني يعمل (`mailto:`)
- [ ] رابط الهاتف يعمل (`tel:`)

## SEO

- [ ] `robots.txt` يُحمَّل: `http://localhost:5500/robots.txt`
- [ ] `sitemap.xml` يُحمَّل: `http://localhost:5500/sitemap.xml`
- [ ] canonical tag موجود في `index.html`
- [ ] og:image يشير إلى صورة موجودة
- [ ] title وdescription مناسبان

## ملفات Cloudflare Pages

- [ ] `_redirects` لا يحتوي على redirects نشطة
- [ ] `_redirects` لا يحتوي على `/* /index.html 200`
- [ ] `_redirects` لا يحتوي على `/privacy /privacy.html`
- [ ] `_headers` يحتوي على CSP صحيح
- [ ] `script-src` لا يحتوي على `unsafe-inline`

## Git

- [ ] `git status` نظيف قبل الـ push
- [ ] لا يوجد `.env` أو secrets في الـ staging area
- [ ] `.gitignore` يستبعد `.thumbnail` و`.DS_Store` والـ `node_modules`

## Cloudflare Pages بعد النشر

- [ ] Deployment نجح في dashboard
- [ ] `https://mazadpay-site.pages.dev/` تفتح
- [ ] `https://mazadpay-site.pages.dev/privacy.html` تفتح بدون redirect loop
- [ ] `https://mazadpay-site.pages.dev/terms.html` تفتح بدون redirect loop
- [ ] `https://mazadpay.com/` تفتح
- [ ] `https://mazadpay.com/privacy.html` تفتح
- [ ] `https://mazadpay.com/terms.html` تفتح
- [ ] `https://www.mazadpay.com/` تفتح

## فحص ما بعد النشر — Production

- [ ] `https://mazadpay.com/` تفتح بـ 200 وبدون redirect loop
- [ ] `https://www.mazadpay.com/` تفتح بـ 200
- [ ] `https://mazadpay.com/privacy.html` تفتح بـ 200
- [ ] `https://mazadpay.com/terms.html` تفتح بـ 200
- [ ] `https://mazadpay.com/robots.txt` تفتح بـ 200
- [ ] `https://mazadpay.com/sitemap.xml` تفتح بـ 200
- [ ] الشعار ظاهر في الهيدر والفوتر
- [ ] CSS يُحمَّل بشكل صحيح (لا تصميم مكسور)
- [ ] الخط يظهر
- [ ] JavaScript يعمل (تبديل اللغة والشاشات)
- [ ] زر Google Play يفتح صفحة التطبيق الصحيحة
- [ ] `/api/ios-status` يجيب بـ JSON، وزر App Store يطابق حالة النشر
- [ ] FAQ يعمل (accordion يفتح ويغلق)
- [ ] Mobile menu يعمل على الهاتف
- [ ] تبديل اللغة AR/FR/EN يعمل وتتغيّر النصوص
- [ ] لا redirect loop على `/privacy.html` أو `/terms.html`
- [ ] Security headers موجودة (CSP، X-Frame-Options…)
- [ ] `script-src` لا يحتوي على `unsafe-inline`
- [ ] لا errors في Console (Developer Tools)
- [ ] Cloudflare Pages deployment status: **Success**

### ملاحظة Cloudflare Pretty URLs
> Cloudflare Pages يحوّل تلقائياً `/privacy.html` → `/privacy` (308 redirect).
> هذا سلوك افتراضي من Cloudflare وليس من الكود — الصفحة تعمل بـ 200 في النهاية.
> لا تضف redirects مضادة في `_redirects` لأنها ستسبب redirect loop.

---

*آخر تحديث: 2026-06-05*
