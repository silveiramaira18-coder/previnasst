import { it } from "node:test";
import assert from "node:assert/strict";
import { MODULOS_VISITANTE, moduloVisitante } from "./visitante";
it("visitante navega nos 12 módulos solicitados", () => assert.deepEqual(MODULOS_VISITANTE.map(m => m.rota), ["/", "/obras", "/nova-inspecao", "/inspecoes", "/checklists", "/nao-conformidades", "/documentos", "/lista-presenca", "/permissao-trabalho", "/plano-acao", "/admin/dashboard-v2", "/relatorios"]));
it("painel de usuários reais não integra a demonstração", () => assert.equal(moduloVisitante("/admin"), undefined));
