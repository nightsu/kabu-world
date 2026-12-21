export type FullscreenDoc = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

export type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

/**
 * Explicit opt-in attribute for any container that genuinely needs inner scrolling
 * in non-fullscreen viewports (e.g., narrow phone portrait home menu).
 * Even opted-in containers are locked while Fullscreen API is active on iPad/WebKit,
 * or when their content already fits without scrolling, or when pulling down at scrollTop <= 0.
 */
export const ALLOW_SCROLL_ATTR = 'data-allow-scroll';

export function isDocumentFullscreen(doc: FullscreenDoc = document as FullscreenDoc): boolean {
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

/**
 * Global capture-phase touch lock for the entire application.
 *
 * Why global instead of page-by-page:
 * 1. `touch-action` is NOT an inherited CSS property, so relying on per-component CSS rules
 *    means any newly added page, button, SVG, or Rive `<canvas>` that forgets `touch-action: none`
 *    or sets `touch-action: manipulation` re-exposes iPad Safari's vertical-pan exit-fullscreen gesture.
 * 2. Installing a capture-phase `{ passive: false }` listener on `window` intercepts every `touchmove`
 *    before any child element, Rive canvas, or browser gesture recognizer can claim a downward pan.
 * 3. Do NOT call `preventDefault()` on `touchstart`, because doing so suppresses native `click` synthesis
 *    and breaks tap interactions across all buttons.
 */
export function installGlobalTouchGuard(targetWindow: Window = window): () => void {
  const doc = targetWindow.document as FullscreenDoc;
  let lastTouchY: number | null = null;

  const syncFullscreenAttr = () => {
    if (isDocumentFullscreen(doc)) {
      doc.documentElement.dataset.fullscreen = 'true';
    } else {
      delete doc.documentElement.dataset.fullscreen;
    }
  };

  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    lastTouchY = touch ? touch.clientY : null;
  };

  const onTouchMove = (event: TouchEvent) => {
    if (!event.cancelable) return;

    // Multi-touch pinch/zoom or two-finger pan in the game stage should never scroll/exit fullscreen.
    if (event.touches.length > 1) {
      event.preventDefault();
      return;
    }

    const touch = event.touches[0];
    const currentY = touch ? touch.clientY : null;
    const deltaY = currentY !== null && lastTouchY !== null ? currentY - lastTouchY : 0;
    if (currentY !== null) {
      lastTouchY = currentY;
    }

    // While in Fullscreen API mode, unconditionally block browser pan gestures everywhere
    // so dragging downward on any future page/element can never pull Safari out of fullscreen.
    if (isDocumentFullscreen(doc)) {
      event.preventDefault();
      return;
    }

    // Outside fullscreen, only allow native vertical pan inside an explicitly opted-in scroll container
    // whose content actually overflows AND won't rubber-band past its top/bottom edge.
    const target = event.target;
    const targetEl =
      target && typeof (target as Element).closest === 'function' ? (target as Element) : null;
    const scrollHost = targetEl?.closest<HTMLElement>(`[${ALLOW_SCROLL_ATTR}]`);
    if (scrollHost) {
      const maxScrollTop = scrollHost.scrollHeight - scrollHost.clientHeight;
      if (maxScrollTop > 1) {
        const atTopPullingDown = scrollHost.scrollTop <= 0 && deltaY > 0;
        const atBottomPullingUp = scrollHost.scrollTop >= maxScrollTop - 1 && deltaY < 0;
        if (!atTopPullingDown && !atBottomPullingUp) {
          return;
        }
      }
    }

    event.preventDefault();
  };

  const resetTouch = () => {
    lastTouchY = null;
  };

  syncFullscreenAttr();
  doc.addEventListener('fullscreenchange', syncFullscreenAttr);
  doc.addEventListener('webkitfullscreenchange', syncFullscreenAttr);
  targetWindow.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
  targetWindow.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
  targetWindow.addEventListener('touchend', resetTouch, { capture: true, passive: true });
  targetWindow.addEventListener('touchcancel', resetTouch, { capture: true, passive: true });

  return () => {
    doc.removeEventListener('fullscreenchange', syncFullscreenAttr);
    doc.removeEventListener('webkitfullscreenchange', syncFullscreenAttr);
    targetWindow.removeEventListener('touchstart', onTouchStart, true);
    targetWindow.removeEventListener('touchmove', onTouchMove, true);
    targetWindow.removeEventListener('touchend', resetTouch, true);
    targetWindow.removeEventListener('touchcancel', resetTouch, true);
    delete doc.documentElement.dataset.fullscreen;
  };
}
