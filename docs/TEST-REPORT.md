# Test report

Automated tests in Chromium, using a local server with the same headers and fallback as `vercel.json`.

## Passed
- All routes load directly at 320, 360, 768, 1024 and 1440 px with no horizontal overflow
- Footer only on Home; category order; Light default; theme persists
- Mobile drawer opens and closes with Escape; desktop sidebar and category counts
- Template card shows only Add to Cart; Coming Soon cannot be read or added
- Search: title only, current category only, clear restores newest first
- Cart persists; single and sequential downloads (no ZIP); items stay; empty state
- Reader: font size, page theme and position persist; no Copy for novels; script Copy keeps line breaks
- Review and contact validation; Copy Link
- With a **simulated** Supabase: request paths, empty state text, no sample data, retry state when offline
- No JavaScript or Content Security Policy errors

## Not tested yet
- A real Supabase project: RLS, Storage, signed downloads, rate limits, pending moderation
- A real Vercel deployment, including `/sitemap.xml`
- Firefox, Safari, iOS and real Android phones; screen readers; performance measurements

## Known limitations
- Social previews for individual novels and scripts use page scripts; some apps only read the static tags.
- Unknown addresses show the Not Found page but return HTTP 200.
- No error monitoring service is connected.
- Website name and logo are fixed in the code; SEO title and feature visibility settings are not used yet.
- Web and graphic templates have no separate detail page (optional in the specification).
- Product tags are not shown.
