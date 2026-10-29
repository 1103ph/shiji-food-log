import { Apple, ChartNoAxesColumnIncreasing, SunMedium, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";

const items = [
  { to: "/today", label: "今日", icon: SunMedium },
  { to: "/history", label: "历史", icon: ChartNoAxesColumnIncreasing },
  { to: "/foods", label: "食物", icon: Apple },
  { to: "/profile", label: "我的", icon: UserRound },
];

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="主导航">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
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