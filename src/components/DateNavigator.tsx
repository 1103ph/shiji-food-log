import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, formatDateLabel, formatFullDate } from "../domain/date";

interface DateNavigatorProps {
  date: string;
  maxDate: string;
  onChange: (date: string) => void;
}

export function DateNavigator({ date, maxDate, onChange }: DateNavigatorProps) {
  return (
    <div className="date-navigator">
      <button className="icon-button date-navigator__arrow" type="button" onClick={() => onChange(addDays(date, -1))} aria-label="前一天">
        <ChevronLeft size={20} />
      </button>
      <label className="date-navigator__center">
        <span>{formatDateLabel(date)}</span>
        <small>{formatFullDate(date)}</small>
        <input
          aria-label="选择日期"
          type="date"
          value={date}
          max={maxDate}
          onChange={(event) => {
            if (event.target.value) onChange(event.target.value);
          }}
        />
      </label>
      <button
        className="icon-button date-navigator__arrow"
        type="button"
        onClick={() => onChange(addDays(date, 1))}
        disabled={date >= maxDate}
        aria-label="后一天"
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
}