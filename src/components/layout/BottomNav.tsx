import { cn } from "@/lib/utils";
import { LayoutDashboard, Grid3X3, Siren } from "lucide-react";

export type BottomNavTab = "dashboard" | "grid" | "alerts";

interface BottomNavProps {
  activeTab: BottomNavTab;
  onTabChange: (tab: BottomNavTab) => void;
  alertCount?: number;
}

const tabs = [
  { id: "dashboard" as BottomNavTab, label: "Painel", icon: LayoutDashboard },
  { id: "grid" as BottomNavTab, label: "Locais", icon: Grid3X3 },
  { id: "alerts" as BottomNavTab, label: "Alertas", icon: Siren },
];

export const BottomNav = ({ activeTab, onTabChange, alertCount = 0 }: BottomNavProps) => {
  return (
    <nav
      aria-label="Navegação principal"
      className="chrome fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-16 w-full max-w-md items-stretch px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              aria-label={tab.label}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-sm text-xs transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-0 h-0.5 w-8 rounded-full",
                  isActive ? "bg-primary" : "bg-transparent",
                )}
              />
              <span className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {tab.id === "alerts" && alertCount > 0 && (
                  <span className="numeric absolute -right-2 -top-1.5 min-w-[16px] rounded-full bg-destructive px-1 text-xs font-semibold leading-4 text-destructive-foreground">
                    {alertCount}
                  </span>
                )}
              </span>
              <span className={cn(isActive && "font-medium")}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
