import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppHeader } from '../../components/AppHeader';
import { Icon } from '../../components/Illustrations';
import { AnimalArt, BasketArt, BlanketArt } from '../../components/SvgArtwork';
import type { AudioController } from '../../hooks/useAudio';
import { KidCharacterArt, PuduRobotArt } from '../robot/RobotArtwork';
import { KidRiveActor } from '../robot/KidRiveActor';
import { RobotRiveActor } from '../robot/RobotRiveActor';
import { HomeMusicCardArt } from '../music/MusicArtwork';

const PARENT_HOLD_MS = 1200;
const PARENT_UNLOCK_WINDOW_MS = 4500;

function GuardedFilingLink({ href, children }: { href: string; children: ReactNode }) {
  const [holding, setHolding] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const holdTimer = useRef(0);
  const expireTimer = useRef(0);

  useEffect(() => {
    return () => {
      if (holdTimer.current) window.clearTimeout(holdTimer.current);
      if (expireTimer.current) window.clearTimeout(expireTimer.current);
    };
  }, []);

  function armUnlockWindow() {
    setUnlocked(true);
    if (expireTimer.current) window.clearTimeout(expireTimer.current);
    expireTimer.current = window.setTimeout(() => {
      expireTimer.current = 0;
      setUnlocked(false);
    }, PARENT_UNLOCK_WINDOW_MS);
  }

  function startHold() {
    if (unlocked) return;
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    setHolding(true);
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = 0;
      setHolding(false);
      armUnlockWindow();
    }, PARENT_HOLD_MS);
  }

  function endHold() {
    if (holdTimer.current) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = 0;
    }
    setHolding(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLAnchorElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.repeat) return;
    if (!unlocked) {
      event.preventDefault();
      startHold();
    }
  }

  function handleKeyUp(event: KeyboardEvent<HTMLAnchorElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      endHold();
    }
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!unlocked) {
      event.preventDefault();
      return;
    }
    setUnlocked(false);
    if (expireTimer.current) {
      window.clearTimeout(expireTimer.current);
      expireTimer.current = 0;
    }
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      draggable={false}
      className={`filing-guarded-link ${holding ? 'is-holding' : ''} ${unlocked ? 'is-unlocked' : ''}`}
      data-parent-unlocked={unlocked ? 'true' : 'false'}
      title="家长请长按 1.2 秒解锁后再点一下打开备案查询"
      onContextMenu={(e) => {
        if (!unlocked) e.preventDefault();
      }}
      onAuxClick={(e) => {
        if (!unlocked) e.preventDefault();
      }}
      onPointerDown={(e) => {
        if (e.button > 0) return;
        startHold();
      }}
      onPointerUp={endHold}
      onPointerLeave={endHold}
      onPointerCancel={endHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={endHold}
      onClick={handleClick}
    >
      {children}
      <span className="filing-hold-bar" aria-hidden="true" />
    </a>
  );
}

interface HomeWorldProps {
  audio: AudioController;
  canFullscreen: boolean;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onChooseWorld: (world: 'picnic' | 'robot' | 'music') => void;
}

export function HomeWorld({
  audio,
  canFullscreen,
  fullscreen,
  onToggleFullscreen,
  onChooseWorld,
}: HomeWorldProps) {
  const reduced = Boolean(useReducedMotion());
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    audio.setAmbient('none');
  }, [audio]);

  function replayPrompt() {
    audio.chime();
    audio.speakById('home-welcome', { restart: true });
  }

  return (
    <div className="app-shell home-world-shell" data-allow-scroll>
      <AppHeader
        world="home"
        soundEnabled={audio.enabled}
        canFullscreen={canFullscreen}
        fullscreen={fullscreen}
        onToggleSound={audio.toggle}
        onToggleFullscreen={onToggleFullscreen}
        onGoHome={() => {}}
        onReplayHomePrompt={replayPrompt}
      />
      <main className="home-main">
        <div className="home-stage">
          <div className="home-prompt-bar">
            <h1 ref={heading} tabIndex={-1} className="sr-only">
              卡布，今天是去看扫地机器人、去森林野餐，还是去弹小电子琴呢？
            </h1>
            <motion.button
              type="button"
              className="home-voice-pill"
              onClick={replayPrompt}
              aria-label="听一听今天的邀请"
              title="听一听今天的邀请"
              whileTap={reduced ? undefined : { scale: 0.94 }}
            >
              <span className="home-voice-ring home-voice-ring-1" aria-hidden="true" />
              <span className="home-voice-ring home-voice-ring-2" aria-hidden="true" />
              <Icon name="speaker" />
            </motion.button>
          </div>

          <div className="home-choice-grid" role="navigation" aria-label="选择今天要去的世界">
            <motion.button
              type="button"
              className="world-choice-card world-choice-robot"
              onClick={() => {
                audio.chime();
                onChooseWorld('robot');
              }}
              aria-label="去看扫地机器人"
              whileHover={reduced ? undefined : { y: -4 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
            >
              <div className="world-card-art world-card-art-robot" aria-hidden="true">
                <div className="home-robot-floor-glow" />
                <div className="home-robot-actor">
                  {reduced ? (
                    <PuduRobotArt model="cc1" expression="happy" brushAngle={25} waterLevel={0.9} />
                  ) : (
                    <RobotRiveActor
                      model="cc1"
                      paused={false}
                      estopPressed={false}
                      alert={false}
                      sleeping={false}
                      lightIndex={0}
                      lookX={0.25}
                      lookY={0.1}
                      lookYaw={0.45}
                      waterLevel={0.9}
                      fallback={
                        <PuduRobotArt
                          model="cc1"
                          expression="happy"
                          brushAngle={25}
                          waterLevel={0.9}
                        />
                      }
                    />
                  )}
                </div>
                <div className="home-robot-follower">
                  {reduced ? (
                    <KidCharacterArt pose="walk" facing={-1} />
                  ) : (
                    <KidRiveActor
                      pose="walk"
                      facing={-1}
                      lookX={0.4}
                      lookY={-0.1}
                      fallback={<KidCharacterArt pose="walk" facing={-1} />}
                    />
                  )}
                </div>
              </div>
              <span className="sr-only">机器人小普与小度</span>
            </motion.button>

            <motion.button
              type="button"
              className="world-choice-card world-choice-picnic"
              onClick={() => {
                audio.chime();
                onChooseWorld('picnic');
              }}
              aria-label="去森林野餐"
              whileHover={reduced ? undefined : { y: -4 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
            >
              <div className="world-card-art world-card-art-picnic" aria-hidden="true">
                <div className="home-picnic-sun" />
                <div className="home-picnic-blanket">
                  <BlanketArt color="peach" />
                </div>
                <div className="home-picnic-basket">
                  <BasketArt foods={['apple', 'strawberry', 'carrot']} />
                </div>
                <div className="home-picnic-rabbit">
                  <AnimalArt animal="rabbit" happy />
                </div>
              </div>
              <span className="sr-only">森林野餐</span>
            </motion.button>

            <motion.button
              type="button"
              className="world-choice-card world-choice-music"
              onClick={() => {
                audio.chime();
                onChooseWorld('music');
              }}
              aria-label="去弹小电子琴"
              whileHover={reduced ? undefined : { y: -4 }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
            >
              <div className="world-card-art world-card-art-music" aria-hidden="true">
                <HomeMusicCardArt />
              </div>
              <span className="sr-only">卡布的小电子琴</span>
            </motion.button>
          </div>
        </div>
      </main>
      <footer className="home-filing">
        <GuardedFilingLink href="https://beian.miit.gov.cn/">
          京ICP备2026088662号-1
        </GuardedFilingLink>
        <GuardedFilingLink href="https://beian.mps.gov.cn/#/query/webSearch?code=11010802051750">
          <img src="./police-filing.png" width="18" height="20" alt="" />
          京公网安备11010802051750号
        </GuardedFilingLink>
      </footer>
    </div>
  );
}
