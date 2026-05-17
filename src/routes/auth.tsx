import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/Logo";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  validateSearch: (s: Record<string, unknown>) => ({
    tab: (s.tab as "login" | "signup" | "reset") ?? "login",
    redirect: (s.redirect as string) ?? "/dashboard",
  }),
});

const loginSchema = z.object({
  email: z.string().trim().email("Email inválido").max(255),
  password: z.string().min(6, "Mínimo 6 caracteres").max(100),
});
const signupSchema = loginSchema.extend({
  nome_completo: z.string().trim().min(3, "Nome muito curto").max(120),
  telefone: z.string().trim().max(30).optional().or(z.literal("")),
});

function AuthPage() {
  const { t } = useTranslation();
  const { tab, redirect } = Route.useSearch();
  const { user } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<"login" | "signup" | "reset">(tab);

  useEffect(() => { if (user) nav({ to: redirect as any }); }, [user, nav, redirect]);

  const onLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Sessão iniciada"); nav({ to: redirect as any }); }
  };

  const onSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signupSchema.safeParse({
      email: fd.get("email"), password: fd.get("password"),
      nome_completo: fd.get("nome_completo"), telefone: fd.get("telefone"),
    });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { nome_completo: parsed.data.nome_completo, telefone: parsed.data.telefone },
      },
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else toast.success("Conta criada! Verifique o seu email para confirmar.");
  };

  const onReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    if (!email) return;
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else toast.success("Email de recuperação enviado");
  };

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden md:flex md:flex-col gradient-hero p-10 text-white">
        <Logo className="text-white [&_*]:text-white" />
        <div className="my-auto">
          <h2 className="font-display text-4xl leading-tight">{t("landing.heroTitle")}</h2>
          <p className="mt-4 text-white/85">{t("landing.heroSub")}</p>
        </div>
        <p className="text-xs text-white/70">© {new Date().getFullYear()} {t("app.hospital")}</p>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between border-b border-border p-4 md:hidden">
          <Logo />
          <div className="flex gap-1"><LanguageToggle /><ThemeToggle /></div>
        </div>
        <div className="hidden items-center justify-end gap-1 p-4 md:flex">
          <LanguageToggle /><ThemeToggle />
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-8">
          <Card className="w-full p-6 shadow-elegant md:p-8">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">{t("nav.login")}</TabsTrigger>
                <TabsTrigger value="signup">{t("nav.signup")}</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-6">
                <h2 className="font-display text-2xl text-foreground">{t("auth.welcome")}</h2>
                <p className="mb-5 text-sm text-muted-foreground">{t("auth.welcomeSub")}</p>
                <form onSubmit={onLogin} className="space-y-4">
                  <div><Label htmlFor="email">{t("auth.email")}</Label><Input id="email" name="email" type="email" required maxLength={255} autoComplete="email" /></div>
                  <div><Label htmlFor="password">{t("auth.password")}</Label><Input id="password" name="password" type="password" required minLength={6} maxLength={100} autoComplete="current-password" /></div>
                  <Button type="submit" className="w-full gradient-primary" disabled={busy}>
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t("auth.submitLogin")}
                  </Button>
                  <button type="button" onClick={() => setActiveTab("reset")} className="block text-center text-sm text-primary hover:underline w-full">
                    {t("auth.forgotPassword")}
                  </button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="mt-6">
                <h2 className="font-display text-2xl text-foreground">{t("auth.createAccount")}</h2>
                <p className="mb-5 text-sm text-muted-foreground">{t("auth.createSub")}</p>
                <form onSubmit={onSignup} className="space-y-4">
                  <div><Label htmlFor="nome_completo">{t("auth.fullName")}</Label><Input id="nome_completo" name="nome_completo" required maxLength={120} /></div>
                  <div><Label htmlFor="telefone">{t("auth.phone")}</Label><Input id="telefone" name="telefone" type="tel" maxLength={30} /></div>
                  <div><Label htmlFor="email-s">{t("auth.email")}</Label><Input id="email-s" name="email" type="email" required maxLength={255} autoComplete="email" /></div>
                  <div><Label htmlFor="password-s">{t("auth.password")}</Label><Input id="password-s" name="password" type="password" required minLength={6} maxLength={100} autoComplete="new-password" /></div>
                  <Button type="submit" className="w-full gradient-primary" disabled={busy}>
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t("auth.submitSignup")}
                  </Button>
                </form>
              </TabsContent>

              {activeTab === "reset" && (
                <div className="mt-6">
                  <h2 className="font-display text-2xl text-foreground">{t("auth.resetTitle")}</h2>
                  <p className="mb-5 text-sm text-muted-foreground">{t("auth.resetSub")}</p>
                  <form onSubmit={onReset} className="space-y-4">
                    <div><Label htmlFor="email-r">{t("auth.email")}</Label><Input id="email-r" name="email" type="email" required maxLength={255} /></div>
                    <Button type="submit" className="w-full" disabled={busy}>
                      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t("auth.sendReset")}
                    </Button>
                    <button type="button" onClick={() => setActiveTab("login")} className="block w-full text-center text-sm text-primary hover:underline">
                      {t("auth.backToLogin")}
                    </button>
                  </form>
                </div>
              )}
            </Tabs>
            <div className="mt-6 text-center text-xs text-muted-foreground">
              <Link to="/" className="hover:underline">← Voltar à página inicial</Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
