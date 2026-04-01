import { Injectable, Inject, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  isDarkTheme = signal(false);

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      const savedTheme = localStorage.getItem('theme') || 'light';
      this.isDarkTheme.set(savedTheme === 'dark');
      this.applyTheme(savedTheme);
    }
  }

  toggleTheme() {
    const nextTheme = !this.isDarkTheme() ? 'dark' : 'light';
    this.isDarkTheme.set(!this.isDarkTheme());
    
    if (isPlatformBrowser(this.platformId)) {
      this.applyTheme(nextTheme);
      localStorage.setItem('theme', nextTheme);
    }
  }

  private applyTheme(theme: string) {
    document.documentElement.setAttribute('data-bs-theme', theme);
  }
}
