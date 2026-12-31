import { el } from "../utils.js";
import { getSettings } from "../api.js";
import { markdownBlocks, stateBox, errorBox, skeletons } from "../components.js";
import { setMeta } from "../shell.js";
import { render } from "../router.js";

export async function privacyPage({ view, isCurrent }) {
  setMeta("Privacy Policy", "How PIXELPRESS handles information.");
  view.append(skeletons(1));
  try {
    const settings = await getSettings();
    if (!isCurrent()) return;
    view.replaceChildren(el("div", { class: "prose" },
      el("h1", {}, "Privacy Policy"),
      settings.privacy_policy
        ? markdownBlocks(settings.privacy_policy)
        : stateBox("The privacy policy has not been published yet.", { iconName: "shield" })));
  } catch {
    if (isCurrent()) view.replaceChildren(errorBox(() => render()));
  }
}
