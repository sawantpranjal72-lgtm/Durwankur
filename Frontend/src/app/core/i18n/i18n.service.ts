import { Injectable, signal, PLATFORM_ID, Inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface LangOption {
  code: string;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LANGS: LangOption[] = [
  { code: 'en', label: 'English',   nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi',     nativeLabel: 'हिंदी' },
  { code: 'mr', label: 'Marathi',   nativeLabel: 'मराठी' },
  { code: 'gu', label: 'Gujarati',  nativeLabel: 'ગુજરાતી' },
  { code: 'bn', label: 'Bengali',   nativeLabel: 'বাংলা' },
  { code: 'ta', label: 'Tamil',     nativeLabel: 'தமிழ்' },
  { code: 'te', label: 'Telugu',    nativeLabel: 'తెలుగు' },
  { code: 'kn', label: 'Kannada',   nativeLabel: 'ಕನ್ನಡ' },
  { code: 'pa', label: 'Punjabi',   nativeLabel: 'ਪੰਜਾਬੀ' },
  { code: 'ur', label: 'Urdu',      nativeLabel: 'اردو' },
];

/**
 * Google Translate integration service.
 * Uses the GT widget injected in index.html.
 * Works with 10+ Indian languages — no backend changes needed.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly currentLang = signal<string>('en');
  readonly langs = SUPPORTED_LANGS;

  constructor(@Inject(PLATFORM_ID) private platformId: object) {}

  /** Trigger Google Translate to switch to the given language code */
  setLang(code: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.currentLang.set(code);

    if (code === 'en') {
      // Reset to original English
      this.resetToEnglish();
      return;
    }

    // Try using Google Translate select element
    const tryTranslate = (attempts = 0) => {
      const select = document.querySelector<HTMLSelectElement>('.goog-te-combo');
      if (select) {
        select.value = code;
        select.dispatchEvent(new Event('change'));
        return;
      }
      // Widget not ready yet — retry up to 10 times
      if (attempts < 10) {
        setTimeout(() => tryTranslate(attempts + 1), 300);
      }
    };

    tryTranslate();
  }

  private resetToEnglish(): void {
    // Google Translate cookie reset
    if (typeof document !== 'undefined') {
      // Remove the translation cookie
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/';
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + location.hostname;
      // Reload to restore original English
      location.reload();
    }
  }

  getLangLabel(code: string): string {
    return SUPPORTED_LANGS.find(l => l.code === code)?.nativeLabel || code;
  }
}
