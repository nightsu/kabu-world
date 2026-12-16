import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FOODS } from '../game/model';
import type { Food, PicnicState } from '../game/model';
import { foodNames } from '../game/content';
import { FoodArt, Icon } from './Illustrations';

export function FoodTray({
  state,
  onFood,
  onStartDragPack,
}: {
  state: PicnicState;
  onFood: (food: Food) => void;
  onStartDragPack?: (food: Food, clientX: number, clientY: number) => void;
}) {
  const suppressFoodRef = useRef<Food | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const reduced = Boolean(useReducedMotion());
  const packing = state.phase === 0;
  const foods = packing ? FOODS : state.packed;

  useEffect(
    () => () => {
      dragCleanupRef.current?.();
    },
    [],
  );
  return (
    <section className="food-tray" aria-label={packing ? '选择野餐食物' : '分享篮子里的食物'}>
      <div className="food-options">
        {foods.map((food) => {
          const served = state.served.some((item) => item.food === food);
          const selected = packing ? state.packed.includes(food) : state.selected === food;
          const label = packing
            ? `${selected ? '取出' : '装入'}${foodNames[food]}`
            : `选择${foodNames[food]}`;
          return (
            <motion.button
              key={food}
              type="button"
              className={`food-option ${selected ? 'selected' : ''} ${!packing && served ? 'served' : ''}`}
              aria-label={label}
              aria-pressed={selected}
              onPointerDown={(event) => {
                if (!packing || selected || !onStartDragPack || event.button > 0) return;
                const startX = event.clientX;
                const startY = event.clientY;
                const startDrag = (x: number, y: number) => {
                  cleanup();
                  suppressFoodRef.current = food;
                  const clearSuppression = () => {
                    window.setTimeout(() => {
                      if (suppressFoodRef.current === food) {
                        suppressFoodRef.current = null;
                      }
                    }, 120);
                    window.removeEventListener('pointerup', clearSuppression);
                    window.removeEventListener('pointercancel', clearSuppression);
                    window.removeEventListener('touchend', clearSuppression);
                    window.removeEventListener('touchcancel', clearSuppression);
                  };
                  window.addEventListener('pointerup', clearSuppression);
                  window.addEventListener('pointercancel', clearSuppression);
                  window.addEventListener('touchend', clearSuppression);
                  window.addEventListener('touchcancel', clearSuppression);
                  onStartDragPack(food, x, y);
                };
                const handleMove = (moveEvent: PointerEvent) => {
                  if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 10) {
                    startDrag(moveEvent.clientX, moveEvent.clientY);
                  }
                };
                const handleTouchMove = (touchEvent: TouchEvent) => {
                  if (touchEvent.cancelable) touchEvent.preventDefault();
                  const touch = touchEvent.touches[0];
                  if (touch && Math.hypot(touch.clientX - startX, touch.clientY - startY) > 10) {
                    startDrag(touch.clientX, touch.clientY);
                  }
                };
                const cleanup = () => {
                  if (dragCleanupRef.current === cleanup) {
                    dragCleanupRef.current = null;
                  }
                  window.removeEventListener('pointermove', handleMove);
                  window.removeEventListener('pointerup', cleanup);
                  window.removeEventListener('pointercancel', cleanup);
                  window.removeEventListener('touchmove', handleTouchMove);
                  window.removeEventListener('touchend', cleanup);
                  window.removeEventListener('touchcancel', cleanup);
                };
                dragCleanupRef.current?.();
                dragCleanupRef.current = cleanup;
                window.addEventListener('pointermove', handleMove, { passive: true });
                window.addEventListener('pointerup', cleanup);
                window.addEventListener('pointercancel', cleanup);
                window.addEventListener('touchmove', handleTouchMove, { passive: false });
                window.addEventListener('touchend', cleanup);
                window.addEventListener('touchcancel', cleanup);
              }}
              onClick={() => {
                if (suppressFoodRef.current === food) {
                  suppressFoodRef.current = null;
                  return;
                }
                onFood(food);
              }}
              whileHover={!reduced ? { y: -4 } : undefined}
              whileTap={!reduced ? { scale: 0.92 } : undefined}
            >
              <FoodArt food={food} />
              <span className="sr-only">{foodNames[food]}</span>
              <span className="food-check" aria-hidden="true">
                {selected ? (
                  <Icon name="check" />
                ) : served ? (
                  <Icon name="heart" />
                ) : (
                  <Icon name="plus" />
                )}
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
