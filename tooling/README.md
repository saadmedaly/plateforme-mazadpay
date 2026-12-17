# أدوات المشهد ثلاثي الأبعاد

الموقع نفسه لا يحتاج إلى build. هذا المجلد يُستخدم فقط عند تعديل المشهد `src/scene.js`:

```bash
cd tooling && npm install && npm run build   # يكتب js/scene.js
```

`js/scene.js` ملف ناتج يُحفظ في المستودع، لا تعدّله يدويًا. وضعنا `package.json` هنا وليس في الجذر
حتى لا يشغّل Cloudflare Pages أمر `npm install` عند النشر.
