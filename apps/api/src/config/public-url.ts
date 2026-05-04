/**
 * Canonical public web URL for links in e-mails, payment redirects, and contact relay.
 * Prefer PUBLIC_WEB_URL; fall back to PUBLIC_APP_URL (legacy) then localhost.
 */
export function getPublicWebUrl(): string {
  const w = process.env.PUBLIC_WEB_URL?.trim();
  if (w) return w.replace(/\/$/, '');
  const a = process.env.PUBLIC_APP_URL?.trim();
  if (a) return a.replace(/\/$/, '');
  return 'http://localhost:3000';
}
