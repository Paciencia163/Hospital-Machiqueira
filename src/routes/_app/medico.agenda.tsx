import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { toast } from "sonner";
import { CalendarDays, Clock, User2, FileText } from "lucide-react";

export const Route = createFileRoute("/_app/medico/agenda")({ component: AgendaMedico });

type Estado = "pendente" | "confirmada" | "cancelada" | "concluida";

function AgendaMedico() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [editing, setEditing] = useState<any | null>(null);

  const { data: medico } = useQuery({
    queryKey: ["my-medico", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("medicos").select("id").eq("user_id", user!.id).maybeSingle();
      return data;
    },
  });

  const { data: consultas, isLoading } = useQuery({
    queryKey: ["agenda", medico?.id, date],
    enabled: !!medico?.id,
    queryFn: async () => {
      const { data } = await supabase.from("consultas")
        .select("id, hora_consulta, estado, motivo, observacoes_medicas, paciente_id, especialidades(nome), profiles!consultas_paciente_id_fkey(nome_completo, telefone)")
        .eq("medico_id", medico!.id)
        .eq("data_consulta", date)
        .order("hora_consulta");
      return data ?? [];
    },
  });

  const save = async (estado: Estado, observacoes: string) => {
    const { error } = await supabase.from("consultas")
      .update({ estado, observacoes_medicas: observacoes })
      .eq("id", editing.id);
    if (error) return toast.error(error.message);
    toast.success("Consulta atualizada");
    setEditing(null);
    qc.invalidateQueries({ queryKey: ["agenda"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Agenda diária</h1>
          <p className="text-sm text-muted-foreground">Pacientes marcados para o dia selecionado</p>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
        </div>
      </div>

      {!medico ? (
        <Card className="p-12 text-center text-muted-foreground">Perfil de médico ainda não configurado pelo administrador.</Card>
      ) : isLoading ? (
        <p className="text-muted-foreground">A carregar...</p>
      ) : consultas && consultas.length > 0 ? (
        <div className="grid gap-3">
          {consultas.map((c: any) => (
            <Card key={c.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-lg">{c.hora_consulta?.slice(0, 5)}</p>
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <User2 className="h-3.5 w-3.5 text-muted-foreground" />
                      {c.profiles?.nome_completo}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {c.especialidades?.nome}{c.profiles?.telefone ? ` · ${c.profiles.telefone}` : ""}
                    </p>
                    {c.motivo && <p className="mt-1 text-xs italic text-muted-foreground">"{c.motivo}"</p>}
                    {c.observacoes_medicas && (
                      <p className="mt-2 flex items-start gap-1 rounded-md bg-muted/50 p-2 text-xs">
                        <FileText className="mt-0.5 h-3 w-3 shrink-0" /> {c.observacoes_medicas}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={
                    c.estado === "confirmada" ? "default" :
                    c.estado === "concluida" ? "outline" :
                    c.estado === "cancelada" ? "destructive" : "secondary"
                  }>{c.estado}</Badge>
                  <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Atualizar</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center text-muted-foreground">Sem consultas marcadas para esta data.</Card>
      )}

      <EditDialog editing={editing} onClose={() => setEditing(null)} onSave={save} />
    </div>
  );
}

function EditDialog({ editing, onClose, onSave }: { editing: any; onClose: () => void; onSave: (estado: Estado, obs: string) => void }) {
  const [estado, setEstado] = useState<Estado>("confirmada");
  const [obs, setObs] = useState("");

  useEffect(() => {
    if (editing) { setEstado(editing.estado); setObs(editing.observacoes_medicas ?? ""); }
  }, [editing]);

  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Atualizar consulta</DialogTitle>
        </DialogHeader>
        {editing && (
          <div className="space-y-4">
            <div className="rounded-md bg-muted/50 p-3 text-sm">
              <p className="font-medium">{editing.profiles?.nome_completo}</p>
              <p className="text-xs text-muted-foreground">{editing.hora_consulta?.slice(0,5)} · {editing.especialidades?.nome}</p>
            </div>
            <div className="space-y-2">
              <Label>Estado</Label>
              <Select value={estado} onValueChange={(v) => setEstado(v as Estado)} defaultValue={editing.estado}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="confirmada">Confirmada</SelectItem>
                  <SelectItem value="concluida">Concluída</SelectItem>
                  <SelectItem value="cancelada">Cancelada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Observações clínicas</Label>
              <Textarea rows={5} value={obs} defaultValue={editing.observacoes_medicas ?? ""} onChange={(e) => setObs(e.target.value)} placeholder="Sintomas, diagnóstico, prescrição..." />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave(estado, obs)}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
