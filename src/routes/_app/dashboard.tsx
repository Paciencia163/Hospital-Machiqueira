import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth, useHighestRole } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarPlus, CalendarDays, Users2, Stethoscope, ListOrdered, ArrowRight } from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/_app/dashboard")({ component: Dashboard });

function Dashboard() {
  const { t } = useTranslation();
  const { user, profile, roles } = useAuth();
  const role = useHighestRole(roles);

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats", role, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      if (role === "admin") {
        const [c, t1, m, p] = await Promise.all([
          supabase.from("consultas").select("id", { count: "exact", head: true }).eq("data_consulta", today),
          supabase.from("consultas").select("id", { count: "exact", head: true }),
          supabase.from("medicos").select("id", { count: "exact", head: true }).eq("ativo", true),
          supabase.from("profiles").select("id", { count: "exact", head: true }),
        ]);
        return { hoje: c.count ?? 0, total: t1.count ?? 0, medicos: m.count ?? 0, pacientes: p.count ?? 0 };
      }
      const filter = role === "paciente" ? { col: "paciente_id", val: user!.id } : null;
      let q = supabase.from("consultas").select("id", { count: "exact", head: true }).eq("data_consulta", today);
      if (filter) q = q.eq(filter.col, filter.val);
      const { count } = await q;
      return { hoje: count ?? 0, total: 0, medicos: 0, pacientes: 0 };
    },
  });

  const { data: upcoming } = useQuery({
    queryKey: ["upcoming", user?.id, role],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("consultas")
        .select("id, data_consulta, hora_consulta, estado, motivo, especialidades(nome), medicos(profiles(nome_completo))")
        .gte("data_consulta", format(new Date(), "yyyy-MM-dd"))
        .order("data_consulta").order("hora_consulta").limit(5);
      if (role === "paciente") q = q.eq("paciente_id", user!.id);
      const { data } = await q;
      return data ?? [];
    },
  });

  const cards = role === "admin"
    ? [
        { label: t("dashboard.todayAppointments"), value: stats?.hoje ?? 0, icon: CalendarDays, color: "text-primary" },
        { label: t("dashboard.totalAppointments"), value: stats?.total ?? 0, icon: CalendarDays, color: "text-success" },
        { label: t("dashboard.activeDoctors"), value: stats?.medicos ?? 0, icon: Stethoscope, color: "text-primary" },
        { label: t("dashboard.registeredPatients"), value: stats?.pacientes ?? 0, icon: Users2, color: "text-accent-foreground" },
      ]
    : [
        { label: t("dashboard.todayAppointments"), value: stats?.hoje ?? 0, icon: CalendarDays, color: "text-primary" },
      ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">{t("dashboard.welcomeBack")},</p>
        <h1 className="font-display text-3xl text-foreground md:text-4xl">{profile?.nome_completo}</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => (
          <Card key={i} className="gradient-card p-5 shadow-elegant">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">{c.label}</p>
              <c.icon className={`h-5 w-5 ${c.color}`} />
            </div>
            <p className="mt-3 font-display text-3xl text-foreground">{c.value}</p>
          </Card>
        ))}
      </div>

      {role === "paciente" && (
        <Card className="gradient-primary p-6 text-primary-foreground shadow-medical">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl">Pronto para agendar a sua consulta?</h3>
              <p className="mt-1 text-sm text-primary-foreground/85">Escolha a especialidade, médico e horário em poucos cliques.</p>
            </div>
            <Link to="/agendar"><Button variant="secondary" size="lg"><CalendarPlus className="mr-2 h-4 w-4" />{t("dashboard.bookNow")}</Button></Link>
          </div>
        </Card>
      )}

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl">{t("dashboard.upcomingAppointments")}</h3>
          <Link to="/consultas"><Button variant="ghost" size="sm">Ver todas <ArrowRight className="ml-1 h-3 w-3" /></Button></Link>
        </div>
        {upcoming && upcoming.length > 0 ? (
          <div className="space-y-2">
            {upcoming.map((c: any) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="flex items-center gap-4">
                  <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary">
                    <CalendarDays className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium">{c.especialidades?.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      Dr. {c.medicos?.profiles?.nome_completo} · {format(new Date(c.data_consulta), "dd/MM/yyyy")} às {c.hora_consulta?.slice(0,5)}
                    </p>
                  </div>
                </div>
                <Badge variant={c.estado === "confirmada" ? "default" : c.estado === "pendente" ? "secondary" : "outline"}>
                  {t(`common.${c.estado}`)}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid place-items-center py-12 text-center">
            <ListOrdered className="mb-3 h-10 w-10 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">{t("dashboard.noUpcoming")}</p>
          </div>
        )}
      </Card>
    </div>
  );
}
