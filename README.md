# PIXELPRESS public website

Plain HTML, CSS and JavaScript. No build step and no packages. The Admin Dashboard is a separate project.

## Publish on Vercel
1. Unzip, then upload the **contents** of the `pixelpress-website` folder to a new GitHub repository, keeping the folders.
2. In Vercel: Add New > Project > import the repository.
3. Framework preset: **Other**. Leave the build command and output directory empty. Deploy.

Opening `index.html` directly from your phone or computer will not work; the site needs a web server.

## Preview mode
Until real keys are set, the site shows sample content and a banner. Reviews and messages are checked but not saved.

## Connecting Supabase (later)
1. In `js/config.js` set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the public key only).
2. In Vercel > Settings > Environment Variables add `SUPABASE_URL` and `SUPABASE_ANON_KEY` (used by the sitemap).
3. After testing, `js/preview-data.js` can be deleted.

Never put the `service_role` key anywhere in this project.

## Routes
| Route | Page |
|---|---|
| `/` | Home |
| `/web-templates`, `/graphic-templates`, `/novels`, `/scripts` | Catalogues |
| `/novels/{slug}`, `/scripts/{slug}` | Details |
| `/novels/{slug}/read`, `/scripts/{slug}/read` | Reader |
| `/cart`, `/share`, `/privacy-policy`, `/contact` | Cart and utility pages |
| anything else | Not found |

`vercel.json` sends every route to `index.html`, so direct links and refresh work.

## Folders
- `index.html` the only HTML file
- `css/` design tokens, layout, components, pages, reader
- `js/` app, router, shell, data access, one file per page in `js/pages/`
- `api/sitemap.js` creates `/sitemap.xml`
- `assets/images/` image assets
- `docs/` backend contract and test report

## Social share preview
In `index.html`, replace `YOUR-SITE.vercel.app` (in the share preview lines) with your real address, then commit.
Without this, WhatsApp, Facebook and other apps cannot show the image above the link.
Apps remember old previews for a while, so test with a fresh link such as `/?v=2`.

## Images to supply
- `assets/images/share-preview.png`: 1200 x 630 image with your logo, shown when the site is shared.
- `assets/images/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` (180 x 180): browser and phone icons.
- `assets/images/pixelpress-logo.png`: replace the placeholder with your logo (square, same file name).
- Hero image, four category images and product covers are uploaded later through the Admin Dashboard.

## Before launch
- Review the privacy policy (the preview text is a draft) and publish it in website settings.
- Add the sitemap line to `robots.txt` once you have a domain.

## Operations
- Rollback: in Vercel > Deployments, choose an earlier deployment and promote it.
- Domain: add it in Vercel > Settings > Domains, then set `public_url` in website settings.
- Backups, storage quotas and error monitoring are handled at the Supabase and Vercel level; set them up with the backend.
