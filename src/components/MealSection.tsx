import { Apple, Coffee, Cookie, Moon, Plus, Sun } from "lucide-react";
import { formatNutrient, scaleSnapshot, sumEntries } from "../domain/nutrition";
import { MEAL_LABELS, type DailyEntry, type MealType } from "../domain/types";

interface MealSectionProps {
  meal: MealType;
  entries: DailyEntry[];
  onAdd: () => void;
  onRemove: (entryId: string) => void;
  onEditQuantity: (entry: DailyEntry) => void;
}

const mealIcons = {
  breakfast: Coffee,
  lunch: Sun,
  dinner: Moon,
  snack: Cookie,
};

export function MealSection({ meal, entries, onAdd, onRemove, onEditQuantity }: MealSectionProps) {
  const totals = sumEntries(entries);
  const Icon = mealIcons[meal] ?? Apple;

  return (
    <section className={`meal-card meal-card--${meal}`} aria-labelledby={`meal-${meal}`}>
      <header className="meal-card__header">
        <div className="meal-card__title">
          <span className="meal-card__icon"><Icon size={18} /></span>
          <div>
            <h2 id={`meal-${meal}`}>{MEAL_LABELS[meal]}</h2>
            <p>
              {entries.length > 0
                ? `${formatNutrient(totals.calories, 0)} kcal · 蛋白 ${formatNutrient(totals.protein)}g`
                : "还没有记录"}
            </p>
          </div>
        </div>
        <button className="meal-add-button" type="button" onClick={onAdd} aria-label={`添加${MEAL_LABELS[meal]}食物`}>
          <Plus size={17} />
          <span>添加</span>
        </button>
      </header>

      {entries.length > 0 ? (
        <div className="meal-entries">
          {entries.map((entry) => {
            const scaled = scaleSnapshot(entry.snapshot, entry.quantity);
            return (
              <article className="meal-entry" key={entry.id}>
                <button
                  className="entry-check is-checked"
                  type="button"
                  role="checkbox"
                  aria-checked="true"
                  aria-label={`取消${entry.snapshot.foodName}`}
                  onClick={() => onRemove(entry.id)}
                >
                  <span>✓</span>
                </button>
                <div className="meal-entry__body">
                  <div className="meal-entry__name">
                    <strong>{entry.snapshot.foodName}</strong>
                    <button className="quantity-chip" type="button" onClick={() => onEditQuantity(entry)} aria-label={`修改${entry.snapshot.foodName}份数`}>
                      {formatNutrient(entry.quantity, 2)} × {entry.snapshot.unit}
                    </button>
                  </div>
                  <p>
                    {formatNutrient(scaled.calories, 0)} kcal · 蛋白 {formatNutrient(scaled.protein)}g · 碳水 {formatNutrient(scaled.carbs)}g · 脂肪 {formatNutrient(scaled.fat)}g
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <button className="meal-empty-action" type="button" onClick={onAdd}>
          <Plus size={17} /> 从我的食物中添加
        </button>
      )}
    </section>
  );
}