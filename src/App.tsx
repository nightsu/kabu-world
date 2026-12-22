import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { WorldId } from './components/AppHeader';
import { useAudio } from './hooks/useAudio';
import { isDocumentFullscreen, type FullscreenDoc, type FullscreenEl } from './lib/fullscreenGuard';
import { HomeWorld } from './worlds/home/HomeWorld';
import { preloadRobotRiveAssets } from './worlds/robot/RobotRiveActor';

const PicnicWorld = lazy(() => import('./worlds/picnic/PicnicWorld'));
const RobotWorld = lazy(() => import('./worlds/robot/RobotWorld'));
const MusicWorld = lazy(() => import('./worlds/music/MusicWorld'));

function parseWorldHash(hash: string): WorldId {
  const normalized = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (normalized.startsWith('picnic')) return 'picnic';
  if (normalized.startsWith('robot')) return 'robot';
  if (normalized.startsWith('music')) return 'music';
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
    const sync = () => setFullscreen(isDocumentFullscreen(doc));
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as FullscreenDoc;
    const root = document.documentElement as FullscreenEl;
    try {
      if (isDocumentFullscreen(doc)) {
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

  if (world === 'music') {
    return (
      <Suspense fallback={<WorldLoadingCurtain />}>
        <MusicWorld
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
