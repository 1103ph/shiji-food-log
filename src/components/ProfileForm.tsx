import { useState, type FormEvent } from "react";
import type { ProfileInput } from "../data/repository";
import type { Profile, Sex } from "../domain/types";

interface ProfileFormProps {
  initial?: Profile | null;
  submitLabel: string;
  onSubmit: (profile: ProfileInput) => void | Promise<void>;
}

const sexOptions: Array<{ value: Sex; label: string }> = [
  { value: "", label: "不填写" },
  { value: "male", label: "男" },
  { value: "female", label: "女" },
  { value: "other", label: "其他" },
];

export function ProfileForm({ initial, submitLabel, onSubmit }: ProfileFormProps) {
  const [nickname, setNickname] = useState(initial?.nickname ?? "");
  const [sex, setSex] = useState<Sex>(initial?.sex ?? "");
  const [age, setAge] = useState(initial?.age?.toString() ?? "");
  const [height, setHeight] = useState(initial?.heightCm?.toString() ?? "");
  const [weight, setWeight] = useState(initial?.weightKg?.toString() ?? "");
  const [training, setTraining] = useState(initial?.trainingFrequency ?? "");
  const [goalNote, setGoalNote] = useState(initial?.goalNote ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) {
      setError("请先填写昵称");
      return;
    }

    const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));
    const ageValue = numberOrNull(age);
    const heightValue = numberOrNull(height);
    const weightValue = numberOrNull(weight);

    if (ageValue !== null && (ageValue < 1 || ageValue > 120)) {
      setError("年龄需在 1 到 120 岁之间");
      return;
    }
    if (heightValue !== null && (heightValue < 50 || heightValue > 260)) {
      setError("身高需在 50 到 260 cm 之间");
      return;
    }
    if (weightValue !== null && (weightValue < 20 || weightValue > 400)) {
      setError("体重需在 20 到 400 kg 之间");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit({
        nickname: trimmed,
        sex,
        age: ageValue,
        heightCm: heightValue,
        weightKg: weightValue,
        trainingFrequency: training.trim(),
        goalNote: goalNote.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <label className="field">
        <span>昵称</span>
        <input
          autoComplete="nickname"
          maxLength={24}
          placeholder="怎么称呼你？"
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
        />
      </label>

      <label className="field">
        <span>性别</span>
        <select value={sex} onChange={(event) => setSex(event.target.value as Sex)}>
          {sexOptions.map((option) => (
            <option value={option.value} key={option.label}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <div className="field-grid">
        <label className="field">
          <span>年龄</span>
          <input
            inputMode="numeric"
            min="1"
            max="120"
            placeholder="可选"
            type="number"
            value={age}
            onChange={(event) => setAge(event.target.value)}
          />
        </label>
        <label className="field">
          <span>身高 cm</span>
          <input
            inputMode="decimal"
            min="50"
            max="260"
            placeholder="可选"
            step="0.1"
            type="number"
            value={height}
            onChange={(event) => setHeight(event.target.value)}
          />
        </label>
      </div>

      <label className="field">
        <span>体重 kg</span>
        <input
          inputMode="decimal"
          min="20"
          max="400"
          placeholder="可选"
          step="0.1"
          type="number"
          value={weight}
          onChange={(event) => setWeight(event.target.value)}
        />
      </label>

      <label className="field">
        <span>训练频率</span>
        <input
          maxLength={40}
          placeholder="例如：每周 3 次力量训练"
          value={training}
          onChange={(event) => setTraining(event.target.value)}
        />
      </label>

      <label className="field">
        <span>目标备注</span>
        <textarea
          maxLength={200}
          placeholder="例如：稳步增肌，优先保证蛋白质"
          rows={3}
          value={goalNote}
          onChange={(event) => setGoalNote(event.target.value)}
        />
      </label>

      {error ? <p className="form-error">{error}</p> : null}
      <button className="primary-button" disabled={saving} type="submit">
        {saving ? "保存中…" : submitLabel}
      </button>
    </form>
  );
}