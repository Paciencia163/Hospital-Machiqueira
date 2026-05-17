import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({ component: ResetPage });

function ResetPage() {
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    if (password.length < 6) { toast.error("Mínimo 6 caracteres"); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Senha atualizada"); nav({ to: "/dashboard" }); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-background p-6">
      <Card className="w-full max-w-md p-8">
        <Logo className="mb-6" />
        <h1 className="font-display text-2xl">Definir nova senha</h1>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div><Label htmlFor="password">Nova senha</Label><Input id="password" name="password" type="password" required minLength={6} maxLength={100} /></div>
          <Button type="submit" className="w-full gradient-primary" disabled={busy}>Atualizar senha</Button>
        </form>
      </Card>
    </div>
  );
}
