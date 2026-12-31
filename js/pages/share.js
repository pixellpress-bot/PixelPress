import { el } from "../utils.js";
import { icon } from "../icons.js";
import { getSettings } from "../api.js";
import { toast } from "../components.js";
import { setMeta } from "../shell.js";

export async function sharePage({ view, isCurrent }) {
  setMeta("Share", "Share PIXELPRESS with others.");
  const settings = await getSettings().catch(() => ({}));
  if (!isCurrent()) return;
  const url = /^https?:\/\//.test(settings.public_url || "") ? settings.public_url : `${location.origin}/`;
  const field = el("input", { class: "input", id: "share-link", readonly: "", value: url });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied.");
    } catch {
      field.select();
      toast("Copy failed. The link is selected so you can copy it.");
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title: "PIXELPRESS", url });
    } catch (error) {
      if (error.name !== "AbortError") copy();
    }
  };

  view.append(el("div", { class: "panel narrow" },
    el("h1", {}, "Share PIXELPRESS"),
    el("div", { class: "field" }, el("label", { for: "share-link" }, "Website link"), field),
    el("div", { class: "button-row" },
      navigator.share && el("button", { class: "btn btn-primary", type: "button", onclick: share }, icon("share"), "Share"),
      el("button", { class: navigator.share ? "btn" : "btn btn-primary", type: "button", onclick: copy }, icon("copy"), "Copy Link"))));
}
