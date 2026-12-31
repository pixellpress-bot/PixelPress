# Backend contract expected by the public website

The website calls Supabase only from `js/api.js`. Build the backend (and the Admin Dashboard) to match this.
If the existing Supabase project already uses different names, change `js/api.js`, not the data.

## Choices made where the specification left them open

| Topic | Choice |
|---|---|
| Card data | View `public_products` (published rows only, no file paths) |
| Homepage | Two tables: `homepage_hero` and `homepage_categories` |
| Public images | Public bucket `pixelpress-public-assets` |
| Review form | Rating and text only (no name field) |
| Contact form | Subject is optional |
| Story content format | `markdown` (headings, **bold**, *italic*) or `script` |

## Public reads (anon key, protected by RLS and column grants)

| Source | Columns | Filter |
|---|---|---|
| `public_products` | id, slug, category, title, short_description, full_description, thumbnail_path, cover_image_path, genre, completion_status, published_at, has_download (boolean), chapter_count (published chapters), author_name (optional) | published products only |
| `product_chapters` | id, product_id, chapter_number, title, content, content_format, updated_at | published chapter of a published product |
| `homepage_hero` | headline, description, background_image_path, is_visible | visible |
| `homepage_categories` | category, display_title, short_description, image_path, is_visible, sort_order | visible |
| `reviews` | display_name, rating, review_text, moderation_status, is_featured, display_order | approved and featured |
| `website_settings` | setting_key, setting_value, visibility | visibility = public |

Settings keys used: `website_description`, `copyright_text`, `public_url`, `support_email`, `seo_description`, `privacy_policy` (each a JSON string).

## Edge Functions (POST, JSON)

| Function | Request | Success response |
|---|---|---|
| `submit-review` | `{ rating, review_text }` (text up to 500) | any 2xx |
| `submit-contact` | `{ sender_name, sender_email, subject, message }` (80 / 120 / 120 / 2000) | any 2xx |
| `track-event` | `{ event_name, anonymous_session_id, page_path, referrer_domain, device_category, product_id?, category? }` | any 2xx |
| `get-download-url` | `{ product_id }` | `{ url, filename }` |

Errors: 429 for rate limits, 403 or 404 for an unavailable download. No internal details in the body.

Event names sent by the browser: `page_view`, `product_view`, `novel_reader_view`, `script_reader_view`, `add_to_cart`, `download_attempt`.
`download_url_issued` must be recorded by `get-download-url` itself.

`get-download-url` must create the signed URL with the download filename option, so the browser saves the file instead of opening it.

All functions must allow CORS from the website's domain and re-validate everything on the server.

## Owner changes to the original specification (apply to the Admin Dashboard too)
- Colours: blue and white in the light theme, dark blue in the dark theme (replaces #242B35 and white-only text).
- Secondary font: Fredoka.
- Share, Privacy Policy and Contact are in the sidebar and mobile drawer.
