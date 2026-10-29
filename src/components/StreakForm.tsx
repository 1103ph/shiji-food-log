import { useState, type FormEvent } from "react";
import { todayKey } from "../domain/date";
import type { StreakEvent } from "../domain/types";

interface StreakFormProps {
  initial?: StreakEvent | null;
  submitLabel: string;
  onSubmit: (name: string, startDate: string) => void | Promise<void>;
}

export function StreakForm({ initial, submitLabel, onSubmit }: StreakFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [startDate, setStartDate] = useState(initial?.startDate ?? todayKey());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const today = todayKey();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      setError("请填写事件名称");
      return;
    }
    if (!startDate) {
      setError("请选择开始日期");
      return;
    }
    if (startDate > today) {
      setError("开始日期不能晚于今天");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit(normalizedName, startDate);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <label className="field">
        <span>事件名称</span>
        <input
          autoFocus
          maxLength={20}
          placeholder="例如：健身、早睡、不喝奶茶"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className="field">
        <span>开始日期</span>
        <input
          aria-label="开始日期"
          type="date"
          max={today}
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
        />
      </label>
      <p className="form-hint">开始当天算第 1 天。今日页会按所查看的日期自动计算坚持天数。</p>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="primary-button" disabled={saving} type="submit">
        {saving ? "保存中…" : submitLabel}
      </button>
    </form>
  );
}