import { urlAssinada } from "@/lib/fotos";
import { PAPEIS, type PermissaoTrabalho } from "@/lib/pt";
import { precaucoesAtivas } from "@/lib/pt-regras";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] ?? c));
const dataHora = (iso: string | null) => iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
const lista = (xs: string[]) => xs.length ? xs.map(esc).join(" • ") : "—";

/** Abre a PT em uma janela para imprimir ou salvar como PDF. Chamado só em clique. */
export async function imprimirPT(pt: PermissaoTrabalho, obra: string | null, logo: string | null) {
  const janela = window.open("", "_blank");
  if (!janela) throw new Error("Permita pop-ups para imprimir.");
  const urls = new Map<string, string>();
  await Promise.all([...pt.fotos.map(f => f.caminho), ...pt.equipe.map(m => m.anexo).filter((x): x is string => !!x && !/\.pdf$/i.test(x))].map(async c => { try { urls.set(c, await urlAssinada(c)); } catch { /* foto indisponível */ } }));
  const fotos = (etapa: string) => pt.fotos.filter(f => f.etapa === etapa && urls.has(f.caminho)).map(f => `<figure><img src="${urls.get(f.caminho)}"/><figcaption>${esc(f.ref ?? "")}</figcaption></figure>`).join("");
  const prec = precaucoesAtivas(pt.tipos).map(g => `<tr><th colspan="2">${esc(g.grupo)}</th></tr>${g.perguntas.map(q => `<tr><td>${esc(q)}</td><td class="c">${esc(pt.precaucoes[q] ?? "")}</td></tr>`).join("")}`).join("");
  const equipe = pt.equipe.map((m, i) => `<tr><td class="c">${i + 1}</td><td>${esc(m.nome)}</td><td>${esc(m.funcao)}</td><td>${esc(m.empresa)}</td><td>${esc(m.cpf)}</td><td class="c">${m.anexo && urls.has(m.anexo) ? `<img class="mini" src="${urls.get(m.anexo)}"/>` : m.anexo ? "PDF anexo" : ""}</td></tr>`).join("");
  const resp = PAPEIS.map(p => { const r = pt.responsaveis[p.id]; const ass = pt.modo_assinatura === "digital" ? r?.assinatura : null; return `<td><b>${esc(p.titulo)}</b><br/>${esc(r?.nome ?? "")}<div class="ass">${ass ? `<img src="${ass}"/>` : ""}</div><small>Assinatura</small></td>`; }).join("");
  janela.document.write(`<!doctype html><html><head><title>Permissão de Trabalho ${esc(pt.numero)}</title><style>
  body{font-family:Arial,sans-serif;color:#000;font-size:11px;margin:16px}h1{font-size:18px;text-align:center;margin:6px 0}h2{font-size:12px;background:#e5e5e5;padding:4px;margin:12px 0 4px;border:1px solid #333}
  table{width:100%;border-collapse:collapse}td,th{border:1px solid #333;padding:4px;vertical-align:top;text-align:left}.c{text-align:center}.logo{max-height:50px}
  .fotos{display:flex;flex-wrap:wrap;gap:6px}.fotos figure{margin:0;width:120px}.fotos img{width:120px;height:90px;object-fit:cover;border:1px solid #333}figcaption{font-size:9px}
  .mini{width:50px;height:50px;object-fit:cover}.ass{height:50px;border-bottom:1px solid #000;margin:4px 0}.ass img{height:48px}section,tr,figure{break-inside:avoid}</style></head><body>
  ${logo ? `<img class="logo" src="${logo}"/>` : ""}<h1>PERMISSÃO DE TRABALHO — ${esc(pt.numero)}</h1>
  <h2>TIPO DE PERMISSÃO</h2><p>${lista(pt.tipos)}${pt.tipo_outros ? ` (${esc(pt.tipo_outros)})` : ""}</p>
  <h2>INFORMAÇÕES GERAIS</h2><table><tr><td><b>Mão de obra:</b> ${pt.mao_obra === "externa" ? `Externa — ${esc(pt.empresa_externa)}` : "Interna"}</td><td><b>Concluído:</b> ${pt.concluido ? "Sim" : "Não"}</td></tr><tr><td><b>Início:</b> ${dataHora(pt.inicio)}</td><td><b>Término:</b> ${dataHora(pt.termino)}</td></tr><tr><td colspan="2"><b>Local:</b> ${esc([obra, pt.local].filter(Boolean).join(" — "))}</td></tr><tr><td><b>Equipamento envolvido:</b> ${esc(pt.equipamento)}</td><td><b>Desligado:</b> ${esc({ S: "Sim", N: "Não", NA: "NA" }[pt.equipamento_desligado ?? ""] ?? "")}</td></tr><tr><td colspan="2"><b>Descrição do trabalho:</b> ${esc(pt.descricao)}</td></tr></table>
  <div class="fotos">${fotos("local")}</div>
  <h2>RISCOS POTENCIAIS</h2><p>${lista(pt.riscos)}${pt.riscos_outros ? ` • ${esc(pt.riscos_outros)}` : ""}</p>
  <h2>EQUIPAMENTOS UTILIZADOS</h2><p>${lista(pt.equipamentos)}</p>
  <h2>EPIs / EPCs</h2><p><b>EPIs:</b> ${lista(pt.epis)}<br/><b>EPCs:</b> ${lista(pt.epcs)}</p><div class="fotos">${fotos("epi")}</div>
  <h2>PRECAUÇÕES (N / S / NA)</h2><table>${prec}</table>
  <h2>EQUIPE EXECUTORA</h2><table><tr><th>Nº</th><th>NOME COMPLETO</th><th>FUNÇÃO</th><th>EMPRESA</th><th>CPF</th><th>FOTO</th></tr>${equipe}</table><div class="fotos">${fotos("equipe")}</div>
  <h2>RESPONSÁVEIS E APROVAÇÕES</h2><table><tr>${resp}</tr></table>
  <script>window.onload=()=>setTimeout(()=>window.print(),400)</script></body></html>`);
  janela.document.close();
}
