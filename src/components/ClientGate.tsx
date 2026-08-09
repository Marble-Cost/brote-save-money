import { useEffect, useState, type ReactNode } from "react";

/** Renders children only after client mount to avoid SSR/hydration issues. */
export function ClientGate({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <>{fallback}</>;
  return <>{children}</>;
}
