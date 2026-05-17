import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/Logo";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/hooks/use-auth";
import {
  CalendarPlus, ListOrdered, FileText, History, ArrowRight,
  Stethoscope, Baby, Flower2, HeartPulse, Bone, Sparkles, ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/")({ component: Landing });

const SPECS = [
  { icon: Stethoscope, name: "Clínica Geral" },
  { icon: Baby, name: "Pediatria" },
  { icon: Flower2, name: "Ginecologia" },
  { icon: HeartPulse, name: "Cardiologia" },
  { icon: Bone, name: "Ortopedia" },
  { icon: Sparkles, name: "Dermatologia" },
];

function Landing() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const nav = useNavigate();
  useEffect(() => { if (!loading && user) nav({ to: "/dashboard" }); }, [user, loading, nav]);

  const features = [
    { icon: CalendarPlus, title: t("landing.f1Title"), desc: t("landing.f1Desc") },
    { icon: ListOrdered, title: t("landing.f2Title"), desc: t("landing.f2Desc") },
    { icon: FileText, title: t("landing.f3Title"), desc: t("landing.f3Desc") },
    { icon: History, title: t("landing.f4Title"), desc: t("landing.f4Desc") },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <Link to="/auth"><Button variant="ghost">{t("nav.login")}</Button></Link>
          <Link to="/auth" search={{ tab: "signup" } as any}><Button>{t("nav.signup")}</Button></Link>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              {t("app.hospital")}
            </div>
            <h1 className="font-display text-5xl leading-tight text-foreground md:text-6xl">{t("landing.heroTitle")}</h1>
            <p className="mt-5 text-lg text-muted-foreground">{t("landing.heroSub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" search={{ tab: "signup" } as any}>
                <Button size="lg" className="gradient-primary shadow-medical">
                  {t("landing.cta")} <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <a href="#especialidades"><Button size="lg" variant="outline">{t("landing.secondary")}</Button></a>
            </div>
          </div>
          <div className="relative animate-in fade-in zoom-in-95 duration-700">
            <div className="aspect-square rounded-3xl gradient-hero p-10 shadow-medical">
              <div className="grid h-full grid-cols-2 gap-4">
                {[CalendarPlus, HeartPulse, FileText, Stethoscope].map((Icon, i) => (
                  <div key={i} className="flex items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                    <Icon className="h-12 w-12 text-white" strokeWidth={1.5} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="font-display text-3xl text-foreground md:text-4xl">{t("landing.featuresTitle")}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <Card key={i} className="h-full gradient-card border-border p-6 shadow-elegant transition-shadow hover:shadow-medical">
              <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="especialidades" className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="font-display text-3xl text-foreground md:text-4xl">{t("landing.specialtiesTitle")}</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {SPECS.map((s, i) => (
            <Card key={i} className="flex items-center gap-4 p-5 transition-colors hover:border-primary/40">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-accent text-accent-foreground">
                <s.icon className="h-6 w-6" />
              </div>
              <span className="font-medium text-foreground">{s.name}</span>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-7xl px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {t("app.hospital")} · SISCON-MAXIQUEIRA
        </div>
      </footer>
    </div>
  );
}
