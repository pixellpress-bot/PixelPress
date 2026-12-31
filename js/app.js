// Entry point: builds the shell, then starts client-side routing.
import { IS_PREVIEW } from "./config.js";
import { buildShell, onRouteChange, loadCounts } from "./shell.js";
import { startRouter } from "./router.js";
import { track } from "./analytics.js";
import { homePage } from "./pages/home.js";
import { cataloguePage } from "./pages/catalogue.js";
import { productPage } from "./pages/product.js";
import { readerPage } from "./pages/reader.js";
import { cartPage } from "./pages/cart.js";
import { sharePage } from "./pages/share.js";
import { privacyPage } from "./pages/privacy.js";
import { contactPage } from "./pages/contact.js";
import { notFoundPage } from "./pages/not-found.js";

const routes = [
  [/^\/$/, homePage],
  [/^\/web-templates$/, cataloguePage("web_template")],
  [/^\/graphic-templates$/, cataloguePage("graphic_template")],
  [/^\/novels$/, cataloguePage("novel")],
  [/^\/scripts$/, cataloguePage("script")],
  [/^\/cart$/, cartPage],
  [/^\/share$/, sharePage],
  [/^\/privacy-policy$/, privacyPage],
  [/^\/contact$/, contactPage],
  [/^\/novels\/([a-z0-9-]+)$/, productPage("novel")],
  [/^\/novels\/([a-z0-9-]+)\/read$/, readerPage("novel")],
  [/^\/scripts\/([a-z0-9-]+)$/, productPage("script")],
  [/^\/scripts\/([a-z0-9-]+)\/read$/, readerPage("script")],
];

const splash = document.getElementById("splash");

function showPreviewBanner() {
  const banner = document.getElementById("preview-banner");
  banner.textContent = "Preview mode: sample content. Reviews and messages are not saved until the database is connected.";
  banner.hidden = false;
}

try {
  buildShell();
  if (IS_PREVIEW) showPreviewBanner();
  startRouter(routes, notFoundPage, (path) => {
    onRouteChange(path);
    loadCounts();
    track("page_view");
  });
  splash.remove(); // pages show their own light loading states
} catch (error) {
  console.error(error);
  document.getElementById("splash-message").textContent = "PIXELPRESS could not start.";
  const retry = document.getElementById("splash-retry");
  retry.hidden = false;
  retry.onclick = () => location.reload();
}
