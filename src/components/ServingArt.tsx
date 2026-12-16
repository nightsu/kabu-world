import { useId } from 'react';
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

export function computePlateLayout(
  foods: readonly Food[],
  servings?: readonly Pick<ServedItem, 'food' | 'bites' | 'cupLevel'>[],
): PlateItemLayout[] {
  const byFood = new Map(servings?.map((s) => [s.food, s]));
  const uniqueFoods = [...new Set(foods)];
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
  ...props
}: {
  foods: readonly Food[];
  servings?: readonly Pick<ServedItem, 'food' | 'bites' | 'cupLevel'>[];
  pouringWater?: boolean;
  className?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  const id = useId();
  const layout = computePlateLayout(foods, servings);
  return (
    <svg viewBox="0 0 180 100" aria-hidden="true" {...props}>
      <defs>
        <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 1h4M1 0v4" stroke="#718c7b" strokeWidth=".5" opacity=".13" />
        </pattern>
      </defs>
      <ellipse cx="87" cy="78" rx="76" ry="20" fill="#315c41" opacity=".14" />
      <ellipse cx="87" cy="71" rx="77" ry="25" fill="#b2cec2" stroke="#7eaa97" strokeWidth="2" />
      <ellipse cx="87" cy="68" rx="66" ry="19" fill="#fbf7e9" stroke="#e2e5cd" strokeWidth="2" />
      <ellipse cx="87" cy="71" rx="73" ry="22" fill={`url(#${id})`} />
      <ellipse
        cx="87"
        cy="71"
        rx="73"
        ry="22"
        fill="none"
        stroke="#faf8e7"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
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
