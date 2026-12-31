// Theme and cart state, kept in this browser only.
import { readStore, writeStore } from "./utils.js";

const CART_KEY = "pp_cart";

export function getTheme() {
  return document.documentElement.dataset.theme;
}

export function toggleTheme() {
  const next = getTheme() === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("pp_theme", next); } catch { /* not saved */ }
  window.dispatchEvent(new Event("themechange"));
}

let cart = readStore(CART_KEY, []);
if (!Array.isArray(cart)) cart = [];

export const getCart = () => cart;
export const inCart = (id) => cart.some((item) => item.id === id);

function save() {
  writeStore(CART_KEY, cart);
  window.dispatchEvent(new Event("cartchange"));
}

export function addToCart(product) {
  if (inCart(product.id)) return false;
  cart = [...cart, {
    id: product.id,
    title: product.title,
    category: product.category,
    image: product.thumbnail_path || product.cover_image_path || null,
  }];
  save();
  return true;
}

export function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  save();
}

// Keep several open tabs in step.
window.addEventListener("storage", (event) => {
  if (event.key !== CART_KEY) return;
  cart = readStore(CART_KEY, []);
  window.dispatchEvent(new Event("cartchange"));
});
