import { Outlet } from "react-router-dom";
import { BottomNav } from "./BottomNav";
import { useApp } from "../app/AppProvider";

export function AppLayout() {
  const { toast } = useApp();

  return (
    <div className="app-frame">
      <main className="app-content">
        <Outlet />
      </main>
      <BottomNav />
      {toast ? (
        <div className={`toast${toast.tone === "error" ? " toast--error" : ""}`} role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}