import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { LayoutDashboard, Grid3X3, Siren, Cloud, Clock, Calendar, History, HelpCircle, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export type SidebarPage = "dashboard" | "grid" | "alerts" | "current" | "hourly" | "daily" | "history";

interface AppSidebarProps {
  current: SidebarPage;
  onSelect: (page: SidebarPage) => void;
  alertCount?: number;
}

const primary = [
  { id: "dashboard" as SidebarPage, label: "Painel", icon: LayoutDashboard },
  { id: "grid" as SidebarPage, label: "Locais", icon: Grid3X3 },
  { id: "alerts" as SidebarPage, label: "Alertas", icon: Siren },
];

const forecast = [
  { id: "current" as SidebarPage, label: "Clima atual", icon: Cloud },
  { id: "hourly" as SidebarPage, label: "72 horas", icon: Clock },
  { id: "daily" as SidebarPage, label: "15 dias", icon: Calendar },
  { id: "history" as SidebarPage, label: "Histórico", icon: History },
];

export function AppSidebar({ current, onSelect, alertCount = 0 }: AppSidebarProps) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const renderItem = (item: { id: SidebarPage; label: string; icon: typeof Cloud }) => {
    const Icon = item.icon;
    const isActive = current === item.id;
    return (
      <SidebarMenuItem key={item.id}>
        <SidebarMenuButton
          onClick={() => onSelect(item.id)}
          isActive={isActive}
          tooltip={item.label}
          className={cn(
            "h-9 gap-2.5 rounded-sm border-l-2 text-sm",
            isActive
              ? "border-primary bg-surface-2 font-medium text-foreground"
              : "border-transparent text-muted-foreground hover:bg-surface-2 hover:text-foreground",
          )}
        >
          <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          {!collapsed && <span className="flex-1 text-left">{item.label}</span>}
          {!collapsed && item.id === "alerts" && alertCount > 0 && (
            <span className="numeric ml-auto rounded-full bg-destructive px-1.5 text-xs font-semibold leading-5 text-destructive-foreground">
              {alertCount}
            </span>
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-surface-1">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="data-label">Operação</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{primary.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="data-label">Previsão</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{forecast.map(renderItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {!collapsed && (
        <div className="mt-auto space-y-1 border-t border-border p-2">
          <Link
            to="/faq"
            className="flex h-9 items-center gap-2.5 rounded-sm px-2 text-sm text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <HelpCircle className="h-[18px] w-[18px]" aria-hidden="true" />
            Ajuda
          </Link>
          <Link
            to="/contato"
            className="flex h-9 items-center gap-2.5 rounded-sm px-2 text-sm text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
            Contato
          </Link>
        </div>
      )}
    </Sidebar>
  );
}
