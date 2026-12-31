import { el, CATEGORIES } from "../utils.js";
import { icon } from "../icons.js";
import { getProducts, getDownload, clearCache } from "../api.js";
import { getCart, removeFromCart } from "../store.js";
import { media, stateBox, errorBox, skeletons } from "../components.js";
import { setMeta } from "../shell.js";
import { track } from "../analytics.js";
import { render } from "../router.js";

const GAP = 1200; // pause between queued downloads so browsers accept them

// Queue state lives outside the page so leaving the cart cannot start a second run.
const queue = { running: false, cancelled: false, done: 0, total: 0, current: "" };
const status = new Map(); // product id -> message
const busy = new Set();
let redraw = () => {};

function saveFile({ url, filename }) {
  const link = el("a", { href: url, download: filename || "", rel: "noopener" });
  document.body.append(link);
  link.click();
  link.remove();
  if (url.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function downloadOne(item) {
  if (busy.has(item.id)) return;
  busy.add(item.id);
  status.set(item.id, "Requesting link…");
  redraw();
  track("download_attempt", { product_id: item.id, category: item.category });
  try {
    saveFile(await getDownload(item.id));
    status.set(item.id, "Download started. Check your downloads folder.");
  } catch (failure) {
    status.set(item.id, failure.status === 404 || failure.status === 403
      ? "Unavailable: this file can no longer be downloaded."
      : "Failed. Press Retry.");
  }
  busy.delete(item.id);
  redraw();
}

async function downloadAll(items) {
  if (queue.running || !items.length) return;
  Object.assign(queue, { running: true, cancelled: false, done: 0, total: items.length });
  items.forEach((item) => status.set(item.id, "Waiting…"));
  for (const item of items) {
    if (queue.done) await new Promise((resolve) => setTimeout(resolve, GAP));
    if (queue.cancelled) break;
    if (!getCart().some((entry) => entry.id === item.id)) { queue.done += 1; continue; }
    queue.current = item.title;
    await downloadOne(item);
    queue.done += 1;
  }
  if (queue.cancelled) items.forEach((item) => { if (status.get(item.id) === "Waiting…") status.delete(item.id); });
  queue.running = false;
  redraw();
}

export async function cartPage({ view, isCurrent }) {
  setMeta("Cart", "Your PIXELPRESS cart.", { index: false });
  view.append(el("h1", { class: "page-head" }, "Cart"), skeletons(2));

  let products;
  try {
    clearCache(); // always re-check current public status on the cart
    products = new Map((await getProducts()).map((p) => [p.id, p]));
  } catch {
    products = null;
  }
  if (!isCurrent()) return;
  const body = el("div", { class: "narrow" });
  view.replaceChildren(el("h1", { class: "page-head" }, "Cart"), body);

  const itemRow = (item) => {
    const live = products?.get(item.id);
    const info = CATEGORIES[live?.category || item.category];
    const gone = products && !live;
    const message = status.get(item.id) || "";
    const note = gone ? "Unavailable: this item is no longer published."
      : live && !live.has_download ? "No download file is available for this item." : message;
    return el("li", { class: "cart-item" },
      media(item.image, ""),
      el("div", {},
        el("h2", {}, live?.title || item.title),
        el("p", { class: "muted" }, info?.label || ""),
        el("p", { class: "item-status", role: "status" }, note)),
      el("div", { class: "button-row" },
        live?.has_download && el("button", { class: "btn btn-primary", type: "button", disabled: busy.has(item.id) || queue.running, onclick: () => downloadOne(item) },
          icon("download"), message.startsWith("Failed") ? "Retry" : "Download"),
        el("button", { class: "btn", type: "button", "aria-label": `Remove ${item.title}`, onclick: () => removeFromCart(item.id) }, icon("trash"), "Remove")));
  };

  redraw = () => {
    if (!body.isConnected) return;
    const items = getCart();
    const shop = el("a", { class: "btn", href: "/" }, "Continue Shopping");
    if (!items.length) {
      body.replaceChildren(stateBox("Your cart is empty.", { iconName: "cart", action: shop }));
      return;
    }
    const downloadable = items.filter((item) => products?.get(item.id)?.has_download);
    const failed = downloadable.filter((item) => status.get(item.id)?.startsWith("Failed"));
    body.replaceChildren(
      !products ? errorBox(() => render()) : "",
      queue.running ? el("div", { class: "panel queue-status", role: "status" },
        el("p", {}, `Downloading ${Math.min(queue.done + 1, queue.total)} of ${queue.total}: ${queue.current}`),
        el("progress", { max: String(queue.total), value: String(queue.done) }),
        el("button", { class: "btn", type: "button", onclick: () => { queue.cancelled = true; } }, "Stop after this file")) : "",
      el("ul", { class: "cart-list" }, items.map(itemRow)),
      el("div", { class: "button-row" },
        el("button", { class: "btn btn-primary", type: "button", disabled: queue.running || !downloadable.length, onclick: () => downloadAll(downloadable) },
          icon("download"), "Download All"),
        failed.length && !queue.running ? el("button", { class: "btn", type: "button", onclick: () => downloadAll(failed) }, "Retry failed") : null,
        shop),
      el("p", { class: "muted" }, "If your browser blocks several downloads, allow them or use the Download button on each item. Downloading does not empty your cart."));
  };

  redraw();
  window.addEventListener("cartchange", redraw);
  return () => window.removeEventListener("cartchange", redraw);
}
