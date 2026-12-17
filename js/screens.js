/* MazadPay — the real application screenshots shown on the phone (paths in store-config.js).
   Each one is put on a canvas: a texture for the 3D phone, and the picture itself on the
   flat phone used without WebGL. The phone glass has the same 674 x 1536 proportions,
   so nothing is stretched or cropped. */
import { SCREENSHOTS } from "./store-config.js?v=14";

export const W = 674, H = 1536;
export const SCREENS = Object.keys(SCREENSHOTS);

const originals = { ...SCREENSHOTS };
const images = {};
function image(src) {
  return images[src] || (images[src] = new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im));
    im.onerror = () => { delete images[src]; rej(new Error(src)); };
    im.src = src;
  }));
}

export async function drawScreen(canvas, id) {
  const im = await image(SCREENSHOTS[id]).catch(() => image(originals[id]));
  canvas.width = W; canvas.height = H;
  canvas.getContext("2d").drawImage(im, 0, 0, W, H);
  return canvas;
}
