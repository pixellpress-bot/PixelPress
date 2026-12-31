// Sidebar, mobile header + drawer, utility navigation and document metadata.
import { el, CATEGORIES } from "./utils.js";
import { icon } from "./icons.js";
import { brand } from "./components.js";
import { getCart, getTheme, toggleTheme } from "./store.js";
import { getProducts } from "./api.js";

const NAV = [
  ["/", "Home", "home"],
  ["/web-templates", "Web Templates", "code", "web_template"],
  ["/graphic-templates", "Graphic Templates", "image", "graphic_template"],
  ["/novels", "Novels", "book", "novel"],
  ["/scripts", "Scripts", "script", "script"],
  ["/cart", "Cart", "cart", "cart"],
];
const UTILITY = [["/share", "Share", "share"], ["/privacy-policy", "Privacy Policy", "shield"], ["/contact", "Contact", "mail"]];

let counts = null; // null while loading
let currentPath = "/";

function countFor(key) {
  if (key === "cart") return getCart().length;
  return counts ? counts[key] || 0 : "…";
}

function navList() {
  return el("nav", { "aria-label": "Main" }, el("ul", { class: "nav-list" },
    NAV.map(([href, label, iconName, key]) => el("li", {},
      el("a", { href, class: "nav-link" }, icon(iconName), el("span", {}, label),
        // Only the cart shows a number.
        key === "cart" && el("span", { class: "nav-count", "data-count": key }, String(countFor(key))))))));
}

function utilityNav() {
  return el("nav", { class: "utility-nav", "aria-label": "Site information" },
    UTILITY.map(([href, label, iconName]) => el("a", { href }, icon(iconName), label)));
}

function themeButton() {
  const button = el("button", { class: "btn theme-toggle", type: "button", onclick: toggleTheme });
  const update = () => {
    const light = getTheme() === "light";
    button.replaceChildren(icon(light ? "moon" : "sun"), light ? "Dark theme" : "Light theme");
  };
  window.addEventListener("themechange", update);
  update();
  return button;
}

function markActive() {
  for (const link of document.querySelectorAll(".nav-link, .utility-nav a")) {
    const href = link.getAttribute("href");
    const active = href === "/" ? currentPath === "/" : currentPath === href || currentPath.startsWith(`${href}/`);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function updateCounts() {
  for (const badge of document.querySelectorAll("[data-count]")) badge.textContent = countFor(badge.dataset.count);
  document.getElementById("menu-button")?.setAttribute("aria-label", `Open menu, ${getCart().length} items in cart`);
}

export async function loadCounts() {
  try {
    const products = await getProducts();
    counts = Object.fromEntries(Object.keys(CATEGORIES).map((key) => [key, products.filter((p) => p.category === key).length]));
    updateCounts();
  } catch { /* keep the loading mark; pages show their own error */ }
}

export function buildShell() {
  const drawer = document.getElementById("drawer");
  const menuButton = el("button", { id: "menu-button", class: "btn btn-ghost", type: "button", "aria-expanded": "false" },
    icon("menu"), el("span", { class: "nav-count", "data-count": "cart" }, String(getCart().length)));
  const closeButton = el("button", { class: "btn btn-ghost btn-icon", type: "button", "aria-label": "Close menu" }, icon("close"));
  const panel = el("div", { class: "drawer-panel", role: "dialog", "aria-modal": "true", "aria-label": "Menu" },
    el("div", { class: "drawer-head" }, brand(), closeButton), navList(), themeButton(), utilityNav());
  const backdrop = el("div", { class: "drawer-backdrop" });

  const setOpen = (open) => {
    if (drawer.hidden !== open) return;
    drawer.hidden = !open;
    document.body.classList.toggle("no-scroll", open);
    menuButton.setAttribute("aria-expanded", String(open));
    for (const area of [document.querySelector(".page-frame"), document.getElementById("mobile-header")]) area.inert = open;
    if (open) closeButton.focus();
    else menuButton.focus();
  };

  menuButton.addEventListener("click", () => setOpen(true));
  closeButton.addEventListener("click", () => setOpen(false));
  backdrop.addEventListener("click", () => setOpen(false));
  panel.addEventListener("click", (event) => { if (event.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") setOpen(false); });
  window.matchMedia("(min-width: 1024px)").addEventListener("change", () => setOpen(false));
  window.addEventListener("popstate", () => setOpen(false));

  drawer.replaceChildren(backdrop, panel);
  document.getElementById("mobile-header").replaceChildren(brand(), menuButton);
  document.getElementById("sidebar").replaceChildren(brand(), navList(), themeButton(), utilityNav());

  window.addEventListener("cartchange", updateCounts);
  updateCounts();
}

export function onRouteChange(path) {
  currentPath = path;
  document.getElementById("footer").replaceChildren(); // the footer belongs to Home only
  markActive();
}

const DEFAULT_DESCRIPTION = "Free web templates, graphic templates, novels and scripts.";

export function setMeta(title, description = DEFAULT_DESCRIPTION, { index = true, image } = {}) {
  const fullTitle = title ? `${title} | PIXELPRESS` : "PIXELPRESS";
  const url = location.origin + location.pathname;
  const set = (selector, tag, attrs) => {
    let node = document.head.querySelector(selector);
    if (!node) node = document.head.appendChild(document.createElement(tag));
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  };
  document.title = fullTitle;
  set('meta[name="description"]', "meta", { name: "description", content: description });
  set('meta[name="robots"]', "meta", { name: "robots", content: index ? "index,follow" : "noindex" });
  set('link[rel="canonical"]', "link", { rel: "canonical", href: url });
  set('meta[property="og:title"]', "meta", { property: "og:title", content: fullTitle });
  set('meta[property="og:description"]', "meta", { property: "og:description", content: description });
  set('meta[property="og:url"]', "meta", { property: "og:url", content: url });
  set('meta[property="og:image"]', "meta", { property: "og:image", content: new URL(image || "/share-preview.jpg", location.origin).href });
}
