import { useLiveQuery } from "dexie-react-hooks";
import { Download, Flame, Pencil, Target, Trash2, Upload, UserRound } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { useLocation } from "react-router-dom";
import { useApp } from "../app/AppProvider";
import { GoalForm } from "../components/GoalForm";
import { downloadBackup, parseBackupJson } from "../data/backup";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { ProfileForm } from "../components/ProfileForm";
import { StreakForm } from "../components/StreakForm";
import { repository } from "../data/repository";
import { formatFullDate, formatShortDate, inclusiveDaysSince, todayKey } from "../domain/date";
import { goalCalories } from "../domain/nutrition";
import { formatWeightKg } from "../domain/weight";
import type { MacroTargets } from "../domain/types";

function sexLabel(sex: string): string {
  return { male: "男", female: "女", other: "其他" }[sex] ?? "未填写";
}

export function ProfilePage() {
  const { profile, showToast } = useApp();
  const location = useLocation();
  const goal = useLiveQuery(() => repository.getGoalForDate(todayKey()), []);
  const [editing, setEditing] = useState<"profile" | "goal" | "streak" | null>(
    (location.state as { editStreak?: boolean } | null)?.editStreak ? "streak" : null,
  );
  const streakEvent = useLiveQuery(() => repository.getStreakEvent(), []);
  const latestWeight = useLiveQuery(() => repository.getLatestWeightRecord(), []);
  const importInput = useRef<HTMLInputElement>(null);

  if (!profile) return null;

  const latestWeightMatchesProfile =
    latestWeight && profile.weightKg !== null && formatWeightKg(profile.weightKg) === formatWeightKg(latestWeight.weightKg)
      ? latestWeight
      : null;
  const details = [
    { label: "性别", value: sexLabel(profile.sex) },
    { label: "年龄", value: profile.age ? `${profile.age} 岁` : "未填写" },
    { label: "身高", value: profile.heightCm ? `${profile.heightCm} cm` : "未填写" },
    {
      label: "体重",
      value: profile.weightKg
        ? `${formatWeightKg(profile.weightKg)} kg${latestWeightMatchesProfile ? `（${formatShortDate(latestWeightMatchesProfile.date)}）` : ""}`
        : "未填写",
    },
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

      <section className="section-card streak-settings" id="streak-settings">
        <div className="section-heading">
          <div>
            <p className="eyebrow">坚持事件</p>
            <h2>{streakEvent ? streakEvent.name : "还没有设置"}</h2>
          </div>
          <Flame size={20} />
        </div>
        {streakEvent ? (
          <div className="streak-settings__content">
            <div className="streak-settings__days">
              <strong>{inclusiveDaysSince(streakEvent.startDate, todayKey())}</strong>
              <span>天</span>
            </div>
            <div className="streak-settings__copy">
              <p>从 {formatFullDate(streakEvent.startDate)} 开始</p>
              <span>今日页会展示这个坚持天数。</span>
            </div>
            <div className="streak-settings__actions">
              <button className="icon-button" type="button" onClick={() => setEditing("streak")} aria-label="编辑坚持事件">
                <Pencil size={17} />
              </button>
              <button
                className="icon-button icon-button--danger"
                type="button"
                aria-label="删除坚持事件"
                onClick={async () => {
                  if (!window.confirm(`删除坚持事件“${streakEvent.name}”？`)) return;
                  await repository.removeStreakEvent();
                  showToast("坚持事件已删除");
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="section-note">设置一个想坚持的事件，今日页会用方形卡片显示已经过去的天数。</p>
            <button className="secondary-button" type="button" onClick={() => setEditing("streak")}>添加坚持事件</button>
          </>
        )}
      </section>

      <section className="section-card data-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">本机数据</p>
            <h2>备份与恢复</h2>
          </div>
          <Download size={20} />
        </div>
        <p className="section-note">导出文件包含档案、目标历史、食物、坚持事件、体重记录和全部每日记录。导入会覆盖当前数据。</p>
        <div className="data-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={async () => {
              try {
                downloadBackup(await repository.exportBackup());
                showToast("备份文件已导出");
              } catch {
                showToast("导出失败，请重试", "error");
              }
            }}
          >
            <Download size={16} /> 导出 JSON
          </button>
          <button className="ghost-button" type="button" onClick={() => importInput.current?.click()}>
            <Upload size={16} /> 导入备份
          </button>
          <input
            ref={importInput}
            className="visually-hidden"
            aria-label="选择备份文件"
            type="file"
            accept="application/json,.json"
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void (async () => {
                try {
                  const payload = parseBackupJson(await file.text());
                  if (!window.confirm("导入会覆盖当前全部数据，是否继续？")) return;
                  await repository.importBackup(payload);
                  showToast("备份已恢复");
                } catch (error) {
                  showToast(error instanceof Error ? error.message : "导入失败", "error");
                } finally {
                  event.target.value = "";
                }
              })();
            }}
          />
        </div>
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

      {editing === "streak" ? (
        <Modal title={streakEvent ? "编辑坚持事件" : "添加坚持事件"} onClose={() => setEditing(null)}>
          <StreakForm
            initial={streakEvent}
            submitLabel="保存事件"
            onSubmit={async (name, startDate) => {
              await repository.saveStreakEvent(name, startDate);
              setEditing(null);
              showToast("坚持事件已保存");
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