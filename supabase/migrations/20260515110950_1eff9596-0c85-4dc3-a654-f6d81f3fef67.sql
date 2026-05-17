
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('paciente', 'medico', 'admin');
CREATE TYPE public.estado_consulta AS ENUM ('pendente', 'confirmada', 'cancelada', 'concluida');
CREATE TYPE public.estado_fila AS ENUM ('aguardando', 'chamado', 'atendido', 'desistiu');
CREATE TYPE public.prioridade_fila AS ENUM ('normal', 'urgente', 'emergencia');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_completo TEXT NOT NULL,
  telefone TEXT,
  morada TEXT,
  bi TEXT,
  data_nascimento DATE,
  genero TEXT,
  idioma TEXT NOT NULL DEFAULT 'pt',
  modo_escuro BOOLEAN NOT NULL DEFAULT false,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ============ has_role function (security definer to avoid RLS recursion) ============
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

-- ============ ESPECIALIDADES ============
CREATE TABLE public.especialidades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL UNIQUE,
  descricao TEXT,
  icone TEXT NOT NULL DEFAULT 'Stethoscope',
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.especialidades ENABLE ROW LEVEL SECURITY;

-- ============ MEDICOS ============
CREATE TABLE public.medicos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  especialidade_id UUID NOT NULL REFERENCES public.especialidades(id),
  numero_inscricao TEXT NOT NULL UNIQUE,
  biografia TEXT,
  anos_experiencia INT DEFAULT 0,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.medicos ENABLE ROW LEVEL SECURITY;

-- ============ HORARIOS ============
CREATE TABLE public.horarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id UUID NOT NULL REFERENCES public.medicos(id) ON DELETE CASCADE,
  dia_semana INT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  duracao_consulta_min INT NOT NULL DEFAULT 30,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.horarios ENABLE ROW LEVEL SECURITY;

-- ============ CONSULTAS ============
CREATE TABLE public.consultas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  medico_id UUID NOT NULL REFERENCES public.medicos(id) ON DELETE RESTRICT,
  especialidade_id UUID NOT NULL REFERENCES public.especialidades(id),
  data_consulta DATE NOT NULL,
  hora_consulta TIME NOT NULL,
  motivo TEXT,
  observacoes_medicas TEXT,
  estado estado_consulta NOT NULL DEFAULT 'pendente',
  cancelada_por UUID REFERENCES auth.users(id),
  motivo_cancelamento TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(medico_id, data_consulta, hora_consulta)
);
ALTER TABLE public.consultas ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_consultas_paciente ON public.consultas(paciente_id);
CREATE INDEX idx_consultas_medico ON public.consultas(medico_id);
CREATE INDEX idx_consultas_data ON public.consultas(data_consulta);

-- ============ FILA DE ESPERA ============
CREATE TABLE public.fila_espera (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  especialidade_id UUID NOT NULL REFERENCES public.especialidades(id),
  medico_id UUID REFERENCES public.medicos(id) ON DELETE SET NULL,
  prioridade prioridade_fila NOT NULL DEFAULT 'normal',
  estado estado_fila NOT NULL DEFAULT 'aguardando',
  motivo TEXT,
  posicao SERIAL,
  numero_senha TEXT,
  chamado_em TIMESTAMPTZ,
  atendido_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fila_espera ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_fila_estado ON public.fila_espera(estado);

-- ============ DOCUMENTOS ============
CREATE TABLE public.documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consulta_id UUID REFERENCES public.consultas(id) ON DELETE SET NULL,
  nome TEXT NOT NULL,
  descricao TEXT,
  tipo TEXT,
  storage_path TEXT NOT NULL,
  tamanho_bytes BIGINT,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.documentos ENABLE ROW LEVEL SECURITY;

-- ============ ACTIVITY LOGS ============
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  acao TEXT NOT NULL,
  entidade TEXT,
  entidade_id UUID,
  detalhes JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ============ updated_at trigger function ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_consultas_updated BEFORE UPDATE ON public.consultas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ Auto-create profile + paciente role on signup ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nome_completo, telefone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome_completo', NEW.email),
    NEW.raw_user_meta_data->>'telefone'
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'paciente');
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ RLS POLICIES ============

-- profiles
CREATE POLICY "users view own profile" ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'medico'));
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins insert profile" ON public.profiles FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR auth.uid() = id);

-- user_roles
CREATE POLICY "users view own roles" ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- especialidades (public read for authenticated)
CREATE POLICY "any authenticated can view ativas" ON public.especialidades FOR SELECT
  TO authenticated USING (ativo OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage especialidades" ON public.especialidades FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- medicos
CREATE POLICY "any authenticated view ativos" ON public.medicos FOR SELECT
  TO authenticated USING (ativo OR public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id);
CREATE POLICY "admins manage medicos" ON public.medicos FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- horarios
CREATE POLICY "any authenticated view horarios" ON public.horarios FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "admins manage horarios" ON public.horarios FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "medicos manage own horarios" ON public.horarios FOR ALL
  USING (EXISTS (SELECT 1 FROM public.medicos m WHERE m.id = medico_id AND m.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.medicos m WHERE m.id = medico_id AND m.user_id = auth.uid()));

-- consultas
CREATE POLICY "paciente view own" ON public.consultas FOR SELECT
  USING (paciente_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.medicos m WHERE m.id = medico_id AND m.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "paciente create own" ON public.consultas FOR INSERT
  WITH CHECK (paciente_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "update consulta" ON public.consultas FOR UPDATE
  USING (paciente_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.medicos m WHERE m.id = medico_id AND m.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete consulta" ON public.consultas FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- fila_espera
CREATE POLICY "view fila" ON public.fila_espera FOR SELECT
  USING (paciente_id = auth.uid()
    OR public.has_role(auth.uid(), 'medico')
    OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "paciente entra fila" ON public.fila_espera FOR INSERT
  WITH CHECK (paciente_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "manage fila" ON public.fila_espera FOR UPDATE
  USING (paciente_id = auth.uid() OR public.has_role(auth.uid(), 'medico') OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete fila" ON public.fila_espera FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- documentos
CREATE POLICY "view own docs" ON public.documentos FOR SELECT
  USING (owner_id = auth.uid()
    OR uploaded_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR (consulta_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.consultas c JOIN public.medicos m ON m.id = c.medico_id
      WHERE c.id = consulta_id AND m.user_id = auth.uid()
    )));
CREATE POLICY "upload docs" ON public.documentos FOR INSERT
  WITH CHECK (uploaded_by = auth.uid());
CREATE POLICY "delete own docs" ON public.documentos FOR DELETE
  USING (owner_id = auth.uid() OR uploaded_by = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- activity_logs (admin only view)
CREATE POLICY "admins view logs" ON public.activity_logs FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "any insert log" ON public.activity_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============ STORAGE BUCKET ============
INSERT INTO storage.buckets (id, name, public) VALUES ('documentos-medicos', 'documentos-medicos', false);

CREATE POLICY "view own storage docs" ON storage.objects FOR SELECT
  USING (bucket_id = 'documentos-medicos' AND (
    auth.uid()::text = (storage.foldername(name))[1]
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'medico')
  ));
CREATE POLICY "upload own storage docs" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'documentos-medicos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "delete own storage docs" ON storage.objects FOR DELETE
  USING (bucket_id = 'documentos-medicos' AND (
    auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')
  ));

-- ============ SEED ESPECIALIDADES ============
INSERT INTO public.especialidades (nome, descricao, icone) VALUES
  ('Clínica Geral', 'Atendimento médico geral e cuidados primários', 'Stethoscope'),
  ('Pediatria', 'Cuidados médicos para crianças e adolescentes', 'Baby'),
  ('Ginecologia', 'Saúde da mulher e cuidados reprodutivos', 'Flower2'),
  ('Cardiologia', 'Diagnóstico e tratamento de doenças do coração', 'HeartPulse'),
  ('Ortopedia', 'Tratamento de ossos, músculos e articulações', 'Bone'),
  ('Dermatologia', 'Cuidados da pele, cabelo e unhas', 'Sparkles');
