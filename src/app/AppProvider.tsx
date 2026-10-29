import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { repository } from "../data/repository";
import type { Profile } from "../domain/types";

interface ToastMessage {
  id: number;
  message: string;
  tone: "default" | "error";
}

interface AppContextValue {
  profile: Profile | null | undefined;
  loading: boolean;
  toast: ToastMessage | null;
  showToast: (message: string, tone?: ToastMessage["tone"]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const profile = useLiveQuery(() => repository.getProfile(), []);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, tone: ToastMessage["tone"] = "default") => {
    toastId.current += 1;
    setToast({ id: toastId.current, message, tone });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    navigator.storage?.persist?.().catch(() => undefined);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      profile,
      loading: profile === undefined,
      toast,
      showToast,
    }),
    [profile, toast, showToast],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp 必须在 AppProvider 内使用");
  return value;
}