import { el, CATEGORIES, STATUS_LABELS } from "../utils.js";
import { getProducts, getChapterList, assetUrl } from "../api.js";
import { media, cartButton, errorBox, skeletons } from "../components.js";
import { setMeta } from "../shell.js";
import { track } from "../analytics.js";
import { render } from "../router.js";
import { notFoundPage } from "./not-found.js";

export function productPage(category) {
  return async (context) => {
    const { view, params: [slug], isCurrent } = context;
    const info = CATEGORIES[category];
    view.append(skeletons(2));

    let product;
    let chapters = [];
    try {
      product = (await getProducts()).find((p) => p.category === category && p.slug === slug);
      if (product) chapters = await getChapterList(product.id);
    } catch {
      if (isCurrent()) view.replaceChildren(errorBox(() => render()));
      return;
    }
    if (!isCurrent()) return;
    if (!product) return notFoundPage(context, info);

    setMeta(product.title, product.short_description, { image: assetUrl(product.cover_image_path) });
    track("product_view", { product_id: product.id, category });

    const readPath = `${info.path}/${product.slug}/read`;
    view.replaceChildren(
      el("p", {}, el("a", { href: info.path }, `Back to ${info.label}`)),
      el("div", { class: "detail" },
        media(product.cover_image_path || product.thumbnail_path, `${product.title} cover`, { portrait: true, eager: true }),
        el("div", { class: "detail-text" },
          el("h1", {}, product.title),
          el("div", { class: "chips" },
            el("span", { class: "chip" }, info.tag),
            product.genre && el("span", { class: "chip" }, product.genre),
            product.completion_status && el("span", { class: "chip" }, STATUS_LABELS[product.completion_status])),
          product.author_name && el("p", {}, `By ${product.author_name}`),
          el("p", { class: "detail-description" }, product.full_description || product.short_description || ""),
          el("div", { class: "button-row" },
            chapters.length
              ? el("a", { class: "btn", href: readPath }, "Read Now")
              : el("p", { class: "muted" }, "Reading is not available yet."),
            cartButton(product)),
          chapters.length > 0 && el("section", { class: "section" },
            el("h2", {}, category === "script" ? "Sections" : "Chapters"),
            el("ol", { class: "chapter-list" }, chapters.map((chapter) =>
              el("li", {}, el("a", { href: readPath, onclick: () => rememberChapter(product.id, chapter.id) },
                `${chapter.chapter_number}. ${chapter.title}`))))))));
  };
}

// Tells the reader which chapter to open next.
function rememberChapter(productId, chapterId) {
  try { sessionStorage.setItem("pp_open_chapter", JSON.stringify({ productId, chapterId })); } catch { /* ignore */ }
}
