import { useQuery } from "@tanstack/react-query";
import { Paperclip, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ComboboxGed } from "@/components/ged/ComboboxGed";
import { FotosEtapa, Miniatura } from "@/components/pt/FotosPT";
import { listarObras } from "@/lib/db";
import { FUNCOES_CONSTRUCAO, formatarCpf, listarColaboradores, listarFuncoesPersonalizadas, ordenarAZ } from "@/lib/ged";
import { usePerfil } from "@/lib/perfil";
import { enviarArquivoPT, PAPEIS, salvarPT, type DadosPT, type MembroEquipe, type PermissaoTrabalho } from "@/lib/pt";
import { EPCS_PT, EPIS_PT, EQUIPAMENTOS_PT, RISCOS_PT, TIPOS_PT, normalizarEquipe, precaucoesAtivas, validarPT, type RespostaPrecaucao } from "@/lib/pt-regras";

const vazio: DadosPT = { tipos: [], tipo_outros: null, mao_obra: "interna", empresa_externa: null, inicio: null, termino: null, concluido: false, obra_id: null, local: null, equipamento: null, equipamento_desligado: null, descricao: null, riscos: [], riscos_outros: null, equipamentos: [], epis: [], epcs: [], precaucoes: {}, equipe: [], responsaveis: {}, modo_assinatura: "manual", fotos: [] };
const paraInput = (iso: string | null) => iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <section className="space-y-3 rounded-lg border bg-card p-4"><h3 className="text-sm font-bold uppercase tracking-wide text-primary">{titulo}</h3>{children}</section>;
}
function Marcar({ opcoes, valor, onChange }: { opcoes: readonly string[]; valor: string[]; onChange: (v: string[]) => void }) {
  return <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{opcoes.map(o => { const on = valor.includes(o); return <label key={o} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm ${on ? "border-primary bg-primary/10 font-semibold" : ""}`}><input type="checkbox" className="size-4 accent-[var(--primary)]" checked={on} onChange={() => onChange(on ? valor.filter(x => x !== o) : [...valor, o])} />{o}</label>; })}</div>;
}
function Opcoes<T extends string>({ opcoes, valor, onChange, rotulo }: { opcoes: { v: T; t: string }[]; valor: T | null; onChange: (v: T) => void; rotulo: string }) {
  return <div role="radiogroup" aria-label={rotulo} className="flex gap-1">{opcoes.map(o => <Button key={o.v} type="button" size="sm" variant={valor === o.v ? "default" : "outline"} aria-pressed={valor === o.v} onClick={() => onChange(o.v)}>{o.t}</Button>)}</div>;
}
const SNA: { v: RespostaPrecaucao; t: string }[] = [{ v: "N", t: "N" }, { v: "S", t: "S" }, { v: "NA", t: "NA" }];

export function FormularioPT({ pt, onSalvo, onCancelar }: { pt: PermissaoTrabalho | null; onSalvo: () => void; onCancelar: () => void }) {
  const { perfil } = usePerfil();
  const [d, setD] = useState<DadosPT>(() => pt ? { ...vazio, ...pt } : vazio);
  const [salvando, setSalvando] = useState(false);
  const [membro, setMembro] = useState<MembroEquipe>({ nome: "", funcao: "", empresa: "", cpf: "" });
  const set = <K extends keyof DadosPT>(k: K, v: DadosPT[K]) => setD(x => ({ ...x, [k]: v }));
  const empresaId = pt?.company_id ?? perfil?.company_id;
  const { data: obras = [] } = useQuery({ queryKey: ["obras-pt", empresaId], enabled: !!empresaId, queryFn: async () => (await listarObras()).filter(o => o.company_id === empresaId).sort((a, b) => ordenarAZ(a.nome, b.nome)) });
  const { data: colaboradores = [] } = useQuery({ queryKey: ["colaboradores-pt", empresaId], enabled: !!empresaId, queryFn: async () => (await listarColaboradores(null)).filter(c => c.company_id === empresaId) });
  const { data: funcoes = [] } = useQuery({ queryKey: ["funcoes-personalizadas", null], queryFn: () => listarFuncoesPersonalizadas(null) });
  const cargos = [...new Set([...FUNCOES_CONSTRUCAO, ...funcoes.map(f => f.name), ...colaboradores.map(c => c.role_title ?? "").filter(Boolean)])].sort(ordenarAZ);

  const adicionarMembro = () => { if (!membro.nome.trim()) { toast.error("Informe o nome do colaborador."); return; } set("equipe", normalizarEquipe([...d.equipe, membro])); setMembro({ nome: "", funcao: "", empresa: "", cpf: "" }); };
  const doColaborador = (id: string) => { const c = colaboradores.find(x => x.id === id); if (c) setMembro({ nome: c.name, funcao: c.role_title ?? "", empresa: perfil?.empresa ?? "", cpf: c.cpf ? formatarCpf(c.cpf) : "" }); };
  const anexarMembro = async (i: number, f?: File) => { if (!f) return; try { const caminho = await enviarArquivoPT(f); set("equipe", d.equipe.map((m, j) => j === i ? { ...m, anexo: caminho } : m)); } catch (e) { toast.error(e instanceof Error ? e.message : "Falha no anexo."); } };

  const salvar = async () => {
    const erro = validarPT(d); if (erro) { toast.error(erro); return; }
    setSalvando(true);
    try {
      const ativas = new Set(precaucoesAtivas(d.tipos).flatMap(g => g.perguntas));
      await salvarPT(pt?.id ?? null, { ...d, equipe: normalizarEquipe(d.equipe), empresa_externa: d.mao_obra === "externa" ? d.empresa_externa?.toUpperCase() ?? null : null, local: d.local?.toUpperCase() ?? null, precaucoes: Object.fromEntries(Object.entries(d.precaucoes).filter(([q]) => ativas.has(q))) });
      toast.success("Permissão de Trabalho salva."); onSalvo();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Não foi possível salvar."); } finally { setSalvando(false); }
  };

  return <div className="space-y-4">
    <Secao titulo="1. Tipo de permissão">
      <Marcar opcoes={TIPOS_PT} valor={d.tipos} onChange={v => set("tipos", v)} />
      {d.tipos.includes("Outros") && <Input aria-label="Outro tipo" placeholder="Descreva o outro tipo" value={d.tipo_outros ?? ""} onChange={e => set("tipo_outros", e.target.value.toUpperCase())} />}
    </Secao>
    <Secao titulo="2. Informações gerais">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label>Mão de obra</Label><Opcoes rotulo="Mão de obra" opcoes={[{ v: "interna", t: "Interna" }, { v: "externa", t: "Externa" }]} valor={d.mao_obra as "interna" | "externa"} onChange={v => set("mao_obra", v)} />{d.mao_obra === "externa" && <Input aria-label="Nome da empresa" placeholder="Nome da empresa" value={d.empresa_externa ?? ""} onChange={e => set("empresa_externa", e.target.value.toUpperCase())} />}</div>
        <div className="space-y-2"><Label>Trabalho concluído?</Label><Opcoes rotulo="Trabalho concluído" opcoes={[{ v: "nao", t: "Não" }, { v: "sim", t: "Sim" }]} valor={d.concluido ? "sim" : "nao"} onChange={v => set("concluido", v === "sim")} /></div>
        <div><Label htmlFor="pt-inicio">Início previsto (data e hora)</Label><Input id="pt-inicio" type="datetime-local" value={paraInput(d.inicio)} onChange={e => set("inicio", e.target.value ? new Date(e.target.value).toISOString() : null)} /></div>
        <div><Label htmlFor="pt-termino">Término previsto (data e hora)</Label><Input id="pt-termino" type="datetime-local" value={paraInput(d.termino)} onChange={e => set("termino", e.target.value ? new Date(e.target.value).toISOString() : null)} /></div>
        <div><Label htmlFor="pt-obra">Local do trabalho (obra cadastrada)</Label><select id="pt-obra" className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={d.obra_id ?? ""} onChange={e => set("obra_id", e.target.value || null)}><option value="">Digitar manualmente</option>{obras.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></div>
        <div><Label htmlFor="pt-local">{d.obra_id ? "Detalhe do local (setor, pavimento…)" : "Local do trabalho"}</Label><Input id="pt-local" value={d.local ?? ""} onChange={e => set("local", e.target.value.toUpperCase())} /></div>
      </div>
      <Label>Foto do local da atividade</Label>
      <FotosEtapa etapa="local" rotulo="Anexar foto do local" fotos={d.fotos} onChange={f => set("fotos", f)} />
    </Secao>
    <Secao titulo="3. Equipamento envolvido e descrição">
      <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="pt-equip">Equipamento envolvido</Label><Input id="pt-equip" value={d.equipamento ?? ""} onChange={e => set("equipamento", e.target.value.toUpperCase())} /></div><div className="space-y-2"><Label>Equipamento foi desligado?</Label><Opcoes rotulo="Equipamento desligado" opcoes={[{ v: "N", t: "Não" }, { v: "S", t: "Sim" }, { v: "NA", t: "NA" }]} valor={d.equipamento_desligado as "N" | "S" | "NA" | null} onChange={v => set("equipamento_desligado", v)} /></div></div>
      <div><Label htmlFor="pt-desc">Descrição do trabalho</Label><textarea id="pt-desc" rows={4} className="w-full rounded-md border bg-background p-3 text-sm" value={d.descricao ?? ""} onChange={e => set("descricao", e.target.value)} /></div>
    </Secao>
    <Secao titulo="4. Riscos potenciais">
      <Marcar opcoes={RISCOS_PT} valor={d.riscos} onChange={v => set("riscos", v)} />
      <Input aria-label="Outros riscos" placeholder="Outros riscos" value={d.riscos_outros ?? ""} onChange={e => set("riscos_outros", e.target.value.toUpperCase())} />
    </Secao>
    <Secao titulo="5. Equipamentos utilizados"><Marcar opcoes={EQUIPAMENTOS_PT} valor={d.equipamentos} onChange={v => set("equipamentos", v)} /></Secao>
    <Secao titulo="6. EPIs e EPCs">
      <p className="text-sm font-semibold">EPIs — Equipamentos de Proteção Individual</p><Marcar opcoes={EPIS_PT} valor={d.epis} onChange={v => set("epis", v)} />
      <p className="text-sm font-semibold">EPCs — Equipamentos de Proteção Coletiva</p><Marcar opcoes={EPCS_PT} valor={d.epcs} onChange={v => set("epcs", v)} />
      <Label>Fotos dos EPIs na frente de serviço</Label>
      <FotosEtapa etapa="epi" rotulo="Anexar foto de EPI" refs={[...d.epis].sort(ordenarAZ)} fotos={d.fotos} onChange={f => set("fotos", f)} />
    </Secao>
    <Secao titulo="7. Precauções (N - Não, S - Sim, NA - Não se aplica)">
      {precaucoesAtivas(d.tipos).map(g => <div key={g.grupo} className="space-y-2"><p className="text-sm font-semibold">{g.grupo}</p>{g.perguntas.map(q => <div key={q} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm">{q}</span><Opcoes rotulo={q} opcoes={SNA} valor={d.precaucoes[q] ?? null} onChange={v => set("precaucoes", { ...d.precaucoes, [q]: v })} /></div>)}</div>)}
    </Secao>
    <Secao titulo="8. Equipe executora (funcionários autorizados)">
      {colaboradores.length > 0 && <select aria-label="Puxar da Gestão Documental" className="h-11 w-full rounded-md border bg-background px-3 text-sm" value="" onChange={e => doColaborador(e.target.value)}><option value="">Puxar colaborador da Gestão Documental…</option>{colaboradores.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      <div className="grid gap-2 sm:grid-cols-2"><Input aria-label="Nome completo" placeholder="Nome completo" value={membro.nome} onChange={e => setMembro({ ...membro, nome: e.target.value.toUpperCase() })} /><ComboboxGed ariaLabel="Função do colaborador" value={membro.funcao} onChange={v => setMembro({ ...membro, funcao: v })} placeholder="Função / cargo" grupos={[{ opcoes: cargos }]} /><Input aria-label="Empresa" placeholder="Empresa" value={membro.empresa} onChange={e => setMembro({ ...membro, empresa: e.target.value.toUpperCase() })} /><Input aria-label="CPF" placeholder="CPF" inputMode="numeric" value={membro.cpf} onChange={e => setMembro({ ...membro, cpf: formatarCpf(e.target.value) })} /></div>
      <Button type="button" variant="secondary" onClick={adicionarMembro}><UserPlus className="size-4" /> Adicionar à equipe</Button>
      {d.equipe.length > 0 && <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Nome</th><th className="p-2">Função</th><th className="p-2">Empresa</th><th className="p-2">CPF</th><th className="p-2">Foto/Anexo</th><th /></tr></thead><tbody>{d.equipe.map((m, i) => <tr key={i} className="border-b"><td className="p-2 font-semibold">{m.nome}</td><td className="p-2">{m.funcao}</td><td className="p-2">{m.empresa}</td><td className="p-2">{m.cpf}</td><td className="p-2">{m.anexo ? <Miniatura caminho={m.anexo} onRemover={() => set("equipe", d.equipe.map((x, j) => j === i ? { ...x, anexo: null } : x))} /> : <label className="inline-flex cursor-pointer items-center gap-1 text-primary"><Paperclip className="size-4" />Anexar<input type="file" accept="image/*,application/pdf" hidden onChange={e => void anexarMembro(i, e.target.files?.[0])} /></label>}</td><td><Button type="button" size="icon" variant="ghost" aria-label={`Remover ${m.nome}`} onClick={() => set("equipe", d.equipe.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button></td></tr>)}</tbody></table></div>}
      <Label>Fotos da equipe</Label>
      <FotosEtapa etapa="equipe" rotulo="Anexar foto da equipe" fotos={d.fotos} onChange={f => set("fotos", f)} />
    </Secao>
    <Secao titulo="9. Responsáveis e aprovações">
      <div className="space-y-2"><Label>Forma de assinatura</Label><Opcoes rotulo="Forma de assinatura" opcoes={[{ v: "digital", t: "Assinatura Digital" }, { v: "manual", t: "Assinatura Manual" }]} valor={d.modo_assinatura} onChange={v => set("modo_assinatura", v)} /></div>
      <div className="grid gap-3 sm:grid-cols-2">{PAPEIS.map(p => <div key={p.id}><Label htmlFor={`pt-${p.id}`}>{p.titulo}</Label><Input id={`pt-${p.id}`} value={d.responsaveis[p.id]?.nome ?? ""} onChange={e => set("responsaveis", { ...d.responsaveis, [p.id]: { ...d.responsaveis[p.id], nome: e.target.value.toUpperCase() } })} /></div>)}</div>
      <p className="text-xs text-muted-foreground">As assinaturas digitais são colhidas na tela da PT depois de salvar. No modo manual, imprima e assine a caneta.</p>
    </Secao>
    <div className="sticky bottom-0 flex gap-2 border-t bg-background py-3"><Button variant="outline" size="lg" onClick={onCancelar}>Cancelar</Button><Button size="lg" className="flex-1" disabled={salvando} onClick={() => void salvar()}>{salvando ? "Salvando…" : "Salvar Permissão de Trabalho"}</Button></div>
  </div>;
}
