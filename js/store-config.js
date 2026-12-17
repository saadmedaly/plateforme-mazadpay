/* MazadPay — the ONE place for store identifiers and application screenshots.
   Read by the website (js/home.js) and by the iOS check (functions/api/ios-status.js).

   googlePlayPackage : Android applicationId; the store link is built from it.
   appleBundleId     : iOS bundle identifier. The site asks Apple whether it is published
                       in appleCountries and turns the App Store button on by itself.
   appleAppId        : optional numeric Apple ID; used instead of the bundle id when set. */
export const STORE = {
  googlePlayPackage: "com.mezadpay.app.mezad_pay",
  appleAppId: "",
  appleBundleId: "com.mezadpay.app.mezadPay",
  appleCountries: ["mr"]
};

/* Real application screenshots, 674 x 1536. The order is the order of the buttons in the
   "application" section and the screen numbers in tooling/src/scene.js (s: 0, 1, 2...). */
export const SCREENSHOTS = {
  home: "assets/app/home.webp?v=14",
  hilux: "assets/app/hilux.webp?v=14",
  iphone: "assets/app/iphone.webp?v=14",
  create: "assets/app/create.webp?v=14",
  deposit: "assets/app/deposit.webp?v=14"
};

export const playUrl = () => "https://play.google.com/store/apps/details?id=" + STORE.googlePlayPackage;
