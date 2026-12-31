// One reader for novels and scripts. Only scripts get the Copy button.
import { el, CATEGORIES, readStore, writeStore } from "../utils.js";
import { icon } from "../icons.js";
import { getProducts, getChapterList, getChapter } from "../api.js";
import { markdownBlocks, inline, stateBox, errorBox, skeletons, toast } from "../components.js";
import { setMeta } from "../shell.js";
import { track } from "../analytics.js";
import { render } from "../router.js";
import { notFoundPage } from "./not-found.js";

const PREFS_KEY = "pp_reader";
const progressKey = (id) => `pp_progress_${id}`;

// Script layout: scene headings, CHARACTER cues, (directions), dialogue, action.
function scriptBlocks(content) {
  return (content || "").replace(/\r\n/g, "\n").split(/\n{2,}/).filter((b) => b.trim()).map((block) => {
    const lines = block.split("\n");
    const first = lines[0].trim();
    if (/^(INT|EXT|INT\/EXT)[. ]/.test(first)) return el("div", {}, el("p", { class: "scene" }, block));
    const isCue = lines.length > 1 && first.length <= 40 && /\p{Lu}/u.test(first) && first === first.toLocaleUpperCase();
    if (!isCue) return el("div", {}, el("p", {}, inline(block)));
    return el("div", {}, el("p", { class: "cue" }, first), lines.slice(1).map((line) =>
      el("p", { class: /^\(.*\)$/.test(line.trim()) ? "parenthetical" : "dialogue" }, inline(line))));
  });
}

export function readerPage(category) {
  return async (context) => {
    const { view, params: [slug], isCurrent } = context;
    const info = CATEGORIES[category];
    view.append(skeletons(1));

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

    const back = el("a", { href: `${info.path}/${slug}` }, "Back to details");
    setMeta(`Reading ${product.title}`, product.short_description, { index: false });
    if (!chapters.length) {
      view.replaceChildren(el("p", {}, back), stateBox("There is nothing to read here yet.", { iconName: "book" }));
      return;
    }
    track(category === "novel" ? "novel_reader_view" : "script_reader_view", { product_id: product.id, category });

    const prefs = { size: 2, theme: "light", ...readStore(PREFS_KEY, {}) };
    let saved = readStore(progressKey(product.id), null);
    let requested = null;
    try {
      requested = JSON.parse(sessionStorage.getItem("pp_open_chapter"));
      sessionStorage.removeItem("pp_open_chapter");
    } catch { /* ignore */ }

    const startId = requested?.productId === product.id ? requested.chapterId : saved?.chapterId;
    let index = Math.max(0, chapters.findIndex((c) => c.id === startId));
    let chapter = null;
    let ready = false;
    let loadNumber = 0;

    const content = el("article", { class: "reader-content" });
    const heading = el("h2", {});
    const select = el("select", { class: "input", "aria-label": "Chapter" },
      chapters.map((c, i) => el("option", { value: String(i) }, `${c.chapter_number}. ${c.title}`)));
    const progress = el("progress", { max: "100", value: "0", "aria-label": "Reading progress" });
    const smaller = el("button", { class: "btn btn-icon", type: "button", "aria-label": "Smaller text" }, "A−");
    const larger = el("button", { class: "btn btn-icon", type: "button", "aria-label": "Larger text" }, "A+");
    const themeToggle = el("button", { class: "btn", type: "button" });
    const restart = el("button", { class: "btn", type: "button" }, "Restart");
    const copy = category === "script" ? el("button", { class: "btn", type: "button" }, icon("copy"), "Copy") : null;
    const previous = el("button", { class: "btn", type: "button" }, icon("left"), "Previous");
    const next = el("button", { class: "btn btn-primary", type: "button" }, "Next", icon("right"));
    const reader = el("div", { class: "reader" },
      el("p", {}, back),
      el("h1", {}, product.title),
      el("div", { class: "reader-bar" }, select),
      el("div", { class: "reader-bar" }, smaller, larger, themeToggle, restart, copy),
      progress, heading, content,
      el("div", { class: "reader-nav" }, previous, next));
    view.replaceChildren(reader);

    const applyPrefs = () => {
      content.dataset.size = prefs.size;
      reader.dataset.readerTheme = prefs.theme;
      themeToggle.replaceChildren(icon(prefs.theme === "light" ? "moon" : "sun"), prefs.theme === "light" ? "Dark page" : "Light page");
      smaller.disabled = prefs.size <= 0;
      larger.disabled = prefs.size >= 5;
      writeStore(PREFS_KEY, prefs);
    };

    // The position is stored as a paragraph number, so font changes do not lose it.
    const visibleBlock = () => {
      const blocks = [...content.children];
      const found = blocks.findIndex((b) => b.getBoundingClientRect().bottom > 80);
      return found < 0 ? blocks.length - 1 : found;
    };

    const savePosition = () => {
      if (!ready || !chapter) return;
      const box = content.getBoundingClientRect();
      const read = Math.min(1, Math.max(0, (window.innerHeight - box.top) / Math.max(1, box.height)));
      progress.value = Math.round(((index + read) / chapters.length) * 100);
      saved = { chapterId: chapter.id, block: visibleBlock(), updatedAt: chapter.updated_at };
      writeStore(progressKey(product.id), saved);
    };

    async function show({ restore = false, scroll = true } = {}) {
      const mine = ++loadNumber;
      ready = false;
      select.value = String(index);
      previous.disabled = index === 0;
      next.disabled = index === chapters.length - 1;
      heading.textContent = chapters[index].title;
      content.replaceChildren(el("p", {}, "Loading…"));
      try {
        chapter = await getChapter(chapters[index].id);
        if (!chapter) throw new Error("Missing");
      } catch {
        if (mine === loadNumber && isCurrent()) {
          content.replaceChildren(errorBox(() => show()));
        }
        return;
      }
      if (mine !== loadNumber || !isCurrent()) return;

      content.replaceChildren(...(chapter.content_format === "script" ? scriptBlocks(chapter.content) : markdownBlocks(chapter.content)));
      // Do not restore an old position if the chapter text has changed since.
      const samePlace = restore && saved?.chapterId === chapter.id && saved.updatedAt === chapter.updated_at;
      if (samePlace && saved.block > 0) content.children[saved.block]?.scrollIntoView();
      else if (scroll) window.scrollTo(0, 0);
      ready = true;
      savePosition();
    }

    const go = (newIndex) => { index = newIndex; show(); };
    previous.addEventListener("click", () => go(index - 1));
    next.addEventListener("click", () => go(index + 1));
    select.addEventListener("change", () => go(Number(select.value)));
    restart.addEventListener("click", () => go(0));
    smaller.addEventListener("click", () => resize(-1));
    larger.addEventListener("click", () => resize(1));
    themeToggle.addEventListener("click", () => { prefs.theme = prefs.theme === "light" ? "dark" : "light"; applyPrefs(); });
    copy?.addEventListener("click", async () => {
      if (!ready) return;
      try {
        await navigator.clipboard.writeText(`${chapter.title}\n\n${chapter.content}`);
        toast("Script section copied.");
      } catch {
        toast("Copy failed. Please select the text and copy it.");
      }
    });

    function resize(step) {
      const block = content.children[visibleBlock()];
      prefs.size = Math.min(5, Math.max(0, prefs.size + step));
      applyPrefs();
      if (block && content.getBoundingClientRect().top < 0) block.scrollIntoView();
    }

    let timer;
    const onScroll = () => { clearTimeout(timer); timer = setTimeout(savePosition, 200); };
    window.addEventListener("scroll", onScroll, { passive: true });
    applyPrefs();
    show({ restore: true, scroll: false });

    return () => { clearTimeout(timer); window.removeEventListener("scroll", onScroll); };
  };
}
