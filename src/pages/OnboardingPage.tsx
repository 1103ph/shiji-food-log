import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../app/AppProvider";
import { GoalForm } from "../components/GoalForm";
import { ProfileForm } from "../components/ProfileForm";
import { repository, type ProfileInput } from "../data/repository";
import { todayKey } from "../domain/date";
import type { MacroTargets } from "../domain/types";

export function OnboardingPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [step, setStep] = useState<1 | 2>(1);
  const [profileInput, setProfileInput] = useState<ProfileInput | null>(null);

  const saveGoals = async (targets: MacroTargets) => {
    if (!profileInput) {
      setStep(1);
      return;
    }
    try {
      await repository.saveProfile(profileInput);
      await repository.saveGoalForDate(targets, todayKey());
      showToast("档案已建立，开始记录今天吧");
      navigate("/today", { replace: true });
    } catch {
      showToast("保存失败，请稍后重试", "error");
    }
  };

  return (
    <main className="onboarding-page">
      <div className="onboarding-orb onboarding-orb--one" />
      <div className="onboarding-orb onboarding-orb--two" />
      <section className="onboarding-card">
        {step === 1 ? (
          <>
            <p className="eyebrow">欢迎使用食记</p>
            <h1>先建立你的饮食档案</h1>
            <p className="onboarding-lead">
              身体数据只用于建立个人档案，第一版不会自动计算你的营养目标。
            </p>
            <ProfileForm
              submitLabel="下一步：设置目标"
              onSubmit={(profile) => {
                setProfileInput(profile);
                setStep(2);
              }}
            />
          </>
        ) : (
          <>
            <button className="back-link" type="button" onClick={() => setStep(1)}>
              <ArrowLeft size={16} /> 返回档案
            </button>
            <p className="eyebrow">第 2 步</p>
            <h1>设置每日宏量目标</h1>
            <p className="onboarding-lead">碳蛋脂完全由你决定，之后可以随时修改。</p>
            <GoalForm submitLabel="开始记录" onSubmit={saveGoals} />
          </>
        )}
      </section>
    </main>
  );
}