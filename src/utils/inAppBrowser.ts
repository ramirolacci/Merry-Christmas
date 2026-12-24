/**
 * Detects restricted in-app WebViews (Instagram, Facebook, TikTok, etc.)
 * where standard `<a download>` links using blob:/data: URLs are silently blocked.
 */
const IN_APP_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: 'Instagram', regex: /Instagram/i },
  { name: 'TikTok', regex: /TikTok|BytedanceWebview|musical_ly/i },
  { name: 'Facebook', regex: /FBAN|FBAV|FB_IAB/i },
  { name: 'Snapchat', regex: /Snapchat/i },
  { name: 'LinkedIn', regex: /LinkedInApp/i },
];

export function getInAppBrowserName(userAgent?: string): string | null {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (!ua) return null;
  for (const entry of IN_APP_PATTERNS) {
    if (entry.regex.test(ua)) return entry.name;
  }
  return null;
}

export function isInAppBrowser(userAgent?: string): boolean {
  return getInAppBrowserName(userAgent) !== null;
}

export function isAndroidDevice(userAgent?: string): boolean {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  return /Android/i.test(ua);
}

/**
 * Builds an Android `intent://` URL that bounces the user out of Instagram/Facebook WebView
 * directly into Chrome (or their default external browser).
 */
export function getAndroidExternalBrowserUrl(href?: string): string | null {
  const url = href ?? (typeof window !== 'undefined' ? window.location.href : '');
  if (!url || !/^https?:\/\//i.test(url)) return null;
  const scheme = url.startsWith('https://') ? 'https' : 'http';
  const stripped = url.replace(/^https?:\/\//i, '');
  return `intent://${stripped}#Intent;scheme=${scheme};action=android.intent.action.VIEW;end`;
}
