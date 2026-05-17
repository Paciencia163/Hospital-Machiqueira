import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { format } from "date-fns";
import { CalendarPlus, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/_app/agendar")({ component: Agendar });

function Agendar() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [especialidadeId, setEsp] = useState<string>("");
  const [medicoId, setMed] = useState<string>("");
  const [data, setData] = useState<Date | undefined>();
  const [hora, setHora] = useState<string>("");
  const [motivo, setMotivo] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: especialidades } = useQuery({
    queryKey: ["especialidades"],
    queryFn: async () => (await supabase.from("especialidades").select("*").eq("ativo", true).order("nome")).data ?? [],
  });
  const { data: medicos } = useQuery({
    queryKey: ["medicos", especialidadeId],
    enabled: !!especialidadeId,
    queryFn: async () => (await supabase.from("medicos")
      .select("id, biografia, anos_experiencia, profiles(nome_completo)")
      .eq("especialidade_id", especialidadeId).eq("ativo", true)).data ?? [],
  });

  // Generate simple time slots 08:00-17:00 every 30min
  const slots = Array.from({ length: 18 }, (_, i) => {
    const h = 8 + Math.floor(i / 2); const m = i % 2 ? "30" : "00";
    return `${String(h).padStart(2, "0")}:${m}`;
  });

  const submit = async () => {
    if (!especialidadeId || !medicoId || !data || !hora) {
      toast.error("Preencha todos os campos"); return;
    }
    setBusy(true);
    const { error } = await supabase.from("consultas").insert({
      paciente_id: user!.id,
      medico_id: medicoId,
      especialidade_id: especialidadeId,
      data_consulta: format(data, "yyyy-MM-dd"),
      hora_consulta: hora + ":00",
      motivo: motivo.slice(0, 500) || null,
      estado: "pendente",
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Consulta agendada — aguarda confirmação"); nav({ to: "/consultas" } as any); }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl">Agendar consulta</h1>
        <p className="text-sm text-muted-foreground">Escolha a especialidade, médico, data e hora</p>
      </div>

      <Card className="p-6 space-y-5">
        <div>
          <Label>1. Especialidade</Label>
          <Select value={especialidadeId} onValueChange={(v) => { setEsp(v); setMed(""); }}>
            <SelectTrigger><SelectValue placeholder="Selecione uma especialidade" /></SelectTrigger>
            <SelectContent>
              {especialidades?.map((e) => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {especialidadeId && (
          <div>
            <Label>2. Médico</Label>
            <Select value={medicoId} onValueChange={setMed}>
              <SelectTrigger><SelectValue placeholder={(medicos?.length ?? 0) === 0 ? "Sem médicos disponíveis" : "Selecione um médico"} /></SelectTrigger>
              <SelectContent>
                {medicos?.map((m: any) => (
                  <SelectItem key={m.id} value={m.id}>Dr. {m.profiles?.nome_completo}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {medicos?.length === 0 && <p className="mt-2 text-xs text-muted-foreground">Ainda não há médicos cadastrados nesta especialidade. Contacte a administração.</p>}
          </div>
        )}

        {medicoId && (
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>3. Data</Label>
              <Calendar mode="single" selected={data} onSelect={setData}
                disabled={(d) => d < new Date(new Date().setHours(0,0,0,0))}
                className="rounded-md border" />
            </div>
            <div>
              <Label>4. Hora</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {slots.map((s) => (
                  <Button key={s} type="button" variant={hora === s ? "default" : "outline"} size="sm" onClick={() => setHora(s)}>{s}</Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {hora && (
          <div>
            <Label htmlFor="motivo">Motivo (opcional)</Label>
            <Textarea id="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} placeholder="Descreva brevemente o motivo da consulta" />
          </div>
        )}

        <Button onClick={submit} disabled={busy || !hora} className="w-full gradient-primary">
          <CalendarPlus className="mr-2 h-4 w-4" /> Confirmar agendamento <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </Card>
    </div>
  );
}
