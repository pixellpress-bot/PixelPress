// Vercel function for /sitemap.xml. Uses the PUBLIC key only.
// Set SUPABASE_URL and SUPABASE_ANON_KEY in Vercel once the backend exists.
const STATIC = ["/", "/web-templates", "/graphic-templates", "/novels", "/scripts", "/share", "/privacy-policy", "/contact"];

export default async function handler(req, res) {
  const origin = `https://${String(req.headers.host).replace(/[^a-zA-Z0-9.:-]/g, "")}`;
  const paths = [...STATIC];
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } = process.env;

  if (url && key) {
    try {
      const response = await fetch(`${url}/rest/v1/public_products?select=slug,category&category=in.(novel,script)&limit=1000`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      });
      if (response.ok) {
        for (const p of await response.json()) paths.push(`/${p.category}s/${encodeURIComponent(p.slug)}`);
      }
    } catch { /* fall back to the static pages */ }
  }

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "s-maxage=300");
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `<url><loc>${origin}${path}</loc></url>`).join("\n")}
</urlset>`);
}
