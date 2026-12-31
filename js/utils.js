// Small DOM and storage helpers. All text goes in as text nodes (no HTML injection).
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key in node && typeof value !== "string") node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((child) => child || child === 0));
  return node;
}

export function readStore(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage full or blocked: keep working without saving */ }
}

export const CATEGORIES = {
  novel: { label: "Novels", path: "/novels", tag: "NOVEL", story: true },
  script: { label: "Scripts", path: "/scripts", tag: "SCRIPT", story: true },
  web_template: { label: "Web Templates", path: "/web-templates", story: false },
  graphic_template: { label: "Graphic Templates", path: "/graphic-templates", story: false },
};

export const STATUS_LABELS = { ongoing: "Ongoing", completed: "Completed", coming_soon: "Coming Soon" };

// A product can be added to the cart only when it has something to download or read.
export function canAdd(product) {
  return CATEGORIES[product.category].story
    ? product.has_download || product.chapter_count > 0
    : product.has_download;
}
