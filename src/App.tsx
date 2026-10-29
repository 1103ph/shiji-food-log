import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./app/AppProvider";
import { AppLayout } from "./components/AppLayout";
import { OnboardingPage } from "./pages/OnboardingPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { ProfilePage } from "./pages/ProfilePage";

function LoadingScreen() {
  return (
    <main className="loading-screen" aria-label="正在加载">
      <div className="loading-mark">食</div>
      <p>正在打开你的饮食记录…</p>
    </main>
  );
}

function ProtectedLayout() {
  const { loading, profile } = useApp();
  if (loading) return <LoadingScreen />;
  if (!profile) return <Navigate to="/onboarding" replace />;
  return <AppLayout />;
}

function OnboardingRoute() {
  const { loading, profile } = useApp();
  if (loading) return <LoadingScreen />;
  if (profile) return <Navigate to="/today" replace />;
  return <OnboardingPage />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/onboarding" element={<OnboardingRoute />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/today" element={<PlaceholderPage eyebrow="每日记录" title="今日" description="按餐次记录今天的饮食。" />} />
        <Route path="/day/:date" element={<PlaceholderPage eyebrow="每日记录" title="饮食详情" description="查看和修改这一天的记录。" />} />
        <Route path="/history" element={<PlaceholderPage eyebrow="趋势回顾" title="历史" description="查看过去记录和营养趋势。" />} />
        <Route path="/foods" element={<PlaceholderPage eyebrow="我的食物" title="食物" description="管理常用食物和营养数据。" />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/today" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}