import { useLiveQuery } from "dexie-react-hooks";
import { Archive, ArchiveRestore, Pencil, Plus, Search, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "../app/AppProvider";
import { FoodForm, type FoodFormValues } from "../components/FoodForm";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { repository } from "../data/repository";
import { foodCalories, scaleSnapshot } from "../domain/nutrition";
import type { Food } from "../domain/types";

type FoodFilter = "all" | "favorite" | "archived";

export function FoodsPage() {
  const { showToast } = useApp();
  const foods = useLiveQuery(() => repository.getFoods(true), []);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FoodFilter>("all");
  const [editing, setEditing] = useState<Food | "new" | null>(null);

  const visibleFoods = useMemo(() => {
    if (!foods) return [];
    const normalized = query.trim().toLocaleLowerCase("zh-CN");
    return foods.filter((food) => {
      if (filter === "archived" && !food.archived) return false;
      if (filter === "all" && food.archived) return false;
      if (filter === "favorite" && (!food.favorite || food.archived)) return false;
      if (normalized && !`${food.name} ${food.category}`.toLocaleLowerCase("zh-CN").includes(normalized)) return false;
      return true;
    });
  }, [foods, filter, query]);

  const saveFood = async (values: FoodFormValues) => {
    await repository.saveFood(values);
    setEditing(null);
    showToast(values.id ? "食物已更新，历史记录保持不变" : "食物已创建");
  };

  const toggleFavorite = async (food: Food) => {
    await repository.setFoodFavorite(food.id, !food.favorite);
  };

  const toggleArchived = async (food: Food) => {
    if (!food.archived && !window.confirm(`停用“${food.name}”？历史记录不会受影响。`)) return;
    await repository.setFoodArchived(food.id, !food.archived);
    showToast(food.archived ? "食物已恢复" : "食物已停用");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="我的食物"
        title="食物"
        description="营养值按 1 个所选单位保存，之后可以直接勾选记录。"
        action={
          <button className="round-add-button" type="button" onClick={() => setEditing("new")} aria-label="新建食物">
            <Plus size={22} />
          </button>
        }
      />

      <div className="food-search">
        <Search size={18} aria-hidden="true" />
        <input aria-label="搜索食物" placeholder="搜索食物或分类" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      <div className="filter-tabs" role="tablist" aria-label="食物筛选">
        <button className={filter === "all" ? "is-active" : ""} type="button" onClick={() => setFilter("all")}>全部</button>
        <button className={filter === "favorite" ? "is-active" : ""} type="button" onClick={() => setFilter("favorite")}>收藏</button>
        <button className={filter === "archived" ? "is-active" : ""} type="button" onClick={() => setFilter("archived")}>已停用</button>
      </div>

      {foods === undefined ? <div className="empty-card">正在读取食物…</div> : null}

      {foods && visibleFoods.length === 0 ? (
        <section className="empty-card empty-card--action">
          <div className="empty-icon"><Star size={24} /></div>
          <h2>{query ? "没有找到匹配食物" : filter === "archived" ? "没有已停用的食物" : "先建立你的第一份食物"}</h2>
          <p>{query ? "换个关键词试试。" : "把你常吃的食物和营养数据保存下来，之后记录只需勾选。"}</p>
          {!query && filter !== "archived" ? <button className="primary-button" type="button" onClick={() => setEditing("new")}>新建食物</button> : null}
        </section>
      ) : null}

      <div className="food-list">
        {visibleFoods.map((food) => (
          <article className={`food-row${food.archived ? " is-archived" : ""}`} key={food.id}>
            <div className="food-row__badge">{food.name.slice(0, 1)}</div>
            <div className="food-row__main">
              <div className="food-row__title">
                <h2>{food.name}</h2>
                <span>1 {food.unit}</span>
              </div>
              <div className="food-row__meta">
                <span>蛋白 {scaleSnapshot({ foodName: food.name, unit: food.unit, protein: food.protein, carbs: food.carbs, fat: food.fat, calories: foodCalories(food) }, 1).protein}g</span>
                <span>碳水 {food.carbs}g</span>
                <span>脂肪 {food.fat}g</span>
              </div>
              <div className="food-row__footer">
                <strong>{foodCalories(food)} kcal</strong>
                {food.category ? <span>{food.category}</span> : null}
                {food.note ? <span>{food.note}</span> : null}
              </div>
            </div>
            <div className="food-row__actions">
              <button className={`icon-button${food.favorite ? " is-favorite" : ""}`} type="button" onClick={() => toggleFavorite(food)} aria-label={food.favorite ? `取消收藏${food.name}` : `收藏${food.name}`}>
                <Star size={17} fill={food.favorite ? "currentColor" : "none"} />
              </button>
              <button className="icon-button" type="button" onClick={() => setEditing(food)} aria-label={`编辑${food.name}`}>
                <Pencil size={17} />
              </button>
              <button className="icon-button" type="button" onClick={() => toggleArchived(food)} aria-label={food.archived ? `恢复${food.name}` : `停用${food.name}`}>
                {food.archived ? <ArchiveRestore size={17} /> : <Archive size={17} />}
              </button>
            </div>
          </article>
        ))}
      </div>

      {editing ? (
        <Modal title={editing === "new" ? "新建食物" : "编辑食物"} onClose={() => setEditing(null)}>
          <FoodForm initial={editing === "new" ? null : editing} submitLabel={editing === "new" ? "保存食物" : "保存修改"} onSubmit={saveFood} />
        </Modal>
      ) : null}
    </div>
  );
}