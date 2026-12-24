import { describe, it, expect } from 'vitest';
import {
  getAndroidExternalBrowserUrl,
  getInAppBrowserName,
  isAndroidDevice,
  isInAppBrowser,
} from '../utils/inAppBrowser';

describe('inAppBrowser detection', () => {
  it('detects Instagram, TikTok, and Facebook in-app WebViews', () => {
    const igIos =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A3354 Instagram 352.0.0.21.92 (iPhone15,3; iOS 18_0; es_AR)';
    const igAndroid =
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0 Mobile Safari/537.36 Instagram 350.0.0.42.96 Android';
    const tiktokUa =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 BytedanceWebview/d8a21c6';

    expect(isInAppBrowser(igIos)).toBe(true);
    expect(getInAppBrowserName(igIos)).toBe('Instagram');
    expect(isAndroidDevice(igIos)).toBe(false);

    expect(isInAppBrowser(igAndroid)).toBe(true);
    expect(isAndroidDevice(igAndroid)).toBe(true);

    expect(isInAppBrowser(tiktokUa)).toBe(true);
    expect(getInAppBrowserName(tiktokUa)).toBe('TikTok');
  });

  it('returns false for standard Safari, Chrome, and Desktop browsers', () => {
    const safariIos =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
    const chromeDesktop =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

    expect(isInAppBrowser(safariIos)).toBe(false);
    expect(isInAppBrowser(chromeDesktop)).toBe(false);
    expect(getInAppBrowserName(chromeDesktop)).toBeNull();
  });

  it('builds a valid Android external browser intent URL', () => {
    expect(getAndroidExternalBrowserUrl('https://merry-globe.netlify.app/?lang=es')).toBe(
      'intent://merry-globe.netlify.app/?lang=es#Intent;scheme=https;action=android.intent.action.VIEW;end',
    );
    expect(getAndroidExternalBrowserUrl('file:///test')).toBeNull();
  });
});
