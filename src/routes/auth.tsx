import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, HardHat, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { CHAVE_VISITANTE } from "@/lib/visitante";
import { registrarUsuarioNaPlanilha } from "@/lib/drive.functions";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar — Previna SST" },
      {
        name: "description",
        content:
          "Acesse o Previna SST para registrar inspeções de segurança do trabalho, fotos e não conformidades.",
      },
      { property: "og:title", content: "Entrar — Previna SST" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "Acesse sua conta Previna SST e gerencie inspeções de segurança do trabalho.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [funcao, setFuncao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [verSenha, setVerSenha] = useState(false);
  const [verSenha2, setVerSenha2] = useState(false);

  const destino = () => {
    sessionStorage.removeItem(CHAVE_VISITANTE);
    const token = sessionStorage.getItem("previna-convite");
    if (token && /^[a-f0-9]{64}$/.test(token)) {
      sessionStorage.removeItem("previna-convite");
      window.location.assign(`/convite?token=${token}`);
    } else void navigate({ to: "/" });
  };

  useEffect(() => {
    if (!loading && session) destino();
  }, [loading, session, navigate]);

  const emailNormalizado = () => email.trim().toLowerCase();

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: emailNormalizado(),
      password: senha,
    });
    setEnviando(false);
    if (error) toast.error("Não foi possível entrar", { description: error.message });
    else destino();
  };

  const cadastrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const { error } = await supabase.auth.signUp({
      email: emailNormalizado(),
      password: senha,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { nome, empresa, cargo: funcao, perfil: "inspetor" },
      },
    });
    setEnviando(false);
    if (error) {
      toast.error("Não foi possível cadastrar", { description: error.message });
      return;
    }
    toast.success("Conta criada", { description: "Você já pode acessar o Previna SST." });
    try {
      await registrarUsuarioNaPlanilha({
        data: { nome, email: emailNormalizado(), empresa, perfil: funcao || "Inspetor" },
      });
    } catch (erro) {
      console.error("Falha ao registrar usuário na planilha do Google Drive", erro);
    }
  };

  const recuperar = async () => {
    if (!email) {
      toast.error("Informe seu e-mail", {
        description: "Digite o e-mail cadastrado para receber o link de recuperação.",
      });
      return;
    }
    setEnviando(true);
    const { error } = await supabase.auth.resetPasswordForEmail(emailNormalizado(), {
      redirectTo: `${window.location.origin}/perfil`,
    });
    setEnviando(false);
    if (error) toast.error("Não foi possível enviar o e-mail", { description: error.message });
    else
      toast.success("E-mail enviado", {
        description: "Confira sua caixa de entrada para redefinir a senha.",
      });
  };

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-2">
          <div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
            <HardHat className="size-5" />
          </div>
          <span className="font-display text-2xl font-bold">Previna SST</span>
        </div>

        <Button size="lg" variant="outline" className="h-auto min-h-12 w-full whitespace-normal" onClick={() => { sessionStorage.setItem(CHAVE_VISITANTE, "1"); window.location.assign("/"); }}>Conhecer o app sem cadastro</Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Acesso ao sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={sessionStorage.getItem("previna-auth-aba") === "criar" ? "criar" : "entrar"}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="entrar">Entrar</TabsTrigger>
                <TabsTrigger value="criar">Criar conta</TabsTrigger>
              </TabsList>

              <TabsContent value="entrar">
                <form onSubmit={entrar} className="space-y-4 pt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                      id="email"
                      type="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      autoComplete="email"
                      inputMode="email"
                      required
                      className="h-12"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="senha">Senha</Label>
                    <div className="relative">
                      <Input
                        id="senha"
                        type={verSenha ? "text" : "password"}
                        required
                        className="h-12 pr-12"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={verSenha ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground transition-colors hover:text-foreground"
                        onClick={() => setVerSenha((v) => !v)}
                      >
                        {verSenha ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" size="lg" className="h-12 w-full" disabled={enviando}>
                    {enviando ? <Loader2 className="size-4 animate-spin" /> : "Entrar"}
                  </Button>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto w-full p-0 text-sm"
                    disabled={enviando}
                    onClick={recuperar}
                  >
                    Recuperar senha
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="criar">
                <form onSubmit={cadastrar} className="space-y-4 pt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="nome">Nome</Label>
                    <Input
                      id="nome"
                      className="h-12"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="empresa">Empresa</Label>
                    <Input
                      id="empresa"
                      className="h-12"
                      value={empresa}
                      onChange={(e) => setEmpresa(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="funcao">Função</Label>
                    <Input
                      id="funcao"
                      className="h-12"
                      placeholder="Ex.: Técnico de Segurança do Trabalho"
                      value={funcao}
                      onChange={(e) => setFuncao(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email2">E-mail</Label>
                    <Input
                      id="email2"
                      type="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      autoComplete="email"
                      inputMode="email"
                      required
                      className="h-12"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="senha2">Senha</Label>
                    <div className="relative">
                      <Input
                        id="senha2"
                        type={verSenha2 ? "text" : "password"}
                        required
                        minLength={6}
                        className="h-12 pr-12"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={verSenha2 ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground transition-colors hover:text-foreground"
                        onClick={() => setVerSenha2((v) => !v)}
                      >
                        {verSenha2 ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" size="lg" className="h-12 w-full" disabled={enviando}>
                    {enviando ? <Loader2 className="size-4 animate-spin" /> : "Criar conta"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
