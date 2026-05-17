import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth, useHighestRole } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { toast } from "sonner";
import { X } from "lucide-react";

export const Route = createFileRoute("/_app/consultas")({ component: Consultas });

function Consultas() {
  const { t } = useTranslation();
  const { user, roles } = useAuth();
  const role = useHighestRole(roles);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["consultas-list", user?.id, role],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("consultas")
        .select("id, data_consulta, hora_consulta, estado, motivo, especialidades(nome), medicos(profiles(nome_completo)), profiles!consultas_paciente_id_fkey(nome_completo)")
        .order("data_consulta", { ascending: false });
      if (role === "paciente") q = q.eq("paciente_id", user!.id);
      const { data } = await q;
      return data ?? [];
    },
  });

  const cancelar = async (id: string) => {
    const { error } = await supabase.from("consultas").update({ estado: "cancelada", cancelada_por: user!.id }).eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Consulta cancelada"); qc.invalidateQueries({ queryKey: ["consultas-list"] }); }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">{t("nav.appointments")}</h1>
      {isLoading ? <p className="text-muted-foreground">{t("common.loading")}</p> :
        data && data.length > 0 ? (
          <div className="space-y-3">
            {data.map((c: any) => (
              <Card key={c.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-semibold">{c.especialidades?.nome}</p>
                  <p className="text-sm text-muted-foreground">
                    Dr. {c.medicos?.profiles?.nome_completo} · {format(new Date(c.data_consulta), "dd/MM/yyyy")} {c.hora_consulta?.slice(0,5)}
                  </p>
                  {c.motivo && <p className="mt-1 text-xs text-muted-foreground">{c.motivo}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={c.estado === "confirmada" ? "default" : c.estado === "cancelada" ? "destructive" : "secondary"}>
                    {t(`common.${c.estado}`)}
                  </Badge>
                  {(c.estado === "pendente" || c.estado === "confirmada") && (
                    <Button size="sm" variant="ghost" onClick={() => cancelar(c.id)}><X className="h-4 w-4" /></Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : <Card className="p-12 text-center text-muted-foreground">{t("dashboard.noUpcoming")}</Card>
      }
    </div>
  );
}
