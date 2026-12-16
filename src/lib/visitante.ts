/** Visitor screens are separate, browser-only empty demonstrations; no operational modules mount. */
export const MODULOS_VISITANTE = [
  { rota: "/", nome: "Dashboard", acao: "Criar inspeção" },
  { rota: "/obras", nome: "Obras", acao: "Salvar obra" },
  { rota: "/nova-inspecao", nome: "Nova Inspeção", acao: "Salvar inspeção" },
  { rota: "/inspecoes", nome: "Inspeções Realizadas", acao: "Gerar relatório" },
  { rota: "/checklists", nome: "Lista de Verificação", acao: "Salvar lista de verificação" },
  { rota: "/nao-conformidades", nome: "Não Conformidades", acao: "Salvar não conformidade" },
  { rota: "/documentos", nome: "Gestão Documental", acao: "Anexar documento" },
  { rota: "/lista-presenca", nome: "Lista de Presença", acao: "Salvar lista de presença" },
  { rota: "/permissao-trabalho", nome: "Permissão de Trabalho", acao: "Salvar Permissão de Trabalho" },
  { rota: "/plano-acao", nome: "Plano de Ação", acao: "Enviar plano de ação" },
  { rota: "/admin/dashboard-v2", nome: "Dashboard de Tendências", acao: "Gerar relatório de tendências" },
  { rota: "/relatorios", nome: "Relatórios", acao: "Gerar relatório" },
] as const;
export function moduloVisitante(rota: string) { return MODULOS_VISITANTE.find(m => m.rota === rota); }
export const CHAVE_VISITANTE = "previna-visitante";
