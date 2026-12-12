import {
  aspectRatio,
  discordMessageUrl,
  mediaSrc,
  type FeedDocument,
  type FeedEntry,
  type FeedMedia,
} from '../lib/feed';

const BATCH_SIZE = 8;
const TILTS = [-2.2, 1.8, -1.2, 2.4, -1.6, 1.4, -2.6, 2.1] as const;

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function buildMedia(entry: FeedEntry, media: FeedMedia): HTMLElement {
  const wrapper = element('div');
  wrapper.style.setProperty('--ratio', aspectRatio(media));

  if (media.kind === 'video') {
    const video = document.createElement('video');
    video.src = mediaSrc(entry, media);
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'metadata';
    if (media.poster) video.poster = media.poster;
    wrapper.append(video);

    const play = element('span', 'shot__play');
    play.innerHTML =
      '<svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    wrapper.append(play);

    video.addEventListener('mouseenter', () => {
      void video.play().catch(() => undefined);
    });
    video.addEventListener('mouseleave', () => {
      video.pause();
      video.currentTime = 0;
    });
  } else {
    const image = element('img');
    image.src = mediaSrc(entry, media);
    image.alt = entry.title || entry.caption || `Screenshot shared by ${entry.author.name}`;
    image.loading = 'lazy';
    image.decoding = 'async';
    wrapper.append(image);
  }

  return wrapper;
}

interface Lightbox {
  open(src: string, kind: 'image' | 'video', caption: string): void;
  close(): void;
}

function createLightbox(): Lightbox | null {
  const root = document.getElementById('lightbox');
  const mediaHost = document.getElementById('lightbox-media');
  const caption = document.getElementById('lightbox-caption');
  const closeButton = document.getElementById('lightbox-close');

  if (!root || !mediaHost || !caption) return null;

  let previousFocus: HTMLElement | null = null;

  const close = (): void => {
    root.hidden = true;
    mediaHost.replaceChildren();
    document.body.style.overflow = '';
    previousFocus?.focus();
  };

  const open = (src: string, kind: 'image' | 'video', text: string): void => {
    previousFocus = document.activeElement as HTMLElement | null;
    mediaHost.replaceChildren();

    if (kind === 'video') {
      const video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.loop = true;
      video.playsInline = true;
      mediaHost.append(video);
    } else {
      const image = document.createElement('img');
      image.src = src;
      image.alt = text;
      mediaHost.append(image);
    }

    caption.textContent = text;
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    closeButton?.focus();
  };

  closeButton?.addEventListener('click', close);
  root.addEventListener('click', (event) => {
    if (event.target === root) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !root.hidden) close();
  });

  return { open, close };
}

function buildShot(entry: FeedEntry, media: FeedMedia, index: number, lightbox: Lightbox | null): HTMLElement {
  const shot = element('figure', 'shot reveal');
  shot.style.setProperty('--tilt', `${TILTS[index % TILTS.length]}deg`);

  const button = element('button', 'shot__media');
  button.type = 'button';
  button.setAttribute('aria-label', media.kind === 'video' ? 'Play video' : 'View screenshot');
  button.append(buildMedia(entry, media));

  const text = entry.title || entry.caption || `Shared by ${entry.author.name}`;
  const link = discordMessageUrl(entry);

  button.addEventListener('click', () => {
    if (lightbox) lightbox.open(mediaSrc(entry, media), media.kind, text);
    else window.open(link, '_blank', 'noopener');
  });

  const caption = element('figcaption', 'shot__caption');
  caption.append(document.createTextNode(text));

  const discordLink = element('a');
  discordLink.href = link;
  discordLink.target = '_blank';
  discordLink.rel = 'noopener noreferrer';
  discordLink.textContent = 'Discord';
  caption.append(document.createTextNode(' '), discordLink);

  // Right click copies the message id so it can be given to the bot.
  shot.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    const id = entry.messageId;
    void navigator.clipboard?.writeText(id).catch(() => undefined);
    showToast(`Message id copied: ${id}`);
  });

  shot.append(button, caption);
  return shot;
}

function showToast(message: string): void {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.hidden = false;

  window.clearTimeout(Number(toast.dataset.timer ?? 0));
  const timer = window.setTimeout(() => {
    toast.hidden = true;
  }, 2600);
  toast.dataset.timer = String(timer);
}

function createRevealObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;

  return new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
  );
}

function setStatus(text: string | undefined): void {
  if (!text) return;
  const target = document.getElementById('project-status');
  if (target) target.textContent = text;
}

export async function initFeed(): Promise<void> {
  const grid = document.getElementById('feed-grid');
  const empty = document.getElementById('feed-empty');
  const moreWrapper = document.getElementById('feed-more');
  const moreButton = document.getElementById('feed-more-button') as HTMLButtonElement | null;

  if (!grid) return;

  const lightbox = createLightbox();
  const reveal = createRevealObserver();
  const shots: HTMLElement[] = [];
  let cursor = 0;

  const observe = (node: HTMLElement): void => {
    if (reveal) reveal.observe(node);
    else node.classList.add('is-visible');
  };

  const appendBatch = (): void => {
    const slice = shots.slice(cursor, cursor + BATCH_SIZE);
    for (const shot of slice) {
      grid.append(shot);
      observe(shot);
    }
    cursor += slice.length;

    if (moreWrapper) moreWrapper.hidden = cursor >= shots.length;
  };

  moreButton?.addEventListener('click', appendBatch);

  let feed: FeedDocument;
  try {
    const response = await fetch('/api/feed.json', {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    feed = (await response.json()) as FeedDocument;
  } catch (error) {
    console.error('[feed] could not load feed', error);
    if (empty) {
      empty.hidden = false;
      empty.textContent = 'The feed is unavailable right now. Try again in a moment.';
    }
    return;
  }

  setStatus(feed.status?.text);

  for (const entry of feed.entries) {
    for (const media of entry.media) {
      shots.push(buildShot(entry, media, shots.length, lightbox));
    }
  }

  if (shots.length === 0) {
    if (empty) empty.hidden = false;
    if (moreWrapper) moreWrapper.hidden = true;
    return;
  }

  if (empty) empty.hidden = true;
  appendBatch();
}
