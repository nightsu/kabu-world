import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { WorldId } from './components/AppHeader';
import { useAudio } from './hooks/useAudio';
import { HomeWorld } from './worlds/home/HomeWorld';
import { preloadRobotRiveAssets } from './worlds/robot/RobotRiveActor';

const PicnicWorld = lazy(() => import('./worlds/picnic/PicnicWorld'));
const RobotWorld = lazy(() => import('./worlds/robot/RobotWorld'));

type FullscreenDoc = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

function parseWorldHash(hash: string): WorldId {
  const normalized = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (normalized.startsWith('picnic')) return 'picnic';
  if (normalized.startsWith('robot')) return 'robot';
  return 'home';
}

function WorldLoadingCurtain() {
  return (
    <div className="world-loading-curtain" role="status" aria-label="正在进入卡布的小世界">
      <div className="world-loading-dot" />
    </div>
  );
}

export default function App() {
  const audio = useAudio();
  const [world, setWorld] = useState<WorldId>('home');
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  useEffect(() => {
    if (window.location.hash && window.location.hash !== '#/') {
      window.history.replaceState(window.history.state, '', '#/');
    }
    const syncHash = () => setWorld(parseWorldHash(window.location.hash));
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  // Warm the robot Rive actor in the background so it is ready before the child enters the robot world.
  useEffect(() => {
    void preloadRobotRiveAssets().catch(() => undefined);
  }, []);

  useEffect(() => {
    const doc = document as FullscreenDoc;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const supported = Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled) && !standalone;
    setCanFullscreen(supported);
    if (!supported) return;
    const sync = () => setFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  // Prevent accidental swipe-down gestures on iPad Safari from triggering WebKit's
  // vertical-pan exit-fullscreen gesture during taps and drags across the fixed stage.
  useEffect(() => {
    const preventStageOverscroll = (event: TouchEvent) => {
      if (!event.cancelable) return;
      const doc = document as FullscreenDoc;
      const isFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      const target = event.target instanceof Element ? event.target : null;
      const scrollable = target?.closest<HTMLElement>('.home-world-shell');
      if (scrollable) {
        const canScrollVertically = scrollable.scrollHeight > scrollable.clientHeight + 1;
        if (canScrollVertically && !isFullscreen) {
          return;
        }
      }
      event.preventDefault();
    };
    document.addEventListener('touchmove', preventStageOverscroll, { passive: false });
    return () => {
      document.removeEventListener('touchmove', preventStageOverscroll);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as FullscreenDoc;
    const root = document.documentElement as FullscreenEl;
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
      } else {
        await (root.requestFullscreen?.() ?? root.webkitRequestFullscreen?.());
      }
    } catch {
      // Ignore browser fullscreen rejections silently.
    }
  }, []);

  const navigateTo = useCallback((next: WorldId) => {
    const targetHash = next === 'home' ? '#/' : `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setWorld(next);
  }, []);

  if (world === 'picnic') {
    return (
      <Suspense fallback={<WorldLoadingCurtain />}>
        <PicnicWorld
          audio={audio}
          canFullscreen={canFullscreen}
          fullscreen={fullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          onGoHome={() => navigateTo('home')}
        />
      </Suspense>
    );
  }

  if (world === 'robot') {
    return (
      <Suspense fallback={<WorldLoadingCurtain />}>
        <RobotWorld
          audio={audio}
          canFullscreen={canFullscreen}
          fullscreen={fullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          onGoHome={() => navigateTo('home')}
        />
      </Suspense>
    );
  }

  return (
    <HomeWorld
      audio={audio}
      canFullscreen={canFullscreen}
      fullscreen={fullscreen}
      onToggleFullscreen={() => void toggleFullscreen()}
      onChooseWorld={(next) => navigateTo(next)}
    />
  );
}
