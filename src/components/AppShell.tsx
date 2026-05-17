import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth, useHighestRole } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { Logo } from "./Logo";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import {
  LayoutDashboard, CalendarPlus, CalendarDays, Users2, Stethoscope,
  ListOrdered, FileText, UserCircle, LogOut, BarChart3, ClipboardList, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem { to: string; label: string; icon: React.ComponentType<{ className?: string }>; }

export function AppShell() {
  const { t } = useTranslation();
  const { user, profile, roles, loading, signOut } = useAuth();
  const role = useHighestRole(roles);
  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (!loading && !user) nav({ to: "/auth", search: { redirect: loc.pathname } as any });
  }, [user, loading, nav, loc.pathname]);

  if (loading || !user) {
    return <div className="grid min-h-screen place-items-center text-muted-foreground">{t("common.loading")}</div>;
  }

  const items: NavItem[] = role === "admin"
    ? [
        { to: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
        { to: "/admin/consultas", label: t("nav.appointments"), icon: CalendarDays },
        { to: "/admin/medicos", label: t("nav.doctors"), icon: Stethoscope },
        { to: "/admin/especialidades", label: t("nav.specialties"), icon: ClipboardList },
        { to: "/admin/pacientes", label: t("nav.patients"), icon: Users2 },
        { to: "/admin/fila", label: t("nav.queue"), icon: ListOrdered },
        { to: "/admin/relatorios", label: t("nav.reports"), icon: BarChart3 },
        { to: "/admin/logs", label: t("nav.logs"), icon: Activity },
      ]
    : role === "medico"
    ? [
        { to: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
        { to: "/medico/agenda", label: t("nav.agenda"), icon: CalendarDays },
        { to: "/medico/pacientes", label: t("nav.patients"), icon: Users2 },
        { to: "/perfil", label: t("nav.profile"), icon: UserCircle },
      ]
    : [
        { to: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
        { to: "/agendar", label: t("nav.schedule"), icon: CalendarPlus },
        { to: "/consultas", label: t("nav.appointments"), icon: CalendarDays },
        { to: "/fila", label: t("nav.queue"), icon: ListOrdered },
        { to: "/documentos", label: t("nav.documents"), icon: FileText },
        { to: "/perfil", label: t("nav.profile"), icon: UserCircle },
      ];

  const initials = (profile?.nome_completo ?? user.email ?? "U").split(" ").map(s => s[0]).slice(0,2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar md:flex md:flex-col">
        <div className="border-b border-sidebar-border p-5">
          <Link to="/dashboard"><Logo /></Link>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {items.map((it) => {
            const active = loc.pathname === it.to || loc.pathname.startsWith(it.to + "/");
            return (
              <Link key={it.to} to={it.to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-elegant"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60"
                )}
              >
                <it.icon className="h-4 w-4" />
                {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <Avatar className="h-9 w-9"><AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{initials}</AvatarFallback></Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{profile?.nome_completo}</p>
              <p className="truncate text-xs text-muted-foreground capitalize">{role}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="mt-2 w-full justify-start" onClick={async () => { await signOut(); nav({ to: "/" }); }}>
            <LogOut className="mr-2 h-4 w-4" /> {t("nav.logout")}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur md:px-8">
          <div className="md:hidden"><Logo /></div>
          <div className="hidden md:block"><h1 className="font-display text-xl text-foreground">{t("app.hospital")}</h1></div>
          <div className="flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
        {/* Mobile bottom nav */}
        <nav className="sticky bottom-0 grid grid-cols-5 border-t border-border bg-background/95 backdrop-blur md:hidden">
          {items.slice(0, 5).map((it) => {
            const active = loc.pathname === it.to;
            return (
              <Link key={it.to} to={it.to} className={cn("flex flex-col items-center gap-1 py-2 text-[10px]", active ? "text-primary" : "text-muted-foreground")}>
                <it.icon className="h-5 w-5" />
                <span className="truncate">{it.label.split(" ")[0]}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
