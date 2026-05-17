import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { useAuth, useHighestRole } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { toast } from "sonner";
import { Upload, FileText, Download, Trash2, Paperclip } from "lucide-react";

export const Route = createFileRoute("/_app/documentos")({ component: Documentos });

function Documentos() {
  const { user } = useAuth();
  const { roles } = useAuth();
  const role = useHighestRole(roles);
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [consultaId, setConsultaId] = useState<string>("none");
  const [descricao, setDescricao] = useState("");

  const { data: consultas } = useQuery({
    queryKey: ["my-consultas-for-doc", user?.id, role],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("consultas")
        .select("id, data_consulta, hora_consulta, paciente_id, especialidades(nome)")
        .order("data_consulta", { ascending: false }).limit(50);
      if (role === "paciente") q = q.eq("paciente_id", user!.id);
      return (await q).data ?? [];
    },
  });

  const { data: docs, isLoading } = useQuery({
    queryKey: ["my-docs", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("documentos")
        .select("id, nome, tipo, descricao, storage_path, tamanho_bytes, created_at, consulta_id")
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const onPick = () => fileRef.current?.click();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 20 * 1024 * 1024) { toast.error("Ficheiro acima de 20MB"); return; }
    setUploading(true);
    try {
      const path = `${user.id}/${crypto.randomUUID()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("documentos-medicos").upload(path, file, {
        contentType: file.type, upsert: false,
      });
      if (upErr) throw upErr;

      // determinar owner_id
      let ownerId = user.id;
      if (role !== "paciente" && consultaId !== "none") {
        const c = consultas?.find((x: any) => x.id === consultaId);
        if (c) ownerId = (c as any).paciente_id;
      }

      const { error: insErr } = await supabase.from("documentos").insert({
        nome: file.name,
        tipo: file.type,
        tamanho_bytes: file.size,
        storage_path: path,
        owner_id: ownerId,
        uploaded_by: user.id,
        consulta_id: consultaId === "none" ? null : consultaId,
        descricao: descricao || null,
      });
      if (insErr) throw insErr;

      toast.success("Documento carregado");
      setDescricao(""); setConsultaId("none");
      qc.invalidateQueries({ queryKey: ["my-docs"] });
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao carregar");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const download = async (path: string, nome: string) => {
    const { data, error } = await supabase.storage.from("documentos-medicos").createSignedUrl(path, 60);
    if (error || !data) return toast.error("Não foi possível gerar link");
    const a = document.createElement("a");
    a.href = data.signedUrl; a.download = nome; a.click();
  };

  const remove = async (id: string, path: string) => {
    if (!confirm("Eliminar documento?")) return;
    await supabase.storage.from("documentos-medicos").remove([path]);
    const { error } = await supabase.from("documentos").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Eliminado"); qc.invalidateQueries({ queryKey: ["my-docs"] }); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Documentos médicos</h1>
        <p className="text-sm text-muted-foreground">Exames, receitas e relatórios — armazenamento seguro</p>
      </div>

      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Anexar à consulta (opcional)</Label>
            <Select value={consultaId} onValueChange={setConsultaId}>
              <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhuma</SelectItem>
                {consultas?.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>
                    {format(new Date(c.data_consulta), "dd/MM/yyyy")} {c.hora_consulta?.slice(0,5)} · {c.especialidades?.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Descrição (opcional)</Label>
            <Input value={descricao} onChange={(e) => setDescricao(e.target.value.slice(0, 200))} placeholder="Ex: Análises de sangue Mar/2026" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <input ref={fileRef} type="file" hidden onChange={handleUpload} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" />
          <Button onClick={onPick} disabled={uploading}>
            <Upload className="mr-2 h-4 w-4" /> {uploading ? "A carregar..." : "Carregar documento"}
          </Button>
          <p className="text-xs text-muted-foreground">PDF, JPG, PNG ou DOC · máx 20MB</p>
        </div>
      </Card>

      <Card className="p-0">
        <div className="border-b p-4"><p className="font-medium">Os seus documentos</p></div>
        {isLoading ? <p className="p-6 text-muted-foreground">A carregar...</p> :
          docs && docs.length > 0 ? (
            <div className="divide-y">
              {docs.map((d: any) => (
                <div key={d.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-start gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{d.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(d.created_at), "dd/MM/yyyy HH:mm")}
                        {d.tamanho_bytes ? ` · ${(d.tamanho_bytes/1024).toFixed(0)} KB` : ""}
                        {d.consulta_id ? <span className="ml-1 inline-flex items-center gap-0.5"><Paperclip className="h-3 w-3" />consulta</span> : ""}
                      </p>
                      {d.descricao && <p className="mt-0.5 text-xs italic text-muted-foreground">{d.descricao}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" onClick={() => download(d.storage_path, d.nome)}><Download className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(d.id, d.storage_path)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="p-10 text-center text-muted-foreground">Ainda não carregou documentos</p>
        }
      </Card>
    </div>
  );
}
