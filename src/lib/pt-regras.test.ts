import { describe, it as test } from "node:test";
import assert from "node:assert/strict";
import { precaucoesAtivas, normalizarEquipe, validarPT } from "./pt-regras";

const base = { tipos: ["Trabalho em Altura"], mao_obra: "interna", local: "TORRE A" };
describe("Regras da Permissão de Trabalho", () => {
  test("sem tipo marcado mostra só as precauções gerais", () => assert.equal(precaucoesAtivas([]).length, 1));
  test("tipos marcados ativam suas precauções específicas", () => assert.deepEqual(precaucoesAtivas(["Eletricidade", "Trabalho a Quente"]).map(g => g.grupo).slice(1), ["Precauções específicas — Trabalho a Quente", "Precauções específicas — Eletricidade"]));
  test("Outros não tem precauções específicas", () => assert.equal(precaucoesAtivas(["Outros"]).length, 1));
  test("equipe em caixa alta e A-Z, sem linhas vazias", () => assert.deepEqual(normalizarEquipe([{ nome: "zé", empresa: "acme" }, { nome: " " }, { nome: "ana" }]).map(m => m.nome), ["ANA", "ZÉ"]));
  test("exige ao menos um tipo", () => assert.ok(validarPT({ ...base, tipos: [] })));
  test("mão de obra externa exige empresa", () => assert.ok(validarPT({ ...base, mao_obra: "externa", empresa_externa: "" })));
  test("término antes do início é inválido", () => assert.ok(validarPT({ ...base, inicio: "2026-11-18T10:00", termino: "2026-11-18T09:00" })));
  test("PT completa é válida", () => assert.equal(validarPT({ ...base, inicio: "2026-11-18T08:00", termino: "2026-11-18T17:00" }), null));
});
