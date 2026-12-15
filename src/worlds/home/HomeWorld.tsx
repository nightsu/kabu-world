import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppHeader } from '../../components/AppHeader';
import { Icon } from '../../components/Illustrations';
import { AnimalArt, BasketArt, BlanketArt } from '../../components/SvgArtwork';
import type { AudioController } from '../../hooks/useAudio';
import { KidCharacterArt, PuduRobotArt } from '../robot/RobotArtwork';

interface HomeWorldProps {
  audio: AudioController;
  canFullscreen: boolean;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onChooseWorld: (world: 'picnic' | 'robot') => void;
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
    <div className="app-shell home-world-shell">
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
            <h1 ref={heading} tabIndex={-1} className="home-question">
              卡布，今天是去看扫地机器人，还是去野餐呢？
            </h1>
            <motion.button
              type="button"
              className="home-voice-pill"
              onClick={replayPrompt}
              aria-label="听一听今天的邀请"
              title="听一听今天的邀请"
              whileTap={reduced ? undefined : { scale: 0.94 }}
            >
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
                  <PuduRobotArt model="cc1" expression="happy" brushAngle={25} waterLevel={0.9} />
                </div>
                <div className="home-robot-follower">
                  <KidCharacterArt pose="walk" facing={-1} />
                </div>
              </div>
              <div className="world-card-caption">
                <span className="world-card-title">机器人小普与小度</span>
              </div>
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
              <div className="world-card-caption">
                <span className="world-card-title">森林野餐</span>
              </div>
            </motion.button>
          </div>
        </div>
      </main>
      <footer className="home-filing">
        <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
          京ICP备2026088662号-1
        </a>
        <a
          href="https://beian.mps.gov.cn/#/query/webSearch?code=11010802051750"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src="./police-filing.png" width="18" height="20" alt="" />
          京公网安备11010802051750号
        </a>
      </footer>
    </div>
  );
}
