CREATE TABLE public.permissoes_trabalho (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  company_id uuid REFERENCES public.companies(id),
  numero text NOT NULL DEFAULT ('PT-' || to_char(now(),'YYMMDD-HH24MISS')),
  tipos text[] NOT NULL DEFAULT '{}',
  tipo_outros text,
  mao_obra text NOT NULL DEFAULT 'interna',
  empresa_externa text,
  inicio timestamptz,
  termino timestamptz,
  concluido boolean NOT NULL DEFAULT false,
  obra_id uuid REFERENCES public.obras(id) ON DELETE SET NULL,
  local text,
  equipamento text,
  equipamento_desligado text,
  descricao text,
  riscos text[] NOT NULL DEFAULT '{}',
  riscos_outros text,
  equipamentos text[] NOT NULL DEFAULT '{}',
  epis text[] NOT NULL DEFAULT '{}',
  epcs text[] NOT NULL DEFAULT '{}',
  precaucoes jsonb NOT NULL DEFAULT '{}'::jsonb,
  equipe jsonb NOT NULL DEFAULT '[]'::jsonb,
  responsaveis jsonb NOT NULL DEFAULT '{}'::jsonb,
  modo_assinatura text NOT NULL DEFAULT 'manual',
  fotos jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.permissoes_trabalho TO authenticated;
GRANT ALL ON public.permissoes_trabalho TO service_role;
ALTER TABLE public.permissoes_trabalho ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_read ON public.permissoes_trabalho FOR SELECT TO authenticated USING (public.can_read_company(company_id));
CREATE POLICY tenant_insert ON public.permissoes_trabalho FOR INSERT TO authenticated WITH CHECK (public.can_read_company(company_id) AND (user_id = auth.uid() OR public.is_admin_principal(auth.uid())));
CREATE POLICY tenant_update ON public.permissoes_trabalho FOR UPDATE TO authenticated USING (public.can_read_company(company_id) AND (user_id = auth.uid() OR public.is_admin_principal(auth.uid()))) WITH CHECK (public.can_read_company(company_id) AND (user_id = auth.uid() OR public.is_admin_principal(auth.uid())));
CREATE POLICY tenant_delete ON public.permissoes_trabalho FOR DELETE TO authenticated USING (public.can_read_company(company_id) AND (user_id = auth.uid() OR public.is_admin_principal(auth.uid())));
CREATE TRIGGER record_company BEFORE INSERT OR UPDATE ON public.permissoes_trabalho FOR EACH ROW EXECUTE FUNCTION public.enforce_record_company();
CREATE TRIGGER pt_updated_at BEFORE UPDATE ON public.permissoes_trabalho FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();