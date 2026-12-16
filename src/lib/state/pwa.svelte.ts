// Install prompt, service-worker updates and offline deck caching.
import { CARDS } from '../data/cards';
import { faceUrl, type DeckId } from '../data/decks';

const DECK_CACHE = 'arcana-decks';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Web Install API; with no arguments it installs the current page's app. */
type InstallNavigator = Navigator & { install?: () => Promise<unknown> };

export type InstallResult = 'installed' | 'dismissed' | 'failed';

class Pwa {
  /** the browser can show its install dialog from a button */
  canInstall = $state(false);
  installed = $state(false);
  isIos = false;
  needRefresh = $state(false);
  offlineReady = $state(false);
  supported = typeof caches !== 'undefined' && 'serviceWorker' in navigator;
  /** deck id → number of cached faces */
  cached = $state<Record<string, number>>({});
  downloading = $state<{ deck: DeckId; done: number; total: number } | null>(null);

  private deferred: BeforeInstallPromptEvent | null = null;
  private webInstall = false;
  private applyUpdate: ((reload?: boolean) => Promise<void>) | null = null;

  init() {
    const standalone = matchMedia('(display-mode: standalone)');
    this.installed = standalone.matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    // an installed desktop app can move between its own window and a browser tab
    standalone.addEventListener('change', (e) => {
      if (e.matches) this.installed = true;
    });
    // iPadOS calls itself a Mac, but no Mac has a touch screen
    const iPad = /macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
    this.isIos = (iPad || /iphone|ipad|ipod/i.test(navigator.userAgent)) && !/crios|fxios/i.test(navigator.userAgent);
    // the API only works in a top-level page
    this.webInstall = typeof (navigator as InstallNavigator).install === 'function' && window.top === window;
    this.canInstall = this.webInstall;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferred = e as BeforeInstallPromptEvent;
      this.canInstall = true;
    });
    window.addEventListener('appinstalled', () => {
      this.installed = true;
      this.canInstall = false;
      this.deferred = null;
    });
  }

  setUpdater(fn: (reload?: boolean) => Promise<void>) {
    this.applyUpdate = fn;
  }

  async update() {
    await this.applyUpdate?.(true);
  }

  /**
   * Show the browser's install dialog. Call it straight from a tap: both routes need one.
   * Prefers the Web Install API, then the stored beforeinstallprompt event.
   */
  async install(): Promise<InstallResult> {
    if (this.webInstall) {
      try {
        // also resolves when the app was already installed and the browser opened it
        await (navigator as InstallNavigator).install!();
        this.installed = true;
        return 'installed';
      } catch (err) {
        // AbortError: the user closed the dialog, so they may try again
        if (err instanceof DOMException && err.name === 'AbortError') return 'dismissed';
        console.warn('navigator.install() failed', err);
        this.webInstall = false;
        this.canInstall = !!this.deferred;
        // the failed call may have used up the tap; if so, the next one takes the older route
        if (!this.deferred || !navigator.userActivation?.isActive) return 'failed';
      }
    }
    const prompt = this.deferred;
    if (!prompt) return 'failed';
    // an event can prompt only once; the browser sends a new one if it can ask again
    this.deferred = null;
    this.canInstall = false;
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome !== 'accepted') return 'dismissed';
      this.installed = true;
      return 'installed';
    } catch (err) {
      console.warn('install prompt failed', err);
      return 'failed';
    }
  }

  /** photo decks only; drawn decks need no download */
  private urls(deck: DeckId) {
    return CARDS.map((c) => new URL(faceUrl(deck, c.id), location.href).href);
  }

  async countCached(deck: DeckId) {
    if (!this.supported) return 0;
    try {
      const cache = await caches.open(DECK_CACHE);
      const keys = new Set((await cache.keys()).map((r) => r.url));
      const n = this.urls(deck).filter((u) => keys.has(u)).length;
      this.cached = { ...this.cached, [deck]: n };
      return n;
    } catch {
      return 0;
    }
  }

  /** Fetch every face of a deck into the offline cache. */
  async cacheDeck(deck: DeckId) {
    if (!this.supported || this.downloading) return;
    const cache = await caches.open(DECK_CACHE);
    const have = new Set((await cache.keys()).map((r) => r.url));
    const todo = this.urls(deck).filter((u) => !have.has(u));
    const total = CARDS.length;
    let done = total - todo.length;
    this.downloading = { deck, done, total };
    let failed = 0;
    const worker = async () => {
      while (todo.length) {
        const url = todo.shift()!;
        try {
          const res = await fetch(url);
          if (res.ok) await cache.put(url, res);
          else failed++;
        } catch {
          failed++;
        }
        this.downloading = { deck, done: ++done, total };
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    this.downloading = null;
    await this.countCached(deck);
    return failed;
  }
}

export const pwa = new Pwa();
