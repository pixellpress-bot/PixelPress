import { el } from "../utils.js";
import { getSettings, submitContact } from "../api.js";
import { setMeta } from "../shell.js";
import { IS_PREVIEW } from "../config.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function contactPage({ view, isCurrent }) {
  setMeta("Contact & Support", "Send a message to PIXELPRESS support.");

  const fields = [
    { name: "sender_name", label: "Name", max: 80, autocomplete: "name", check: (v) => (v ? "" : "Enter your name.") },
    { name: "sender_email", label: "Email", max: 120, type: "email", autocomplete: "email", check: (v) => (EMAIL.test(v) ? "" : "Enter a valid email address.") },
    { name: "subject", label: "Subject (optional)", max: 120, check: () => "" },
    { name: "message", label: "Message", max: 2000, area: true, check: (v) => (v.length >= 10 ? "" : "Write at least 10 characters.") },
  ].map((field) => {
    const id = `contact-${field.name}`;
    field.input = el(field.area ? "textarea" : "input", { class: "input", id, name: field.name, maxlength: String(field.max), type: field.area ? null : field.type || "text", autocomplete: field.autocomplete, "aria-describedby": `${id}-error` });
    field.error = el("p", { class: "field-error", id: `${id}-error` });
    field.box = el("div", { class: "field" }, el("label", { for: id }, field.label), field.input, field.error);
    return field;
  });

  const honeypot = el("input", { class: "honeypot", name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" });
  const submit = el("button", { class: "btn btn-primary", type: "submit" }, "Send message");
  const result = el("p", { role: "status" });
  const form = el("form", { novalidate: "" }, fields.map((f) => f.box), honeypot, submit);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    let firstInvalid = null;
    const data = {};
    for (const field of fields) {
      const value = field.input.value.trim();
      const problem = field.check(value);
      data[field.name] = value;
      field.error.textContent = problem;
      field.input.setAttribute("aria-invalid", String(Boolean(problem)));
      if (problem) firstInvalid ||= field.input;
    }
    result.textContent = "";
    if (firstInvalid) { firstInvalid.focus(); return; }

    submit.disabled = true;
    submit.textContent = "Sending…";
    try {
      if (!honeypot.value) await submitContact(data);
      form.reset();
      result.textContent = IS_PREVIEW
        ? "Preview mode: your message was checked but NOT sent."
        : "Thank you. Your message has been received.";
    } catch (failure) {
      result.textContent = failure.status === 429
        ? "Too many messages. Please try again later."
        : "Your message was not sent. Please try again.";
    }
    submit.disabled = false;
    submit.textContent = "Send message";
  });

  const support = el("p", {});
  view.append(el("div", { class: "panel narrow" }, el("h1", {}, "Contact & Support"), support, form, result));

  const settings = await getSettings().catch(() => ({}));
  if (isCurrent() && settings.support_email) {
    support.replaceChildren("Support email: ", el("a", { href: `mailto:${settings.support_email}` }, settings.support_email));
  }
}
