import { useLiveQuery } from "dexie-react-hooks";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "../app/AppProvider";
import { DateNavigator } from "../components/DateNavigator";
import { DayHero } from "../components/DayHero";
import { FoodPicker } from "../components/FoodPicker";
import { MealSection } from "../components/MealSection";
import { NutritionSummaryCard } from "../components/NutritionSummaryCard";
import { PageHeader } from "../components/PageHeader";
import { QuantitySheet } from "../components/QuantitySheet";
import { repository } from "../data/repository";
import { addDays, parseDateKey, todayKey } from "../domain/date";
import { sumEntries } from "../domain/nutrition";
import { MEALS, type DailyEntry, type MealType } from "../domain/types";

export function DayPage() {
  const { date: routeDate } = useParams();
  const navigate = useNavigate();
  const { profile, showToast } = useApp();
  const currentDate = todayKey();
  const date = routeDate ?? currentDate;
  const maxDate = addDays(currentDate, 1);
  const [pickerMeal, setPickerMeal] = useState<MealType | null>(null);
  const [quantityEntry, setQuantityEntry] = useState<DailyEntry | null>(null);

  let validDate = true;
  try {
    parseDateKey(date);
  } catch {
    validDate = false;
  }

  const entries = useLiveQuery(() => (validDate ? repository.getEntriesForDate(date) : Promise.resolve([])), [date, validDate]);
  const goal = useLiveQuery(() => (validDate ? repository.getGoalForDate(date) : Promise.resolve(null)), [date, validDate]);
  const foods = useLiveQuery(() => repository.getFoods(), []);
  const previousEntries = useLiveQuery(() => (validDate ? repository.getEntriesForDate(addDays(date, -1)) : Promise.resolve([])), [date, validDate]);
  const streakEvent = useLiveQuery(() => repository.getStreakEvent(), []);
  const totals = useMemo(() => sumEntries(entries ?? []), [entries]);

  if (!validDate) {
    return (
      <div className="page">
        <PageHeader eyebrow="日期错误" title="无法查看这一天" description="请返回今天后重新选择日期。" />
        <button className="primary-button" type="button" onClick={() => navigate(`/day/${currentDate}`, { replace: true })}>回到今天</button>
      </div>
    );
  }

  const run = async (action: () => Promise<unknown>, success?: string) => {
    try {
      await action();
      if (success) showToast(success);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "操作失败，请重试", "error");
    }
  };

  const copyPrevious = async () => {
    const copied = await repository.copyEntries(addDays(date, -1), date);
    showToast(copied > 0 ? `已复制前一天的 ${copied} 项记录` : "前一天没有记录");
  };

  const canCopy = entries?.length === 0 && (previousEntries?.length ?? 0) > 0;
  const isToday = date === currentDate;

  return (
    <div className="page day-page">
      <DayHero
        nickname={profile?.nickname ?? "你"}
        date={date}
        isToday={isToday}
        streakEvent={streakEvent ?? null}
        canCopy={canCopy}
        onCopy={() => void run(copyPrevious)}
        onEditStreak={() => navigate("/profile", { state: { editStreak: true } })}
      />

      <DateNavigator date={date} maxDate={maxDate} onChange={(nextDate) => navigate(`/day/${nextDate}`)} />

      <NutritionSummaryCard totals={totals} goal={goal ?? null} />

      <div className="meal-list">
        {MEALS.map((meal) => (
          <MealSection
            key={meal.id}
            meal={meal.id}
            entries={(entries ?? []).filter((entry) => entry.meal === meal.id)}
            onAdd={() => setPickerMeal(meal.id)}
            onRemove={(entryId) => void run(() => repository.removeEntry(entryId), "已取消记录")}
            onEditQuantity={setQuantityEntry}
          />
        ))}
      </div>

      {(entries?.length ?? 0) === 0 && foods?.length === 0 ? (
        <button className="first-food-cta" type="button" onClick={() => navigate("/foods")}>
          <Plus size={18} />
          <span><strong>先建立你的食物</strong><small>创建后会出现在每个餐次的添加列表里</small></span>
        </button>
      ) : null}

      {pickerMeal ? (
        <FoodPicker
          meal={pickerMeal}
          foods={foods ?? []}
          entries={entries ?? []}
          onSetQuantity={(foodId, quantity) => run(() => repository.setMealFoodQuantity(date, pickerMeal, foodId, quantity))}
          onRemove={(entryId) => run(() => repository.removeEntry(entryId))}
          onClose={() => setPickerMeal(null)}
        />
      ) : null}

      {quantityEntry ? (
        <QuantitySheet
          entry={quantityEntry}
          onClose={() => setQuantityEntry(null)}
          onSave={async (quantity) => {
            await run(() => repository.setEntryQuantity(quantityEntry.id, quantity));
            setQuantityEntry(null);
          }}
        />
      ) : null}
    </div>
  );
}