// History-API router: one index.html, real URLs.
let routes = [];
let notFound;
let onChange;
let token = 0;
let cleanup = null;

export function startRouter(table, fallback, afterChange) {
  routes = table;
  notFound = fallback;
  onChange = afterChange;

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || link.target || link.hasAttribute("download") || url.hash) return;
    event.preventDefault();
    navigate(url.pathname);
  });

  window.addEventListener("popstate", () => render());
  return render(true);
}

export function navigate(path) {
  if (path !== location.pathname) history.pushState(null, "", path);
  return render();
}

export async function render(first = false) {
  const current = ++token;
  cleanup?.();
  cleanup = null;

  const path = location.pathname.replace(/\/+$/, "") || "/";
  let match = null;
  let page = notFound;
  for (const [pattern, handler] of routes) {
    match = path.match(pattern);
    if (match) { page = handler; break; }
  }

  const view = document.createElement("div");
  const main = document.getElementById("main");
  onChange(path);
  main.replaceChildren(view);
  if (!first) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }

  // A page may return a cleanup function. Stale pages are cleaned up at once.
  const isCurrent = () => current === token;
  const dispose = await page({ view, params: match?.slice(1) || [], path, isCurrent });
  if (typeof dispose === "function") {
    if (isCurrent()) cleanup = dispose;
    else dispose();
  }
}
