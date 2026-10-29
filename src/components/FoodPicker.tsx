import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { foodCalories, formatNutrient } from "../domain/nutrition";
import { MEAL_LABELS, type DailyEntry, type Food, type MealType } from "../domain/types";
import { Modal } from "./Modal";

interface FoodPickerProps {
  meal: MealType;
  foods: Food[];
  entries: DailyEntry[];
  onAdd: (foodId: string) => void | Promise<void>;
  onRemove: (entryId: string) => void | Promise<void>;
  onClose: () => void;
}

export function FoodPicker({ meal, foods, entries, onAdd, onRemove, onClose }: FoodPickerProps) {
  const [query, setQuery] = useState("");
  const selected = useMemo(() => new Map(entries.filter((entry) => entry.meal === meal).map((entry) => [entry.foodId, entry])), [entries, meal]);
  const visibleFoods = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("zh-CN");
    return foods.filter((food) => {
      if (!normalized) return true;
      return `${food.name} ${food.category}`.toLocaleLowerCase("zh-CN").includes(normalized);
    });
  }, [foods, query]);

  return (
    <Modal title={`添加到${MEAL_LABELS[meal]}`} onClose={onClose}>
      <div className="food-search food-search--picker">
        <Search size={18} aria-hidden="true" />
        <input aria-label="搜索要添加的食物" placeholder="搜索我的食物" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      {foods.length === 0 ? (
        <div className="empty-card empty-card--compact">
          <h2>还没有可用的食物</h2>
          <p>先创建一份常吃食物，再回来勾选。</p>
          <Link className="primary-button button-link" to="/foods" onClick={onClose}>去新建食物</Link>
        </div>
      ) : visibleFoods.length === 0 ? (
        <div className="empty-card empty-card--compact"><p>没有找到匹配食物。</p></div>
      ) : (
        <div className="picker-list">
          {visibleFoods.map((food) => {
            const entry = selected.get(food.id);
            const isSelected = Boolean(entry);
            return (
              <button
                key={food.id}
                className={`picker-row${isSelected ? " is-selected" : ""}`}
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                aria-label={`${isSelected ? "移除" : "添加"}${food.name}`}
                onClick={() => {
                  if (entry) void onRemove(entry.id);
                  else void onAdd(food.id);
                }}
              >
                <span className="picker-row__check">{isSelected ? <Check size={16} /> : null}</span>
                <span className="picker-row__content">
                  <strong>{food.name}</strong>
                  <small>1 {food.unit} · {formatNutrient(foodCalories(food), 0)} kcal</small>
                </span>
                <span className="picker-row__quantity">
                  {entry ? `${formatNutrient(entry.quantity, 2)} 份` : "添加"}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <p className="picker-hint">勾选会记录 1 份；已选食物可再次点击取消，份数可在记录中调整。</p>
    </Modal>
  );
}