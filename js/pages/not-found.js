import { el } from "../utils.js";
import { stateBox } from "../components.js";
import { setMeta } from "../shell.js";

export function notFoundPage({ view }, catalogue) {
  setMeta("Page not found", "This page is not available.", { index: false });
  view.replaceChildren(
    el("h1", { class: "visually-hidden" }, "Page not found"),
    stateBox("This page could not be found or is no longer available.", {
      iconName: "alert",
      action: el("div", { class: "button-row" },
        el("a", { class: "btn btn-primary", href: "/" }, "Back Home"),
        catalogue && el("a", { class: "btn", href: catalogue.path }, `See ${catalogue.label}`)),
    }));
}
