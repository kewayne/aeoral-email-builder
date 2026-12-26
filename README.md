# Aeoral Email Builder

Self-hosted, Unlayer-compatible visual email builder with MJML compiler, drop-in `embed.js` SDK, and Cloudflare R2 CDN asset storage.

## Architecture

- **Editor & Embed Host:** `https://editor.aeoral.com` (Next.js 15 + React 19 + `@dnd-kit/core`)
- **Asset CDN Bucket:** Cloudflare R2 bucket `aeoral-email-cdn` served via `https://cdn.editor.aeoral.com` (with local `/public/assets/` fallback when R2 S3 keys are not configured)
- **Email Compiler:** `POST /api/compile` (Unlayer JSON → MJML → email-safe HTML)

## Quick Embed (Just Like Unlayer)

```html
<div id="editor-container" style="height: 720px;"></div>
<script src="https://editor.aeoral.com/embed.js"></script>
<script>
  unlayer.init({
    id: 'editor-container',
    projectId: 1,
    displayMode: 'email',
    mergeTags: {
      customer_name: { name: 'Customer Name', value: '{{customer_name}}' },
      tracking_number: { name: 'Tracking Number', value: '{{tracking_number}}' }
    }
  });

  // Load existing Unlayer design JSON
  // unlayer.loadDesign(savedJson);

  // Export MJML-compiled HTML + design JSON
  // unlayer.exportHtml(({ design, html }) => console.log(design, html));
</script>
```

## CDN Bucket Setup (`aeoral-email-cdn` / `cdn.editor.aeoral.com`)

1. Cloudflare R2 bucket: `aeoral-email-cdn` (location: `WNAM`, standard storage).
2. Custom domain: `https://cdn.editor.aeoral.com` bound directly to `aeoral-email-cdn` in Cloudflare R2.
3. Configure `.env` (never commit `.env` to Git):
   - `R2_ACCOUNT_ID`, `R2_BUCKET=aeoral-email-cdn`, `R2_PUBLIC_URL=https://cdn.editor.aeoral.com`
   - Create a scoped R2 API Token (Object Read & Write on `aeoral-email-cdn` only) and set `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`.

## Security Controls

- **SSRF Protection (`/api/assets/mirror`):** Resolves DNS and blocks all private, loopback, link-local, CGNAT, and reserved IPv4/IPv6 ranges (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `fc00::/7`, `fe80::/10`), disables redirects, and enforces a 5 MB max size.
- **Malware & Stored-XSS Prevention (`/api/assets/upload` & `mirror`):** Validates uploaded files strictly by magic bytes (`PNG`, `JPEG`, `GIF`, `WEBP` only). SVG, HTML, JS, and executables are rejected.
- **Editor & Email XSS Protection:**
  - Client preview sanitizes HTML via `DOMPurify` (forbids `<script>`, `<iframe>`, `<object>`, `<embed>`, and inline event handlers).
  - Compiled HTML preview iframe uses `sandbox=""`.
  - Server compiler sanitizes `html` and `custom#*` blocks via `sanitize-html`.
- **Rate Limiting & Headers:** Per-IP sliding-window rate limits on `/api/compile`, `/api/assets/upload`, and `/api/assets/mirror`, plus `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **No Secrets in Git:** `.env` and `.env.local` are excluded in `.gitignore`.
