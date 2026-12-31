import { el, CATEGORIES } from "../utils.js";
import { icon } from "../icons.js";
import { assetUrl, getHome, getReviews, getSettings, submitReview } from "../api.js";
import { brand, media, stateBox, errorBox, skeletons, toast } from "../components.js";
import { setMeta } from "../shell.js";
import { IS_PREVIEW } from "../config.js";
import { render } from "../router.js";

const ORDER = ["novel", "script", "web_template", "graphic_template"];
const MAX_REVIEW = 500;

function stars(rating) {
  return el("div", { class: "stars", role: "img", "aria-label": `${rating} out of 5 stars` },
    [1, 2, 3, 4, 5].map((n) => el("span", { class: n <= rating ? "on" : "" }, icon("star"))));
}

function heroSection(hero) {
  const image = assetUrl(hero?.background_image_path);
  const picture = image && el("img", { src: image, alt: "" });
  picture?.addEventListener("error", () => picture.remove());
  return el("section", { class: "hero" },
    picture,
    el("div", { class: "hero-shade" }),
    el("div", { class: "hero-text" },
      el("h1", {}, hero?.headline || "PIXELPRESS"),
      hero?.description && el("p", {}, hero.description)));
}

function reviewDialog() {
  const dialog = el("dialog", { "aria-labelledby": "review-title" });
  const error = el("p", { class: "field-error", role: "alert" });
  const text = el("textarea", { class: "input", id: "review-text", name: "review_text", maxlength: String(MAX_REVIEW) });
  const honeypot = el("input", { class: "honeypot", name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" });
  const submit = el("button", { class: "btn btn-primary", type: "submit" }, "Submit review");
  let rating = 0;

  const options = [1, 2, 3, 4, 5].map((n) => {
    const input = el("input", { type: "radio", name: "rating", value: String(n) });
    const label = el("label", {}, input, icon("star"), el("span", { class: "visually-hidden" }, `${n} star${n > 1 ? "s" : ""}`));
    input.addEventListener("change", () => {
      rating = n;
      options.forEach((option, i) => option.classList.toggle("on", i < n));
    });
    return label;
  });

  // No name field: the spec only allows it if the approved design includes one.
  const form = el("form", { novalidate: "" },
    el("fieldset", { class: "star-input" }, el("legend", { class: "visually-hidden" }, "Your rating"), options),
    el("div", { class: "field" }, el("label", { for: "review-text" }, "Short review"), text),
    honeypot, error, submit);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const review = text.value.trim();
    if (!rating) { error.textContent = "Choose a rating from 1 to 5 stars."; return; }
    if (review.length < 3) { error.textContent = "Write a short review."; return; }
    error.textContent = "";
    submit.disabled = true;
    submit.textContent = "Sending…";
    try {
      if (!honeypot.value) await submitReview({ rating, review_text: review.slice(0, MAX_REVIEW) });
      dialog.close();
      toast(IS_PREVIEW ? "Preview mode: your review was checked but not saved." : "Thank you. Your review is pending moderation.");
      form.reset();
      rating = 0;
      options.forEach((option) => option.classList.remove("on"));
    } catch (failure) {
      error.textContent = failure.status === 429 ? "Too many attempts. Please try again later." : "Your review was not sent. Please try again.";
    }
    submit.disabled = false;
    submit.textContent = "Submit review";
  });

  dialog.append(
    el("div", { class: "dialog-head" },
      el("h2", { id: "review-title" }, "Add a review"),
      el("button", { class: "btn btn-ghost btn-icon", type: "button", "aria-label": "Close", onclick: () => dialog.close() }, icon("close"))),
    form);
  return dialog;
}

function categorySection(category) {
  const info = CATEGORIES[category.category];
  return el("article", { class: "card" },
    media(category.image_path, category.display_title),
    el("div", { class: "card-body" },
      el("h3", {}, category.display_title),
      el("p", {}, category.short_description),
      el("a", { class: "btn", href: info.path, "aria-label": `See more ${category.display_title}` }, "See More")));
}

export async function homePage({ view, isCurrent }) {
  setMeta("");
  view.append(skeletons(3));

  const reviewsRequest = getReviews().catch(() => null);
  let home;
  let settings;
  try {
    [home, settings] = await Promise.all([getHome(), getSettings().catch(() => ({}))]);
  } catch {
    if (isCurrent()) view.replaceChildren(errorBox(() => render()));
    return;
  }
  if (!isCurrent()) return;
  setMeta("", settings.seo_description || undefined);

  const reviewArea = el("div", {}, skeletons(2));
  const dialog = reviewDialog();
  const categories = home.categories
    .filter((c) => ORDER.includes(c.category))
    .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));

  view.replaceChildren(
    heroSection(home.hero),
    el("section", { class: "section" },
      el("div", { class: "section-head" },
        el("h2", {}, "Reviews"),
        el("button", { class: "btn btn-primary", type: "button", onclick: () => dialog.showModal() }, "Add Review")),
      reviewArea, dialog),
    el("section", { class: "section" },
      el("h2", { class: "visually-hidden" }, "Categories"),
      el("div", { class: "category-grid" }, categories.map(categorySection))));

  document.getElementById("footer").replaceChildren(el("footer", { class: "site-footer" },
    brand(),
    settings.website_description && el("p", {}, settings.website_description),
    el("p", { class: "muted" }, settings.copyright_text || `© ${new Date().getFullYear()} PIXELPRESS`)));

  const reviews = await reviewsRequest;
  if (!isCurrent()) return;
  if (!reviews) reviewArea.replaceChildren(stateBox("Reviews could not be loaded.", { iconName: "alert" }));
  else if (!reviews.length) reviewArea.replaceChildren(el("p", { class: "muted" }, "No reviews to show yet."));
  else {
    reviewArea.replaceChildren(el("div", { class: "grid" }, reviews.map((review) =>
      el("article", { class: "card review" },
        stars(review.rating),
        el("blockquote", {}, review.review_text),
        review.display_name && el("p", { class: "muted" }, review.display_name)))));
  }
}
