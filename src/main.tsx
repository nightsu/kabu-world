import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import App from './App';
import { installGlobalTouchGuard } from './lib/fullscreenGuard';
import './styles.css';
import './plush.css';
import './robot.css';
import './music.css';

installGlobalTouchGuard();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 280, damping: 24 }}>
      <App />
    </MotionConfig>
  </StrictMode>,
);
