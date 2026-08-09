import { Link, useLocation } from "@tanstack/react-router";
import { Home, Target, Receipt, BarChart3, Store } from "lucide-react";

const items = [
  { to: "/", label: "Jardín", icon: Home },
  { to: "/metas", label: "Metas", icon: Target },
  { to: "/historial", label: "Historial", icon: Receipt },
  { to: "/reportes", label: "Reportes", icon: BarChart3 },
  { to: "/tienda", label: "Tienda", icon: Store },
] as const;


export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-paper/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
      aria-label="Navegación principal"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-2 pb-1">
        {items.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                className="group flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors"
              >
                <span
                  className={`grid h-9 w-11 place-items-center rounded-2xl transition-all duration-300 ${
                    active
                      ? "bg-sage/20 text-sage-deep"
                      : "text-earth-soft group-hover:text-earth"
                  }`}
                >
                  <Icon
                    className={`h-[19px] w-[19px] transition-transform ${
                      active ? "scale-110" : ""
                    }`}
                    strokeWidth={active ? 2.2 : 1.8}
                  />
                </span>
                <span
                  className={
                    active ? "text-sage-deep" : "text-earth-soft"
                  }
                >
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
