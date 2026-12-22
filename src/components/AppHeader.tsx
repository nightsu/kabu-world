import { Icon, Sprout } from './Illustrations';

export type WorldId = 'home' | 'picnic' | 'robot' | 'music';

interface AppHeaderProps {
  world: WorldId;
  soundEnabled: boolean;
  canFullscreen: boolean;
  fullscreen: boolean;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onGoHome: () => void;
  onReplayHomePrompt?: () => void;
}

export function AppHeader({
  world,
  soundEnabled,
  canFullscreen,
  fullscreen,
  onToggleSound,
  onToggleFullscreen,
  onGoHome,
  onReplayHomePrompt,
}: AppHeaderProps) {
  const isSubWorld = world !== 'home';

  return (
    <header className="site-header">
      {isSubWorld ? (
        <button
          type="button"
          className="brand brand-home-btn brand-home-icon-only"
          onClick={onGoHome}
          aria-label="回到卡布的小世界"
          title="回到卡布的小世界"
        >
          <span className="brand-mark brand-mark-home">
            <Icon name="home" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          className="brand brand-home-btn brand-home-icon-only"
          onClick={onReplayHomePrompt}
          aria-label="再听一遍选择提示"
          title="点一点听卡布提示"
        >
          <span className="brand-mark">
            <Sprout />
          </span>
          <span className="sr-only">卡布的小世界</span>
        </button>
      )}
      <div className="header-actions">
        {canFullscreen && (
          <button
            type="button"
            className="sound-toggle fullscreen-toggle"
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? '退出全屏' : '全屏游玩'}
            aria-pressed={fullscreen}
            title={fullscreen ? '退出全屏' : '全屏游玩'}
          >
            <Icon name={fullscreen ? 'compress' : 'expand'} />
          </button>
        )}
        <button
          type="button"
          className="sound-toggle"
          onClick={onToggleSound}
          aria-label={soundEnabled ? '关闭声音' : '开启声音'}
          aria-pressed={soundEnabled}
        >
          <Icon name={soundEnabled ? 'sound' : 'mute'} />
        </button>
      </div>
    </header>
  );
}
