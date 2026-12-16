/** Regras puras da Permissão de Trabalho (PT). */
export const TIPOS_PT = ["Trabalho a Quente", "Trabalho em Altura", "Içamento de Carga", "Eletricidade", "Escavações", "Espaço Confinado", "Outros"] as const;
export const RISCOS_PT = ["Explosão / Incêndio", "Choque elétrico", "Queda de diferente nível", "Queda de mesmo nível", "Queda de materiais", "Desmoronamento / Soterramento", "Produtos químicos", "Ruído", "Calor / Radiação", "Asfixia / Atmosfera deficiente de O₂", "Gases tóxicos", "Prensamento / Esmagamento", "Cortes / Perfurações", "Projeção de partículas", "Atropelamento", "Animais peçonhentos", "Ergonômico"].sort((a, b) => a.localeCompare(b, "pt-BR"));
export const EQUIPAMENTOS_PT = ["Máquina de Solda", "Maçarico", "Equipamento Elétrico", "Andaimes / Escadas", "Ferramentas manuais", "Esmerilhadeira", "Guindaste / Munck", "Plataforma elevatória (PTA)", "Retroescavadeira / Escavadeira", "Compressor", "Gerador"].sort((a, b) => a.localeCompare(b, "pt-BR"));
export const EPIS_PT = ["Capacete", "Óculos de proteção", "Protetor auricular", "Luvas de vaqueta", "Luvas isolantes", "Botina de segurança", "Cinto paraquedista", "Talabarte duplo", "Máscara de solda", "Avental de raspa", "Respirador", "Vestimenta antichama", "Perneira", "Protetor facial"].sort((a, b) => a.localeCompare(b, "pt-BR"));
export const EPCS_PT = ["Extintor", "Cones / Sinalização", "Fita zebrada / Isolamento de área", "Linha de vida", "Guarda-corpo", "Biombo / Anteparo", "Ventilação / Exaustão", "Detector de gases", "Aterramento temporário", "Escoramento de vala", "Tela de proteção"].sort((a, b) => a.localeCompare(b, "pt-BR"));

export const PRECAUCOES_GERAIS = [
  "Os trabalhadores receberam treinamento e estão aptos (ASO válido)?",
  "Foi realizado DDS / análise de risco antes do início?",
  "A área foi isolada e sinalizada?",
  "Os EPIs estão em bom estado e com CA válido?",
  "As ferramentas e equipamentos foram inspecionados?",
  "Existe rota de fuga e plano de emergência conhecidos?",
];
export const PRECAUCOES_POR_TIPO: Record<string, string[]> = {
  "Trabalho a Quente": ["Materiais inflamáveis foram removidos ou protegidos?", "Há extintor adequado no local?", "Há observador de incêndio (vigia) designado?", "Cilindros estão presos e com válvula corta-chama?"],
  "Trabalho em Altura": ["Os trabalhadores possuem treinamento NR-35 válido?", "O ponto de ancoragem foi inspecionado?", "Andaimes / escadas estão em bom estado e fixados?", "Há plano de resgate definido?"],
  "Içamento de Carga": ["Plano de rigging elaborado?", "Acessórios (cintas, manilhas) inspecionados?", "Operador habilitado?", "Área sob a carga isolada?"],
  "Eletricidade": ["Os trabalhadores possuem NR-10 válida?", "Circuito desenergizado e bloqueado (LOTO)?", "Ausência de tensão testada?", "Aterramento temporário instalado?"],
  "Escavações": ["Interferências subterrâneas verificadas?", "Taludes / escoramento adequados?", "Material escavado a mais de 0,60 m da borda?", "Acesso seguro (escada) disponível?"],
  "Espaço Confinado": ["Os trabalhadores possuem NR-33 válida?", "Atmosfera monitorada (O₂, explosividade, tóxicos)?", "Vigia designado do lado de fora?", "Ventilação adequada instalada?"],
};

export type RespostaPrecaucao = "S" | "N" | "NA";

/** Perguntas de precaução exibidas: gerais sempre; específicas só dos tipos marcados. */
export function precaucoesAtivas(tipos: string[]): { grupo: string; perguntas: string[] }[] {
  return [{ grupo: "Precauções obrigatórias para qualquer natureza de serviço", perguntas: PRECAUCOES_GERAIS }, ...TIPOS_PT.filter(t => tipos.includes(t) && PRECAUCOES_POR_TIPO[t]).map(t => ({ grupo: `Precauções específicas — ${t}`, perguntas: PRECAUCOES_POR_TIPO[t] ?? [] }))];
}

/** Ordena a equipe por nome (A-Z) e força caixa alta no nome e na empresa. */
export function normalizarEquipe<T extends { nome: string; empresa?: string; funcao?: string }>(equipe: T[]): T[] {
  return equipe.filter(m => m.nome.trim()).map(m => ({ ...m, nome: m.nome.trim().toUpperCase(), empresa: (m.empresa ?? "").trim().toUpperCase(), funcao: (m.funcao ?? "").trim().toUpperCase() })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Mensagem de erro para o cabeçalho da PT, ou null se válido. */
export function validarPT(pt: { tipos: string[]; mao_obra: string; empresa_externa?: string | null; inicio?: string | null; termino?: string | null; local?: string | null; obra_id?: string | null }): string | null {
  if (!pt.tipos.length) return "Selecione ao menos um tipo de permissão.";
  if (pt.mao_obra === "externa" && !pt.empresa_externa?.trim()) return "Informe o nome da empresa da mão de obra externa.";
  if (!pt.obra_id && !pt.local?.trim()) return "Informe o local do trabalho.";
  if (pt.inicio && pt.termino && new Date(pt.termino) <= new Date(pt.inicio)) return "O término deve ser depois do início.";
  return null;
}
