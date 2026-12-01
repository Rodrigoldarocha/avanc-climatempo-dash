import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useCurrentTime } from "@/hooks/useCurrentTime";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileMenu } from "./MobileMenu";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { ApiStatusIndicator } from "@/components/weather/ApiStatusIndicator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import logo from "@/assets/logo-avanco.png";

interface HeaderProps {
  onOpenAlerts?: () => void;
  onRefresh?: () => void;
}

export const Header = ({ onRefresh }: HeaderProps) => {
  const { time, dateShort } = useCurrentTime();
  const isMobile = useIsMobile();

  return (
    <header className="chrome sticky top-0 z-40 w-full border-b">
      <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center gap-2 px-3 sm:px-6 lg:px-8">
        {!isMobile && <SidebarTrigger className="-ml-1 h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground" />}

        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={logo}
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-sm object-cover"
          />
          <div className="min-w-0 leading-tight">
            <p className="data-label truncate">Grupo Avanço</p>
            <p className="truncate text-sm font-semibold tracking-tight">Clima operacional</p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {!isMobile && (
            <>
              <span className="hidden items-center gap-1.5 text-xs text-muted-foreground md:flex">
                <span className="numeric">{dateShort}</span>
                <span aria-hidden="true" className="text-subtle">·</span>
                <span className="numeric">{time}</span>
              </span>
              <ApiStatusIndicator compact />
              <GoogleAuthButton />
              <ThemeToggle />
            </>
          )}

          {isMobile && <MobileMenu onRefresh={onRefresh} />}
        </div>
      </div>
    </header>
  );
};
