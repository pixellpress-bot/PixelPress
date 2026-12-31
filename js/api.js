// The only file that talks to the backend. Contract: docs/BACKEND-CONTRACT.md
import { CONFIG, IS_PREVIEW } from "./config.js";

const TTL = 60_000; // public data is re-read after 60s, so admin changes appear without redeploy
const cache = new Map();
const preview = () => import("./preview-data.js");

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(CONFIG.SUPABASE_URL + path, {
      ...options,
      signal: controller.signal,
      headers: {
        apikey: CONFIG.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) {
      const error = new Error("Request failed");
      error.status = response.status;
      throw error;
    }
    return response.status === 204 ? null : await response.json().catch(() => null);
  } finally {
    clearTimeout(timer);
  }
}

const rows = (table, query) => request(`/rest/v1/${table}?${new URLSearchParams(query)}`);
const callFunction = (name, body) => request(`/functions/v1/${name}`, { method: "POST", body: JSON.stringify(body) });

async function cached(key, load) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < TTL) return hit.value;
  const value = await load();
  cache.set(key, { value, time: Date.now() });
  return value;
}

export const clearCache = () => cache.clear();

export function assetUrl(path) {
  if (!path) return null;
  if (/^(https:|data:|\/)/.test(path)) return path;
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  return `${CONFIG.SUPABASE_URL}/storage/v1/object/public/${CONFIG.PUBLIC_BUCKET}/${safePath}`;
}

// All published products (card data only, never chapter text), newest first.
export function getProducts() {
  return cached("products", async () => {
    if (IS_PREVIEW) return (await preview()).products;
    const all = [];
    for (let offset = 0; ; offset += 1000) {
      const page = await rows("public_products", { select: "*", order: "published_at.desc,id", limit: 1000, offset });
      all.push(...page);
      if (page.length < 1000) return all;
    }
  });
}

export function getChapterList(productId) {
  return cached(`chapters:${productId}`, async () => {
    if (IS_PREVIEW) {
      return (await preview()).chapters
        .filter((c) => c.product_id === productId)
        .map(({ content, ...rest }) => rest);
    }
    return rows("product_chapters", {
      select: "id,chapter_number,title,updated_at",
      product_id: `eq.${productId}`,
      publication_status: "eq.published",
      order: "chapter_number",
    });
  });
}

export function getChapter(chapterId) {
  return cached(`chapter:${chapterId}`, async () => {
    if (IS_PREVIEW) return (await preview()).chapters.find((c) => c.id === chapterId);
    const [chapter] = await rows("product_chapters", {
      select: "id,title,content,content_format,updated_at",
      id: `eq.${chapterId}`,
      publication_status: "eq.published",
    });
    return chapter;
  });
}

export function getHome() {
  return cached("home", async () => {
    if (IS_PREVIEW) return (await preview()).home;
    const [heroes, categories] = await Promise.all([
      rows("homepage_hero", { select: "headline,description,background_image_path", is_visible: "eq.true", limit: 1 }),
      rows("homepage_categories", { select: "category,display_title,short_description,image_path", is_visible: "eq.true", order: "sort_order" }),
    ]);
    return { hero: heroes[0] || null, categories };
  });
}

export function getReviews() {
  return cached("reviews", async () => {
    if (IS_PREVIEW) return (await preview()).reviews;
    return rows("reviews", {
      select: "display_name,rating,review_text",
      moderation_status: "eq.approved",
      is_featured: "eq.true",
      order: "display_order",
    });
  });
}

export function getSettings() {
  return cached("settings", async () => {
    if (IS_PREVIEW) return (await preview()).settings;
    const list = await rows("website_settings", { select: "setting_key,setting_value", visibility: "eq.public" });
    return Object.fromEntries(list.map((row) => [row.setting_key, row.setting_value]));
  });
}

export async function submitReview(data) {
  if (IS_PREVIEW) return null; // preview: nothing is stored
  return callFunction("submit-review", data);
}

export async function submitContact(data) {
  if (IS_PREVIEW) return null; // preview: nothing is stored
  return callFunction("submit-contact", data);
}

export async function sendEvent(data) {
  if (IS_PREVIEW) return null;
  return callFunction("track-event", data);
}

// Returns { url, filename }. The browser sends only the product ID.
export async function getDownload(productId) {
  if (IS_PREVIEW) return (await preview()).download(productId);
  return callFunction("get-download-url", { product_id: productId });
}
