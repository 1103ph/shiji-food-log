import { Copy, Flame, Plus, Sparkles } from "lucide-react";
import { formatDateLabel, formatFullDate, inclusiveDaysSince } from "../domain/date";
import type { StreakEvent } from "../domain/types";

interface DayHeroProps {
  nickname: string;
  date: string;
  isToday: boolean;
  streakEvent: StreakEvent | null;
  canCopy: boolean;
  onCopy: () => void;
  onEditStreak: () => void;
}

export function DayHero({ nickname, date, isToday, streakEvent, canCopy, onCopy, onEditStreak }: DayHeroProps) {
  const days = streakEvent ? inclusiveDaysSince(streakEvent.startDate, date) : 0;

  return (
    <header className="day-hero">
      <div className="day-hero__orb" />
      <div className="day-hero__topline">
        <span className="day-hero__badge"><Sparkles size={13} /> {nickname} 的{isToday ? "今日记录" : "历史记录"}</span>
        {canCopy ? (
          <button className="day-hero__copy-action" type="button" onClick={onCopy}>
            <Copy size={14} /> 复制前一天
          </button>
        ) : null}
      </div>
      <div className="day-hero__main">
        <div className="day-hero__copy">
          <p className="eyebrow">{isToday ? "每日记录" : "回看这一天"}</p>
          <h1>{isToday ? "今天" : formatDateLabel(date)}</h1>
          <p>{isToday ? "记录每一餐，也记录正在坚持的自己。" : formatFullDate(date)}</p>
        </div>
        <button
          className={`streak-square${streakEvent ? " has-event" : ""}`}
          type="button"
          onClick={onEditStreak}
          aria-label={streakEvent ? `编辑坚持事件${streakEvent.name}` : "添加坚持事件"}
        >
          {streakEvent ? (
            <>
              <span className="streak-square__label"><Flame size={13} /> {streakEvent.name}已坚持</span>
              <strong>{days}</strong>
              <small>天</small>
            </>
          ) : (
            <>
              <Plus size={19} />
              <span>添加坚持事件</span>
              <small>例如健身</small>
            </>
          )}
        </button>
      </div>
    </header>
  );
}