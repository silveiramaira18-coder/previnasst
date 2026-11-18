import { supabase } from "@/integrations/supabase/client";
import { caminhoEmpresa } from "@/lib/company";
import { BUCKET } from "@/lib/fotos";
import type { RespostaPrecaucao } from "@/lib/pt-regras";

export type MembroEquipe = { nome: string; funcao: string; empresa: string; cpf: string; anexo?: string | null };
export type Responsavel = { nome: string; assinatura?: string | null; data?: string | null };
export type PapelResponsavel = "solicitante" | "liberacao" | "execucao" | "tecnico";
export const PAPEIS: { id: PapelResponsavel; titulo: string }[] = [
  { id: "solicitante", titulo: "Responsável pela Solicitação" },
  { id: "liberacao", titulo: "Responsável pela Liberação" },
  { id: "execucao", titulo: "Responsável pela Execução" },
  { id: "tecnico", titulo: "Técnico de Segurança" },
];
export type EtapaFoto = "local" | "epi" | "equipe";
export type FotoPT = { etapa: EtapaFoto; caminho: string; ref?: string | null };

export type PermissaoTrabalho = {
  id: string; user_id: string; company_id: string | null; numero: string;
  tipos: string[]; tipo_outros: string | null; mao_obra: string; empresa_externa: string | null;
  inicio: string | null; termino: string | null; concluido: boolean;
  obra_id: string | null; local: string | null; equipamento: string | null; equipamento_desligado: string | null; descricao: string | null;
  riscos: string[]; riscos_outros: string | null; equipamentos: string[]; epis: string[]; epcs: string[];
  precaucoes: Record<string, RespostaPrecaucao>; equipe: MembroEquipe[]; responsaveis: Partial<Record<PapelResponsavel, Responsavel>>;
  modo_assinatura: "digital" | "manual"; fotos: FotoPT[]; created_at: string;
};
export type DadosPT = Omit<PermissaoTrabalho, "id" | "user_id" | "company_id" | "numero" | "created_at">;

export async function listarPTs() {
  const { data, error } = await supabase.from("permissoes_trabalho").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as PermissaoTrabalho[];
}

export async function salvarPT(id: string | null, dados: DadosPT) {
  const payload = dados as never;
  const { data, error } = id
    ? await supabase.from("permissoes_trabalho").update(payload).eq("id", id).select("*").single()
    : await supabase.from("permissoes_trabalho").insert(payload).select("*").single();
  if (error) throw new Error(error.message);
  return data as unknown as PermissaoTrabalho;
}

export async function atualizarPT(id: string, campos: Partial<DadosPT>) {
  const { error } = await supabase.from("permissoes_trabalho").update(campos as never).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function excluirPT(pt: PermissaoTrabalho) {
  const { error } = await supabase.from("permissoes_trabalho").delete().eq("id", pt.id);
  if (error) throw new Error(error.message);
  const caminhos = [...pt.fotos.map(f => f.caminho), ...pt.equipe.map(m => m.anexo).filter(Boolean) as string[]];
  if (caminhos.length) await supabase.storage.from(BUCKET).remove(caminhos);
}

/** Envia um arquivo para a pasta da empresa ativa e devolve o caminho privado. */
export async function enviarArquivoPT(arquivo: File) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sessão expirada. Entre novamente.");
  const ext = arquivo.name.split(".").pop() ?? "jpg";
  const caminho = await caminhoEmpresa(data.user.id, `pt/${crypto.randomUUID()}.${ext}`);
  const { error } = await supabase.storage.from(BUCKET).upload(caminho, arquivo, { contentType: arquivo.type || "image/jpeg" });
  if (error) throw new Error(error.message);
  return caminho;
}
