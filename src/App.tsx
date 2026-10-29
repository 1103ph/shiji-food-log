import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./app/AppProvider";
import { AppLayout } from "./components/AppLayout";
import { todayKey } from "./domain/date";
import { DayPage } from "./pages/DayPage";
import { FoodsPage } from "./pages/FoodsPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { ProfilePage } from "./pages/ProfilePage";

const HistoryPage = lazy(() => import("./pages/HistoryPage").then((module) => ({ default: module.HistoryPage })));

function LoadingScreen() {
  return (
    <main className="loading-screen" aria-label="正在加载">
      <div className="loading-mark">食</div>
      <p>正在打开你的饮食记录…</p>
    </main>
  );
}

function PageLoading() {
  return <div className="empty-card">正在加载趋势图…</div>;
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
        <Route path="/today" element={<Navigate to={`/day/${todayKey()}`} replace />} />
        <Route path="/day/:date" element={<DayPage />} />
        <Route
          path="/history"
          element={
            <Suspense fallback={<PageLoading />}>
              <HistoryPage />
            </Suspense>
          }
        />
        <Route path="/foods" element={<FoodsPage />} />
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