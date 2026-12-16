import { useQuery } from "@tanstack/react-query";
import { Camera, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { urlAssinada } from "@/lib/fotos";
import { enviarArquivoPT, type EtapaFoto, type FotoPT } from "@/lib/pt";

export function Miniatura({ caminho, onRemover, legenda }: { caminho: string; onRemover?: () => void; legenda?: string | null }) {
  const { data: url } = useQuery({ queryKey: ["url-assinada", caminho], queryFn: () => urlAssinada(caminho), staleTime: 30 * 60_000 });
  return <figure className="relative w-24"><div className="size-24 overflow-hidden rounded-md border bg-muted">{url && (/\.pdf$/i.test(caminho) ? <a href={url} target="_blank" rel="noreferrer" className="flex size-full items-center justify-center text-xs font-semibold">PDF</a> : <img src={url} alt={legenda ?? "Foto"} className="size-full object-cover" />)}</div>{legenda && <figcaption className="mt-1 truncate text-[11px] text-muted-foreground">{legenda}</figcaption>}{onRemover && <Button size="icon" variant="destructive" type="button" aria-label="Remover foto" onClick={onRemover} className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground"><X className="size-3" /></Button>}</figure>;
}

/** Upload de fotos de uma etapa da PT (local, EPIs ou equipe). */
export function FotosEtapa({ etapa, fotos, onChange, rotulo, refs }: { etapa: EtapaFoto; fotos: FotoPT[]; onChange: (f: FotoPT[]) => void; rotulo: string; refs?: string[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [ref, setRef] = useState("");
  const [enviando, setEnviando] = useState(false);
  const desta = fotos.filter(f => f.etapa === etapa);
  const enviar = async (arquivos: FileList | null) => {
    if (!arquivos?.length) return;
    setEnviando(true);
    try {
      const novas: FotoPT[] = [];
      for (const a of Array.from(arquivos)) novas.push({ etapa, caminho: await enviarArquivoPT(a), ref: ref || null });
      onChange([...fotos, ...novas]);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Falha ao enviar foto."); }
    finally { setEnviando(false); if (input.current) input.current.value = ""; }
  };
  return <div className="space-y-2 rounded-md border border-dashed p-3">
    <div className="flex flex-wrap items-center gap-2">
      {refs && refs.length > 0 && <select aria-label="EPI da foto" value={ref} onChange={e => setRef(e.target.value)} className="h-10 rounded-md border bg-background px-2 text-sm"><option value="">Foto geral</option>{refs.map(r => <option key={r} value={r}>{r}</option>)}</select>}
      <Button type="button" variant="secondary" disabled={enviando} onClick={() => input.current?.click()}><Camera className="size-4" /> {enviando ? "Enviando…" : rotulo}</Button>
      <input ref={input} type="file" accept="image/*" capture="environment" multiple hidden onChange={e => void enviar(e.target.files)} />
    </div>
    {desta.length > 0 && <div className="flex flex-wrap gap-3">{desta.map(f => <Miniatura key={f.caminho} caminho={f.caminho} legenda={f.ref ?? null} onRemover={() => onChange(fotos.filter(x => x.caminho !== f.caminho))} />)}</div>}
  </div>;
}
