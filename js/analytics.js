// Anonymous events. Never blocks the site and never sends names or emails.
import { sendEvent } from "./api.js";
import { readStore, writeStore } from "./utils.js";

const recent = new Map();

function sessionId() {
  let id = readStore("pp_visitor", null);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    writeStore("pp_visitor", id);
  }
  return id;
}

function deviceCategory() {
  if (window.innerWidth < 768) return "mobile";
  return window.innerWidth < 1024 ? "tablet" : "desktop";
}

export function track(eventName, details = {}) {
  const key = `${eventName}:${location.pathname}:${details.product_id || ""}`;
  if (Date.now() - (recent.get(key) || 0) < 30_000) return; // ignore quick repeats
  recent.set(key, Date.now());

  let referrer = null;
  try {
    const host = new URL(document.referrer).hostname;
    if (host !== location.hostname) referrer = host;
  } catch { /* no referrer */ }

  sendEvent({
    event_name: eventName,
    anonymous_session_id: sessionId(),
    page_path: location.pathname,
    referrer_domain: referrer,
    device_category: deviceCategory(),
    ...details,
  }).catch(() => {});
}
