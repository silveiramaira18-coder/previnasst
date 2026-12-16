import { Link } from "@tanstack/react-router";
import { Building2, ClipboardCheck, FileText, HardHat, Menu, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CHAVE_VISITANTE, MODULOS_VISITANTE, moduloVisitante } from "@/lib/visitante";

export function ModoVisitante({ pathname }: { pathname: string }) {
  const [menu, setMenu] = useState(false);
  const [conta, setConta] = useState(false);
  const modulo = moduloVisitante(pathname);
  const acessar = (criar: boolean) => {
    sessionStorage.removeItem(CHAVE_VISITANTE);
    sessionStorage.setItem("previna-auth-aba", criar ? "criar" : "entrar");
    window.location.assign("/auth");
  };
  return <div className="flex min-h-screen bg-background">
    <aside className={`${menu ? "fixed inset-y-0 left-0 z-40 shadow-lg" : "hidden"} w-64 shrink-0 border-r bg-sidebar text-sidebar-foreground md:block`}>
      <div className="flex items-center justify-between border-b p-5"><Link to="/" className="flex items-center gap-2 font-display text-xl font-bold"><HardHat className="size-6" />Previna SST</Link><Button className="md:hidden" size="icon" variant="ghost" aria-label="Fechar menu" onClick={() => setMenu(false)}>×</Button></div>
      <nav aria-label="Módulos de demonstração" className="space-y-1 p-3">{MODULOS_VISITANTE.map(m => <Button key={m.rota} asChild variant={pathname === m.rota ? "secondary" : "ghost"} className="h-11 w-full justify-start"><Link to={m.rota} onClick={() => setMenu(false)}>{m.nome}</Link></Button>)}</nav>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="flex min-h-14 flex-wrap items-center gap-3 border-b px-4 py-2"><Button size="icon" variant="ghost" className="md:hidden" aria-label="Abrir menu" onClick={() => setMenu(true)}><Menu className="size-5" /></Button><span className="font-semibold">Previna SST</span><Button variant="ghost" className="ml-auto" onClick={() => acessar(false)}>Entrar</Button></header>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-4 py-3 text-sm"><span>Modo visitante — crie sua conta gratuita para salvar seus dados</span><Button size="sm" onClick={() => acessar(true)}>Criar conta gratuita</Button></div>
      <main key={pathname} className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
        <div><p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Demonstração · sem dados reais</p><h1 className="font-display text-2xl font-bold">{modulo?.nome ?? "Área restrita"}</h1></div>
        {!modulo ? <p className="text-muted-foreground">Esta área exige uma conta autorizada. O painel administrativo não está disponível no modo visitante.</p> : <>
          {(pathname === "/" || pathname === "/admin/dashboard-v2") && <div className="grid gap-4 sm:grid-cols-3">{[{ nome: "Obras", rota: "/obras", icon: Building2 }, { nome: "Inspeções", rota: "/inspecoes", icon: ClipboardCheck }, { nome: "Não conformidades", rota: "/nao-conformidades", icon: FileText }].map(i => <Link key={i.nome} to={i.rota} className="rounded-lg border bg-card p-5"><i.icon className="mb-4 size-6 text-primary" /><p className="text-3xl font-bold">0</p><p className="text-sm text-muted-foreground">{i.nome}</p></Link>)}</div>}
          <div className="flex justify-end"><Button size="lg" onClick={() => setConta(true)}><Plus className="size-4" />{modulo.acao}</Button></div>
          {pathname === "/nova-inspecao" || pathname === "/permissao-trabalho" || pathname === "/obras" || pathname === "/lista-presenca" ? <section className="space-y-4 border-t py-5"><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="demo-nome">{pathname === "/lista-presenca" ? "Nome do treinamento" : pathname === "/obras" ? "Nome da obra" : "Local do trabalho"}</Label><Input id="demo-nome" placeholder="Demonstração" /></div><div><Label htmlFor="demo-data">Data</Label><Input id="demo-data" type="date" /></div></div><div><Label htmlFor="demo-descricao">Descrição / Observações</Label><Input id="demo-descricao" /></div><Button variant="outline" onClick={() => setConta(true)}>Anexar foto</Button></section> : <section className="border-y py-14 text-center"><FileText className="mx-auto mb-3 size-9 text-muted-foreground" /><p className="font-semibold">Nenhum registro nesta demonstração</p><p className="mt-1 text-sm text-muted-foreground">Os dados de usuários e empresas não são exibidos aqui.</p></section>}
        </>}
      </main>
      <Dialog open={conta} onOpenChange={setConta}><DialogContent><DialogHeader><DialogTitle>Crie sua conta gratuita para continuar</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">É rápido e gratuito neste momento. Entre ou crie sua conta para salvar seus dados, anexar arquivos, enviar informações e gerar relatórios. Nada foi salvo no modo visitante.</p><Button size="lg" onClick={() => acessar(true)}>Criar conta gratuita</Button><Button variant="outline" onClick={() => acessar(false)}>Já tenho conta — entrar</Button><Button variant="ghost" onClick={() => setConta(false)}>Continuar conhecendo o app</Button></DialogContent></Dialog>
    </div>
  </div>;
}
