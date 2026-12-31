import { el, CATEGORIES } from "../utils.js";
import { icon } from "../icons.js";
import { getProducts } from "../api.js";
import { productCard, stateBox, errorBox, skeletons } from "../components.js";
import { setMeta } from "../shell.js";
import { render } from "../router.js";

const PAGE_SIZE = 24;
const tidy = (text) => text.trim().replace(/\s+/g, " ").replace(/[’‘]/g, "'").toLocaleLowerCase();

export function cataloguePage(category) {
  return async ({ view, isCurrent }) => {
    const info = CATEGORIES[category];
    setMeta(info.label, `Browse free ${info.label.toLowerCase()} on PIXELPRESS.`);

    const input = el("input", { class: "input", type: "search", placeholder: `Search ${info.label}`, "aria-label": `Search ${info.label} by title`, hidden: true });
    const toggle = el("button", { class: "btn btn-icon", type: "button", "aria-label": "Open search", "aria-expanded": "false" }, icon("search"));
    const clear = el("button", { class: "btn btn-ghost btn-icon", type: "button", "aria-label": "Clear search", hidden: true }, icon("close"));
    const results = el("div", {}, skeletons());
    view.append(el("div", { class: "search", role: "search" }, toggle, input, clear),
      el("h1", { class: "page-head" }, info.label), results);

    let all = [];
    let shown = PAGE_SIZE;

    const draw = () => {
      const query = tidy(input.value);
      const list = query ? all.filter((p) => tidy(p.title).includes(query)) : all;
      if (!all.length) results.replaceChildren(stateBox("Nothing has been published here yet."));
      else if (!list.length) results.replaceChildren(stateBox("No titles match your search.", { iconName: "search" }));
      else {
        results.replaceChildren(el("div", { class: "grid" }, list.slice(0, shown).map(productCard)));
        if (list.length > shown) {
          results.append(el("div", { class: "load-more" },
            el("button", { class: "btn", type: "button", onclick: () => { shown += PAGE_SIZE; draw(); } }, "Load more")));
        }
      }
    };

    const setSearch = (open) => {
      input.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close search" : "Open search");
      if (open) input.focus();
      else { input.value = ""; clear.hidden = true; shown = PAGE_SIZE; draw(); }
    };

    toggle.addEventListener("click", () => setSearch(input.hidden));
    input.addEventListener("keydown", (event) => { if (event.key === "Escape") setSearch(false); });
    input.addEventListener("input", () => { clear.hidden = !input.value; shown = PAGE_SIZE; draw(); });
    clear.addEventListener("click", () => { input.value = ""; clear.hidden = true; shown = PAGE_SIZE; draw(); input.focus(); });

    try {
      const products = await getProducts();
      if (!isCurrent()) return;
      all = products.filter((p) => p.category === category)
        .sort((a, b) => b.published_at.localeCompare(a.published_at));
      draw();
    } catch {
      if (isCurrent()) results.replaceChildren(errorBox(() => render()));
    }
  };
}
