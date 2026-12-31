// SAMPLE DATA for preview mode only. Never loaded once real Supabase keys are set.
// Safe to delete this file after the backend is connected and verified.
const day = (n) => new Date(Date.UTC(2026, 0, n)).toISOString();

function product(n, category, title, extra = {}) {
  return {
    id: `sample-${n}`,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    category,
    title,
    short_description: "Sample item used to check the layout before the database is connected.",
    full_description: "This is sample text.\n\nReal descriptions will come from the Admin Dashboard.",
    thumbnail_path: null,
    cover_image_path: null,
    genre: null,
    completion_status: null,
    published_at: day(n),
    has_download: true,
    chapter_count: 0,
    ...extra,
  };
}

export const products = [
  product(6, "script", "Sample Script Coming Soon", { genre: "Sample genre", completion_status: "coming_soon", has_download: false }),
  product(5, "script", "Sample Script", { genre: "Sample genre", completion_status: "completed", chapter_count: 2 }),
  product(4, "novel", "Sample Novel", { genre: "Sample genre", completion_status: "ongoing", chapter_count: 2 }),
  product(3, "graphic_template", "Sample Graphic Template"),
  product(2, "web_template", "Sample Web Template Two"),
  product(1, "web_template", "Sample Web Template One"),
];

const chapter = (id, productId, number, title, content, format) => ({
  id, product_id: productId, chapter_number: number, title, content, content_format: format, updated_at: day(1),
});

const paragraphs = Array.from({ length: 12 }, (_, i) =>
  `Sample paragraph ${i + 1}. It has **bold** and *italic* words so you can check the formatting, the font-size buttons and the saved reading position.`,
).join("\n\n");

export const chapters = [
  chapter("c1", "sample-4", 1, "Sample chapter one", `## A sample heading\n\n${paragraphs}`, "markdown"),
  chapter("c2", "sample-4", 2, "Sample chapter two", paragraphs, "markdown"),
  chapter("s1", "sample-5", 1, "Sample scene one", "INT. SAMPLE ROOM - DAY\n\nA sample action line.\n\nFIRST VOICE\n(quietly)\nThis is sample dialogue.\nThe line break is kept.\n\nSECOND VOICE\nA sample reply.", "script"),
  chapter("s2", "sample-5", 2, "Sample scene two", "EXT. SAMPLE STREET - NIGHT\n\nAnother sample action line.", "script"),
];

export const home = {
  hero: {
    headline: "Stories and templates, free to use",
    description: "Sample hero text. The headline, description and background image will be edited from the Admin Dashboard.",
    background_image_path: null,
  },
  categories: [
    ["novel", "Novels"], ["script", "Scripts"], ["web_template", "Web Templates"], ["graphic_template", "Graphic Templates"],
  ].map(([category, display_title]) => ({ category, display_title, short_description: `Sample description for ${display_title}.`, image_path: null })),
};

export const reviews = [
  { display_name: null, rating: 5, review_text: "Sample review, shown only in preview mode." },
];

export const settings = {
  website_description: "A free digital marketplace for web templates, graphic templates, novels and scripts.",
  copyright_text: `© ${new Date().getFullYear()} PIXELPRESS`,
  support_email: null,
  public_url: null,
  // Draft that matches what this website actually does. Review it before launch.
  privacy_policy: `## Draft for review
This policy describes what the PIXELPRESS website does. Please have the owner review it before launch.

## Reviews
When you submit a review we receive your star rating and review text. Reviews are checked before they are shown.

## Contact messages
When you use the contact form we receive your name, email address, subject and message, so we can respond.

## Anonymous usage data
We record events such as page views, product views and cart additions with a random identifier stored in your browser. We do not ask for your name and do not store your IP address in these records.

## Stored in your browser
Your cart, theme, reading progress, reader settings and anonymous identifier are kept in your browser's local storage. They do not sync between devices. Clearing your browser data removes them.

## Services we use
The site's data is hosted with Supabase, the website is hosted with Vercel, and fonts are loaded from Google Fonts. These providers may process technical request data.

## Questions
Use the Contact page for privacy questions.`,
};

function samplePdf(text) {
  const stream = `BT /F1 18 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
    `<</Length ${stream.length}>>stream\n${stream}\nendstream`,
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj${body}endobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  pdf += `trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export function download(productId) {
  const item = products.find((p) => p.id === productId);
  if (!item || !item.has_download) throw Object.assign(new Error("Unavailable"), { status: 404 });
  const isWeb = item.category === "web_template";
  const blob = isWeb
    ? new Blob([`<!doctype html><title>${item.title}</title><h1>${item.title}</h1>`], { type: "text/html" })
    : samplePdf(item.title);
  return { url: URL.createObjectURL(blob), filename: `${item.slug}.${isWeb ? "html" : "pdf"}` };
}
