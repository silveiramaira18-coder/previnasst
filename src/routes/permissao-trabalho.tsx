import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileCheck2, Pencil, PenLine, Plus, Printer, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { ConfirmacaoExclusao } from "@/components/ged/ConfirmacaoExclusao";
import { DialogoAssinatura } from "@/components/presenca/DialogoAssinatura";
import { useLogoEmpresa } from "@/components/presenca/LogoEmpresa";
import { FormularioPT } from "@/components/pt/FormularioPT";
import { Miniatura } from "@/components/pt/FotosPT";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listarObras } from "@/lib/db";
import { usePerfil } from "@/lib/perfil";
import { atualizarPT, excluirPT, listarPTs, PAPEIS, type PapelResponsavel, type PermissaoTrabalho } from "@/lib/pt";
import { imprimirPT } from "@/lib/pt-export";

export const Route = createFileRoute("/permissao-trabalho")({
  head: () => ({ meta: [
    { title: "Permissão de Trabalho — Previna SST" },
    { name: "description", content: "Emita Permissões de Trabalho com riscos, EPIs, precauções, equipe, fotos e assinaturas." },
    { property: "og:title", content: "Permissão de Trabalho — Previna SST" },
    { property: "og:description", content: "PT digital para trabalho a quente, altura, içamento, eletricidade, escavações e espaço confinado." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: PaginaPT,
});

const dataHora = (iso: string | null) => iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

function PaginaPT() {
  const qc = useQueryClient();
  const { perfil, adminPrincipal } = usePerfil();
  const { data: logo } = useLogoEmpresa();
  const [editando, setEditando] = useState<PermissaoTrabalho | "nova" | null>(null);
  const [aberta, setAberta] = useState<PermissaoTrabalho | null>(null);
  const [excluir, setExcluir] = useState<PermissaoTrabalho | null>(null);
  const [assinando, setAssinando] = useState<PapelResponsavel | null>(null);
  const { data: pts = [], isLoading, error } = useQuery({ queryKey: ["pts", perfil?.id], queryFn: listarPTs, enabled: !!perfil });
  const { data: obras = [] } = useQuery({ queryKey: ["obras-pt-nomes"], queryFn: listarObras, enabled: !!perfil });
  const nomeObra = useMemo(() => new Map(obras.map(o => [o.id, o.nome])), [obras]);
  const atualizar = () => void qc.invalidateQueries({ queryKey: ["pts"] });
  const pode = (pt: PermissaoTrabalho) => adminPrincipal || pt.user_id === perfil?.id;
  const imprimir = async (pt: PermissaoTrabalho) => { try { await imprimirPT(pt, pt.obra_id ? nomeObra.get(pt.obra_id) ?? null : null, logo ?? null); } catch (e) { toast.error(e instanceof Error ? e.message : "Falha ao imprimir."); } };

  return <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
    <PageHeader title="Permissão de Trabalho" />
    <div className="flex justify-end"><Button size="lg" onClick={() => setEditando("nova")}><Plus className="size-5" /> Nova PT</Button></div>
    {error ? <p className="text-destructive">Não foi possível carregar: {error.message}</p> : isLoading ? <p>Carregando…</p> : !pts.length ? <div className="py-12 text-center text-muted-foreground"><FileCheck2 className="mx-auto mb-3 size-10" />Nenhuma Permissão de Trabalho emitida.</div> :
      <div className="grid gap-4 md:grid-cols-2">{pts.map(pt => <Card key={pt.id}><CardHeader className="pb-2"><CardTitle className="flex items-center justify-between gap-2 text-base"><span>{pt.numero}</span><span className={`rounded-full px-2 py-0.5 text-xs ${pt.concluido ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>{pt.concluido ? "Concluída" : "Em aberto"}</span></CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
        <p className="font-semibold">{pt.tipos.join(" • ")}</p>
        <p className="text-muted-foreground">{[pt.obra_id ? nomeObra.get(pt.obra_id) : null, pt.local].filter(Boolean).join(" — ")}</p>
        <p className="text-muted-foreground">{dataHora(pt.inicio)} → {dataHora(pt.termino)} · {pt.equipe.length} na equipe</p>
        <div className="flex flex-wrap gap-2 pt-2"><Button size="sm" onClick={() => setAberta(pt)}>Abrir</Button><Button size="sm" variant="outline" onClick={() => void imprimir(pt)}><Printer className="size-4" /> Imprimir / PDF</Button>{pode(pt) && <><Button size="sm" variant="outline" onClick={() => setEditando(pt)}><Pencil className="size-4" /> Editar</Button><Button size="sm" variant="outline" onClick={() => setExcluir(pt)}><Trash2 className="size-4" /> Excluir</Button></>}</div>
      </CardContent></Card>)}</div>}

    <Dialog open={!!editando} onOpenChange={o => !o && setEditando(null)}><DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{editando === "nova" ? "Nova Permissão de Trabalho" : "Editar Permissão de Trabalho"}</DialogTitle></DialogHeader>{editando && <FormularioPT pt={editando === "nova" ? null : editando} onCancelar={() => setEditando(null)} onSalvo={() => { setEditando(null); atualizar(); }} />}</DialogContent></Dialog>

    <Dialog open={!!aberta} onOpenChange={o => !o && setAberta(null)}><DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">{aberta && <><DialogHeader><DialogTitle>{aberta.numero}</DialogTitle></DialogHeader>
      <div className="space-y-3 text-sm"><p><b>Tipos:</b> {aberta.tipos.join(", ")}</p><p><b>Riscos:</b> {aberta.riscos.join(", ") || "—"}</p><p><b>EPIs:</b> {aberta.epis.join(", ") || "—"}</p><p><b>Equipe:</b> {aberta.equipe.map(m => m.nome).join(", ") || "—"}</p>
        {aberta.fotos.length > 0 && <div className="flex flex-wrap gap-3">{aberta.fotos.map(f => <Miniatura key={f.caminho} caminho={f.caminho} legenda={f.ref ?? { local: "Local", epi: "EPI", equipe: "Equipe" }[f.etapa]} />)}</div>}
        <div className="space-y-2 border-t pt-3"><p className="font-semibold">Responsáveis e assinaturas ({aberta.modo_assinatura === "digital" ? "digital" : "manual"})</p>{PAPEIS.map(p => { const r = aberta.responsaveis[p.id]; return <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3"><div><p className="text-xs text-muted-foreground">{p.titulo}</p><p className="font-semibold">{r?.nome || "—"}</p>{r?.assinatura && <img src={r.assinatura} alt={`Assinatura ${p.titulo}`} className="mt-1 h-12 bg-white" />}</div>{aberta.modo_assinatura === "digital" && pode(aberta) && <Button size="sm" variant="secondary" onClick={() => setAssinando(p.id)}><PenLine className="size-4" /> {r?.assinatura ? "Assinar novamente" : "Assinar"}</Button>}</div>; })}{aberta.modo_assinatura === "manual" && <p className="text-xs text-muted-foreground">Assinatura manual: imprima a PT e colha as assinaturas a caneta.</p>}</div>
        <Button className="w-full" size="lg" onClick={() => void imprimir(aberta)}><Printer className="size-4" /> Imprimir / Salvar PDF</Button></div></>}</DialogContent></Dialog>

    <DialogoAssinatura open={!!assinando && !!aberta} titulo={`Assinatura — ${PAPEIS.find(p => p.id === assinando)?.titulo ?? ""}`} onFechar={() => setAssinando(null)} onSalvar={async imagem => {
      if (!aberta || !assinando) return;
      const responsaveis = { ...aberta.responsaveis, [assinando]: { ...aberta.responsaveis[assinando], nome: aberta.responsaveis[assinando]?.nome ?? "", assinatura: imagem, data: new Date().toISOString() } };
      await atualizarPT(aberta.id, { responsaveis }); setAberta({ ...aberta, responsaveis }); setAssinando(null); atualizar(); toast.success("Assinatura salva.");
    }} />

    <ConfirmacaoExclusao open={!!excluir} onOpenChange={o => !o && setExcluir(null)} titulo="Excluir Permissão de Trabalho?" descricao={`A PT ${excluir?.numero ?? ""} e suas fotos serão apagadas.`} onConfirmar={async () => { if (!excluir) return; try { await excluirPT(excluir); toast.success("PT excluída."); atualizar(); } catch (e) { toast.error(e instanceof Error ? e.message : "Falha ao excluir."); } setExcluir(null); }} />
  </div>;
}
