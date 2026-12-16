import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';

type ThemePreference = 'system' | 'light' | 'dark';

const THEME_STORAGE_KEY = 'taskflow-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly browserWindow = this.document.defaultView;
  private readonly systemPreference = this.browserWindow?.matchMedia?.(
    '(prefers-color-scheme: dark)',
  );
  private readonly preferenceState = signal<ThemePreference>(this.readPreference());

  readonly preference = this.preferenceState.asReadonly();
  readonly isDark = signal(false);
  readonly preferenceLabel = computed(() => {
    switch (this.preference()) {
      case 'dark':
        return 'Sombre';
      case 'light':
        return 'Clair';
      default:
        return 'Système';
    }
  });

  constructor() {
    this.applyPreference(this.preference());
    this.systemPreference?.addEventListener('change', this.onSystemPreferenceChange);
  }

  cyclePreference(): void {
    const nextPreference: ThemePreference =
      this.preference() === 'system' ? 'light' : this.preference() === 'light' ? 'dark' : 'system';
    this.browserWindow?.localStorage.setItem(THEME_STORAGE_KEY, nextPreference);
    this.preferenceState.set(nextPreference);
    this.applyPreference(nextPreference);
  }

  private readonly onSystemPreferenceChange = (event: MediaQueryListEvent): void => {
    if (this.preference() === 'system') {
      this.isDark.set(event.matches);
    }
  };

  private readPreference(): ThemePreference {
    const savedPreference = this.browserWindow?.localStorage.getItem(THEME_STORAGE_KEY);
    return savedPreference === 'light' || savedPreference === 'dark' ? savedPreference : 'system';
  }

  private applyPreference(preference: ThemePreference): void {
    if (preference === 'system') {
      this.document.documentElement.removeAttribute('data-theme');
      this.isDark.set(this.systemPreference?.matches ?? false);
      return;
    }

    this.document.documentElement.setAttribute('data-theme', preference);
    this.isDark.set(preference === 'dark');
  }
}
