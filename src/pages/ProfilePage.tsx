import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Target, UserRound } from "lucide-react";
import { useState } from "react";
import { useApp } from "../app/AppProvider";
import { GoalForm } from "../components/GoalForm";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { ProfileForm } from "../components/ProfileForm";
import { repository } from "../data/repository";
import { todayKey } from "../domain/date";
import { goalCalories } from "../domain/nutrition";
import type { MacroTargets } from "../domain/types";

function sexLabel(sex: string): string {
  return { male: "男", female: "女", other: "其他" }[sex] ?? "未填写";
}

export function ProfilePage() {
  const { profile, showToast } = useApp();
  const goal = useLiveQuery(() => repository.getGoalForDate(todayKey()), []);
  const [editing, setEditing] = useState<"profile" | "goal" | null>(null);

  if (!profile) return null;

  const details = [
    { label: "性别", value: sexLabel(profile.sex) },
    { label: "年龄", value: profile.age ? `${profile.age} 岁` : "未填写" },
    { label: "身高", value: profile.heightCm ? `${profile.heightCm} cm` : "未填写" },
    { label: "体重", value: profile.weightKg ? `${profile.weightKg} kg` : "未填写" },
  ];

  const saveGoals = async (targets: MacroTargets) => {
    await repository.saveGoalForDate(targets, todayKey());
    setEditing(null);
    showToast("今日目标已更新，历史日期不受影响");
  };

  return (
    <div className="page">
      <PageHeader eyebrow="个人设置" title="我的" description="档案、目标和数据都由你掌控。" />

      <section className="profile-hero">
        <div className="avatar">{profile.nickname.slice(0, 1).toUpperCase()}</div>
        <div className="profile-hero__copy">
          <h2>{profile.nickname}</h2>
          <p>
            {profile.trainingFrequency || "还没有填写训练频率"}
            {profile.goalNote ? ` · ${profile.goalNote}` : ""}
          </p>
        </div>
        <button className="icon-button icon-button--light" type="button" onClick={() => setEditing("profile")} aria-label="编辑档案">
          <Pencil size={18} />
        </button>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">身体档案</p>
            <h2>基础信息</h2>
          </div>
          <UserRound size={20} />
        </div>
        <div className="detail-grid">
          {details.map((item) => (
            <div className="detail-item" key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="section-card goal-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">每日目标</p>
            <h2>{goal ? `${goalCalories(goal)} kcal` : "尚未设置"}</h2>
          </div>
          <button className="icon-button icon-button--soft" type="button" onClick={() => setEditing("goal")} aria-label="修改目标">
            <Target size={19} />
          </button>
        </div>
        {goal ? (
          <div className="macro-pills">
            <div className="macro-pill macro-pill--protein"><span>蛋白质</span><strong>{goal.protein}g</strong></div>
            <div className="macro-pill macro-pill--carbs"><span>碳水</span><strong>{goal.carbs}g</strong></div>
            <div className="macro-pill macro-pill--fat"><span>脂肪</span><strong>{goal.fat}g</strong></div>
          </div>
        ) : (
          <button className="secondary-button" type="button" onClick={() => setEditing("goal")}>
            设置目标
          </button>
        )}
        <p className="section-note">修改目标只影响今天及以后，过去记录保持原样。</p>
      </section>

      {editing === "profile" ? (
        <Modal title="编辑身体档案" onClose={() => setEditing(null)}>
          <ProfileForm
            initial={profile}
            submitLabel="保存档案"
            onSubmit={async (input) => {
              await repository.saveProfile(input);
              setEditing(null);
              showToast("身体档案已保存");
            }}
          />
        </Modal>
      ) : null}

      {editing === "goal" ? (
        <Modal title="修改每日目标" onClose={() => setEditing(null)}>
          <GoalForm initial={goal} submitLabel="保存目标" onSubmit={saveGoals} />
        </Modal>
      ) : null}
    </div>
  );
}