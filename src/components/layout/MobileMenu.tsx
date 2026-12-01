import { Menu, RefreshCw, Moon, Sun, HelpCircle, Mail, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useTheme } from "@/components/theme/ThemeProvider";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { useApiStatus } from "@/hooks/useApiStatus";
import { useCurrentTime } from "@/hooks/useCurrentTime";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { useState } from "react";

interface MobileMenuProps {
  onRefresh?: () => void;
}

export function MobileMenu({ onRefresh }: MobileMenuProps) {
  const { theme, setTheme } = useTheme();
  const { isOnline } = useApiStatus();
  const { full } = useCurrentTime();
  const [open, setOpen] = useState(false);

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const links = [
    { to: "/faq", label: "Ajuda e perguntas frequentes", icon: HelpCircle },
    { to: "/contato", label: "Falar com a equipe", icon: Mail },
    { to: "/politica-de-privacidade", label: "Política de privacidade", icon: Shield },
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 text-muted-foreground hover:text-foreground"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-72 flex-col gap-0 p-0">
        <SheetHeader className="border-b border-border p-4 text-left">
          <SheetTitle className="text-sm font-semibold">Menu</SheetTitle>
          <p className="text-xs text-muted-foreground capitalize">{full}</p>
        </SheetHeader>

        <div className="flex-1 space-y-4 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                isOnline ? "bg-data-ok" : "bg-destructive",
              )}
              aria-hidden="true"
            />
            {isOnline ? "API de clima online" : "API de clima offline"}
          </div>

          <div className="space-y-1">
            <Button
              variant="ghost"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="h-11 w-full justify-start gap-3 px-2 font-normal"
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
              {isDark ? "Modo claro" : "Modo escuro"}
            </Button>

            {onRefresh && (
              <Button
                variant="ghost"
                onClick={() => {
                  onRefresh();
                  setOpen(false);
                }}
                className="h-11 w-full justify-start gap-3 px-2 font-normal"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Atualizar dados
              </Button>
            )}
          </div>

          <nav aria-label="Links úteis" className="space-y-1 border-t border-border pt-3">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="flex h-11 items-center gap-3 rounded-sm px-2 text-sm text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                <link.icon className="h-4 w-4" aria-hidden="true" />
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="border-t border-border p-4">
          <GoogleAuthButton variant="full" onDone={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
