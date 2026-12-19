import type { BiteStage, CupLevel, Food, ServedItem } from '../game/model';
import { FoodArt, PicnicCupArt } from './SvgArtwork';

export interface PlateItemLayout {
  food: Food;
  x: number;
  y: number;
  width: number;
  height: number;
  bites: BiteStage;
  cupLevel: CupLevel;
}

export function isServingFinished(
  item: Pick<ServedItem, 'food' | 'bites' | 'cupLevel'> | undefined,
): boolean {
  if (!item) return false;
  return item.food === 'water' ? item.cupLevel === 'empty' : (item.bites ?? 0) >= 2;
}

export function computePlateLayout(
  foods: readonly Food[],
  servings?: readonly Pick<ServedItem, 'food' | 'bites' | 'cupLevel'>[],
  options?: { hideFinished?: boolean },
): PlateItemLayout[] {
  const hideFinished = options?.hideFinished !== false;
  const byFood = new Map(servings?.map((s) => [s.food, s]));
  const uniqueFoods = [...new Set(foods)].filter(
    (food) => !hideFinished || !isServingFinished(byFood.get(food)),
  );
  const snacks = uniqueFoods.filter((food) => food !== 'water');
  const columns = Math.min(3, snacks.length);
  const rows = Math.ceil(snacks.length / 3);
  const items: PlateItemLayout[] = snacks.map((food, index) => {
    const entry = byFood.get(food);
    return {
      food,
      x: 87 - columns * 21 + (index % 3) * 42,
      y: rows > 1 ? 8 + Math.floor(index / 3) * 28 : 29,
      width: 42,
      height: 46,
      bites: entry?.bites ?? 0,
      cupLevel: 'full',
    };
  });
  if (uniqueFoods.includes('water')) {
    const waterEntry = byFood.get('water');
    items.push({
      food: 'water',
      x: 138,
      y: 16,
      width: 40,
      height: 58,
      bites: 0,
      cupLevel: waterEntry?.cupLevel ?? 'full',
    });
  }
  return items;
}

export function ServingArt({
  foods,
  servings,
  pouringWater = false,
  hideFinished = true,
  ...props
}: {
  foods: readonly Food[];
  servings?: readonly Pick<ServedItem, 'food' | 'bites' | 'cupLevel'>[];
  pouringWater?: boolean;
  hideFinished?: boolean;
  className?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  const layout = computePlateLayout(foods, servings, { hideFinished });
  if (layout.length === 0) return null;
  return (
    <svg viewBox="0 0 180 100" aria-hidden="true" {...props}>
      {layout.map((item) =>
        item.food === 'water' ? (
          <g
            key="water"
            className="plate-food plate-water-cup"
            data-plate-food="water"
            data-cup-level={item.cupLevel}
          >
            <PicnicCupArt
              level={item.cupLevel}
              pouring={pouringWater}
              x={item.x}
              y={item.y}
              width={item.width}
              height={item.height}
            />
          </g>
        ) : (
          <g
            key={item.food}
            className="plate-food"
            data-plate-food={item.food}
            data-bite-stage={String(item.bites)}
          >
            <FoodArt
              food={item.food}
              bites={item.bites}
              x={item.x}
              y={item.y}
              width={item.width}
              height={item.height}
            />
          </g>
        ),
      )}
    </svg>
  );
}
