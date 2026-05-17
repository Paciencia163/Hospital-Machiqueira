import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { format, subDays } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { FileSpreadsheet, FileText, BarChart3 } from "lucide-react";

export const Route = createFileRoute("/_app/admin/relatorios")({ component: Relatorios });

function Relatorios() {
  const [from, setFrom] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [to, setTo] = useState(format(new Date(), "yyyy-MM-dd"));
  const [esp, setEsp] = useState<string>("all");
  const [estado, setEstado] = useState<string>("all");

  const { data: especialidades } = useQuery({
    queryKey: ["especs"],
    queryFn: async () => (await supabase.from("especialidades").select("id, nome").order("nome")).data ?? [],
  });

  const { data: consultas, isLoading } = useQuery({
    queryKey: ["report", from, to, esp, estado],
    queryFn: async () => {
      let q = supabase.from("consultas")
        .select("id, data_consulta, hora_consulta, estado, motivo, especialidades(nome), medicos(profiles(nome_completo)), profiles!consultas_paciente_id_fkey(nome_completo)")
        .gte("data_consulta", from)
        .lte("data_consulta", to)
        .order("data_consulta", { ascending: false });
      if (esp !== "all") q = q.eq("especialidade_id", esp);
      if (estado !== "all") q = q.eq("estado", estado as any);
      return (await q).data ?? [];
    },
  });

  const rows = (consultas ?? []).map((c: any) => ({
    Data: format(new Date(c.data_consulta), "dd/MM/yyyy"),
    Hora: c.hora_consulta?.slice(0, 5) ?? "",
    Paciente: c.profiles?.nome_completo ?? "",
    Medico: c.medicos?.profiles?.nome_completo ?? "",
    Especialidade: c.especialidades?.nome ?? "",
    Estado: c.estado,
    Motivo: c.motivo ?? "",
  }));

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("SISCON-MAXIQUEIRA · Relatório de Consultas", 14, 18);
    doc.setFontSize(10);
    doc.text(`Período: ${format(new Date(from), "dd/MM/yyyy")} — ${format(new Date(to), "dd/MM/yyyy")}`, 14, 26);
    doc.text(`Total: ${rows.length} consulta(s)`, 14, 32);
    autoTable(doc, {
      startY: 38,
      head: [["Data", "Hora", "Paciente", "Médico", "Especialidade", "Estado"]],
      body: rows.map(r => [r.Data, r.Hora, r.Paciente, r.Medico, r.Especialidade, r.Estado]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [11, 95, 255] },
    });
    doc.save(`relatorio-consultas-${from}-${to}.pdf`);
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Consultas");
    XLSX.writeFile(wb, `relatorio-consultas-${from}-${to}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-3xl">Relatórios</h1>
          <p className="text-sm text-muted-foreground">Exporte consultas filtradas em PDF ou Excel</p>
        </div>
      </div>

      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-5">
          <div className="space-y-1.5">
            <Label>De</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Até</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Especialidade</Label>
            <Select value={esp} onValueChange={setEsp}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {especialidades?.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Estado</Label>
            <Select value={estado} onValueChange={setEstado}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="confirmada">Confirmada</SelectItem>
                <SelectItem value="concluida">Concluída</SelectItem>
                <SelectItem value="cancelada">Cancelada</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <Button variant="outline" onClick={exportPDF} disabled={!rows.length}><FileText className="mr-2 h-4 w-4" />PDF</Button>
            <Button onClick={exportExcel} disabled={!rows.length}><FileSpreadsheet className="mr-2 h-4 w-4" />Excel</Button>
          </div>
        </div>
      </Card>

      <Card className="p-0">
        <div className="border-b p-4">
          <p className="text-sm text-muted-foreground">Resultado: <span className="font-semibold text-foreground">{rows.length}</span> consulta(s)</p>
        </div>
        {isLoading ? <p className="p-6 text-muted-foreground">A carregar...</p> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead><TableHead>Hora</TableHead>
                <TableHead>Paciente</TableHead><TableHead>Médico</TableHead>
                <TableHead>Especialidade</TableHead><TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={i}>
                  <TableCell>{r.Data}</TableCell>
                  <TableCell>{r.Hora}</TableCell>
                  <TableCell>{r.Paciente}</TableCell>
                  <TableCell>{r.Medico}</TableCell>
                  <TableCell>{r.Especialidade}</TableCell>
                  <TableCell><Badge variant="outline">{r.Estado}</Badge></TableCell>
                </TableRow>
              ))}
              {!rows.length && (
                <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Sem resultados</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
