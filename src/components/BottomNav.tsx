import { Apple, ChartNoAxesColumnIncreasing, SunMedium, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";
import { todayKey } from "../domain/date";

export function BottomNav() {
  const items = [
    { to: `/day/${todayKey()}`, label: "今日", icon: SunMedium, end: true },
    { to: "/history", label: "历史", icon: ChartNoAxesColumnIncreasing, end: true },
    { to: "/foods", label: "食物", icon: Apple, end: true },
    { to: "/profile", label: "我的", icon: UserRound, end: true },
  ];

  return (
    <nav className="bottom-nav" aria-label="主导航">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.label}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `bottom-nav__item${isActive ? " is-active" : ""}`}
          >
            <Icon aria-hidden="true" size={21} strokeWidth={2} />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}