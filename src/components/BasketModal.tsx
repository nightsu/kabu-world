import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { Food, PicnicState } from '../game/model';
import { foodNames } from '../game/content';
import { FoodArt, Icon, OpenBasketBackdropArt } from './Illustrations';

interface BasketModalProps {
  open: boolean;
  state: PicnicState;
  onSelect: (food: Food) => void;
  onDragStartFood?: (food: Food, clientX: number, clientY: number) => void;
  onClose: () => void;
}

export function BasketModal({ open, state, onSelect, onDragStartFood, onClose }: BasketModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const suppressFoodRef = useRef<Food | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const reduced = Boolean(useReducedMotion());
  const foods = state.packed;

  useEffect(() => {
    if (!open) {
      dragCleanupRef.current?.();
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  useEffect(
    () => () => {
      dragCleanupRef.current?.();
    },
    [],
  );

  if (!open) return null;

  return (
    <dialog ref={dialogRef} open className="basket-dialog basket-in-world" aria-label="野餐篮">
      <div className="basket-dialog-stage">
        <OpenBasketBackdropArt
          className="basket-dialog-art"
          liner={state.blanket}
          empty={foods.length === 0}
        />
        <button
          type="button"
          className="basket-close-button"
          aria-label="合上篮子"
          title="合上篮子"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
        {foods.length > 0 && (
          <div
            className="basket-food-grid"
            data-count={foods.length}
            role="group"
            aria-label="选择篮子里的食物"
          >
            {foods.map((food) => {
              const sharedOnce = state.served.some((item) => item.food === food);
              const selected = state.selected === food;
              return (
                <motion.button
                  key={food}
                  type="button"
                  className={`basket-slot ${selected ? 'selected' : ''} ${sharedOnce ? 'shared-once' : ''}`}
                  data-shared={sharedOnce ? 'true' : 'false'}
                  aria-label={`选择${foodNames[food]}`}
                  aria-pressed={selected}
                  onPointerDown={(event) => {
                    if (!onDragStartFood || event.button > 0) return;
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
                      onDragStartFood(food, x, y);
                    };
                    const handleMove = (moveEvent: PointerEvent) => {
                      if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 12) {
                        startDrag(moveEvent.clientX, moveEvent.clientY);
                      }
                    };
                    const handleTouchMove = (touchEvent: TouchEvent) => {
                      if (touchEvent.cancelable) touchEvent.preventDefault();
                      const touch = touchEvent.touches[0];
                      if (
                        touch &&
                        Math.hypot(touch.clientX - startX, touch.clientY - startY) > 12
                      ) {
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
                    onSelect(food);
                  }}
                  whileHover={!reduced ? { y: -4, scale: 1.04 } : undefined}
                  whileTap={!reduced ? { scale: 0.92 } : undefined}
                >
                  <FoodArt food={food} shadow={false} />
                  {selected ? (
                    <span className="basket-slot-check" aria-hidden="true">
                      <Icon name="check" />
                    </span>
                  ) : sharedOnce ? (
                    <span className="basket-slot-shared" aria-hidden="true">
                      <Icon name="heart" />
                    </span>
                  ) : null}
                  <span className="sr-only">{foodNames[food]}</span>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}
