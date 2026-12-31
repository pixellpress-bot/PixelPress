// Reusable UI pieces shared by the pages.
import { el, CATEGORIES, STATUS_LABELS, canAdd } from "./utils.js";
import { icon } from "./icons.js";
import { assetUrl, getSettings } from "./api.js";
import { addToCart, inCart } from "./store.js";
import { track } from "./analytics.js";

let toastTimer;
export function toast(message) {
  const box = document.getElementById("toast");
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 3200);
}

export function brand() {
  const logo = el("img", { src: "/assets/images/pixelpress-logo.png", alt: "", width: "32", height: "32" });
  // Use the logo uploaded in the Admin Dashboard, when there is one.
  getSettings().then((settings) => {
    const src = assetUrl(settings.logo_path);
    if (src) logo.src = src;
  }).catch(() => { /* keep the default logo */ });
  return el("a", { href: "/", class: "brand" }, logo, "PIXELPRESS");
}

// Image with a neutral fallback when missing or broken.
export function media(path, alt, { portrait = false, eager = false } = {}) {
  const box = el("div", { class: portrait ? "media portrait" : "media" },
    el("span", { class: "media-fallback" }, icon("image")));
  const src = assetUrl(path);
  if (src) {
    const img = el("img", { src, alt, loading: eager ? "eager" : "lazy", decoding: "async" });
    img.addEventListener("error", () => img.remove());
    box.append(img);
  }
  return box;
}

export function stateBox(message, { iconName = "inbox", action } = {}) {
  return el("div", { class: "state" }, icon(iconName), el("p", {}, message), action);
}

export function errorBox(retry) {
  return stateBox("We could not load this content. Check your connection and try again.", {
    iconName: "alert",
    action: el("button", { class: "btn btn-primary", type: "button", onclick: retry }, "Try again"),
  });
}

export function skeletons(count = 4) {
  return el("div", { class: "grid", "aria-label": "Loading", role: "status" },
    Array.from({ length: count }, () => el("div", { class: "skeleton" })));
}

export function cartButton(product) {
  const button = el("button", { class: "btn btn-primary", type: "button" });
  const update = () => {
    const added = inCart(product.id);
    const available = canAdd(product);
    button.disabled = !available && !added;
    button.replaceChildren(icon("cart"), added ? "In cart" : available ? "Add to Cart" : "Not available yet");
  };
  button.addEventListener("click", () => {
    if (addToCart(product)) {
      track("add_to_cart", { product_id: product.id, category: product.category });
      toast("Added to your cart.");
    } else {
      toast("This item is already in your cart.");
    }
    update();
  });
  update();
  return button;
}

export function productCard(product) {
  const info = CATEGORIES[product.category];
  const image = media(product.thumbnail_path || product.cover_image_path, `${product.title} ${info.story ? "cover" : "preview"}`, { portrait: info.story });
  const body = el("div", { class: "card-body" }, el("h2", {}, product.title));
  const actions = el("div", { class: "button-row" });

  if (info.story) {
    body.append(el("div", { class: "chips" },
      el("span", { class: "chip" }, info.tag),
      product.genre && el("span", { class: "chip" }, product.genre),
      product.completion_status && el("span", { class: "chip" }, STATUS_LABELS[product.completion_status])));
    actions.append(product.chapter_count > 0
      ? el("a", { class: "btn", href: `${info.path}/${product.slug}/read` }, "Read Now")
      : el("button", { class: "btn", type: "button", disabled: true }, product.completion_status === "coming_soon" ? "Coming Soon" : "Not readable yet"));
  }

  actions.append(cartButton(product));
  body.append(actions);
  return el("article", { class: "card" }, image, body);
}

// Text with inline **bold** and *italic*, built from text nodes only.
export function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g).filter(Boolean).map((part) => {
    if (part.startsWith("**") && part.endsWith("**")) return el("strong", {}, part.slice(2, -2));
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return el("em", {}, part.slice(1, -1));
    return document.createTextNode(part);
  });
}

// Safe mini format: "## heading" lines and blank-line paragraphs. No HTML is executed.
export function markdownBlocks(content) {
  return (content || "").replace(/\r\n/g, "\n").split(/\n{2,}/).filter((b) => b.trim()).flatMap((block) => {
    const heading = block.match(/^(#{1,3})\s+([^\n]*)\n?([\s\S]*)$/);
    if (!heading) return [el("p", {}, inline(block))];
    const nodes = [el(heading[1].length < 3 ? "h2" : "h3", {}, inline(heading[2]))];
    if (heading[3].trim()) nodes.push(el("p", {}, inline(heading[3])));
    return nodes;
  });
}
