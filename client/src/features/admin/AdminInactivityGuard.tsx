import { useEffect, useRef, ReactNode } from "react";
import { useNavigate } from "react-router-dom";

const INACTIVITY_LIMIT_MS = 10 * 30 * 1000; 

interface AdminInactivityGuardProps {
  children: ReactNode;
  onLogout?: () => void; 
  redirectTo?: string;   
}

export function AdminInactivityGuard({
  children,
  onLogout,
  redirectTo = "/adnim",
}: AdminInactivityGuardProps) {
  const navigate = useNavigate();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const doLogout = () => {
      
      localStorage.removeItem("adminToken");
      sessionStorage.removeItem("adminToken");
      onLogout?.(); 
      navigate(redirectTo);
    };

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(doLogout, INACTIVITY_LIMIT_MS);
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, resetTimer));
    resetTimer();

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [navigate, redirectTo, onLogout]);

  return <>{children}</>;
}