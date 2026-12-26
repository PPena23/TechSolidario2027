-- Aulas no formato v2 (docs/05-ESQUEMA-IMPORTACAO-AULAS.json): versões, importação, recursos e progresso por etapa.
--
-- Como funciona:
--  * importar_aula grava o arquivo como RASCUNHO numa nova versão. Nunca publica.
--  * O que o aluno pode ver (conteudo) fica separado do que é só da equipe (aula_versoes_privado):
--    gabarito e explicações das questões, notas do professor, cronograma e notas da revisão (R8).
--  * Reimportar o mesmo conteúdo não cria nada: a versão é identificada pelo hash do JSON normalizado.
--  * publicar_versao (só coordenação) copia a versão para aulas/atividades/questoes/gabaritos.
--    Publicar uma versão antiga é a reversão.
-- Aditiva: as 52 aulas-base e tudo o que já existe continuam iguais.

-- 1. Chave estável da aula: curso/NN-slug. Nunca muda depois de criada.
alter table public.aulas add column if not exists chave text;
alter table public.aulas drop constraint if exists aulas_chave_valida;
alter table public.aulas add constraint aulas_chave_valida check (chave ~ '^[a-z0-9-]+/[0-9]{2}-[a-z0-9-]+$');
create unique index if not exists aulas_chave_unica on public.aulas (chave) where chave is not null;

create or replace function interno.chave_fixa() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.chave is not null and new.chave is distinct from old.chave then raise exception 'chave_nao_muda'; end if;
  return new;
end $$;
drop trigger if exists aulas_chave_fixa on public.aulas;
create trigger aulas_chave_fixa before update of chave on public.aulas for each row execute function interno.chave_fixa();

grant execute on function interno.aula_aberta(uuid, uuid) to authenticated;

-- 2. Histórico de importações (inclusive as recusadas por conflito).
create table if not exists public.importacoes (
  id uuid primary key default gen_random_uuid(),
  chave text not null check (char_length(chave) <= 120),
  curso_id text not null,
  numero smallint not null,
  arquivo text check (char_length(arquivo) <= 200),
  hash text not null check (hash ~ '^[a-f0-9]{64}$'),
  resultado text not null check (resultado in ('criada', 'vinculada', 'nova_versao', 'sem_mudanca', 'reativada', 'conflito')),
  aula_id uuid references public.aulas(id) on delete set null,
  versao_id uuid,
  detalhes jsonb,
  por uuid default auth.uid(),
  em timestamptz not null default now()
);

-- 3. Versões. Uma publicada e um rascunho por aula, no máximo.
create table if not exists public.aula_versoes (
  id uuid primary key default gen_random_uuid(),
  aula_id uuid not null references public.aulas(id) on delete cascade,
  versao integer not null check (versao >= 1),
  hash text not null check (hash ~ '^[a-f0-9]{64}$'),
  versao_conteudo text,
  situacao text not null default 'rascunho' check (situacao in ('rascunho', 'publicada', 'arquivada', 'descartada')),
  conteudo jsonb not null,
  importacao_id uuid references public.importacoes(id) on delete set null,
  criada_por uuid default auth.uid(),
  criada_em timestamptz not null default now(),
  publicada_por uuid,
  publicada_em timestamptz,
  unique (aula_id, versao),
  unique (aula_id, hash)
);
create unique index if not exists aula_versoes_uma_publicada on public.aula_versoes (aula_id) where situacao = 'publicada';
create unique index if not exists aula_versoes_um_rascunho on public.aula_versoes (aula_id) where situacao = 'rascunho';
alter table public.importacoes drop constraint if exists importacoes_versao_fk;
alter table public.importacoes add constraint importacoes_versao_fk foreign key (versao_id) references public.aula_versoes(id) on delete set null;
alter table public.aulas add column if not exists versao_id uuid references public.aula_versoes(id) on delete set null;
comment on column public.aulas.versao_id is 'Versão v2 publicada. Nula nas aulas do editor antigo.';

-- Parte só da equipe: nunca chega ao aluno.
create table if not exists public.aula_versoes_privado (
  versao_id uuid primary key references public.aula_versoes(id) on delete cascade,
  professor jsonb not null default '{}'::jsonb,
  cronograma jsonb not null default '[]'::jsonb,
  notas_da_revisao text,
  autores jsonb not null default '[]'::jsonb,
  gabaritos jsonb not null default '[]'::jsonb
);

-- 4. Recursos (imagens, PDFs, simuladores). O arquivo vai para o bucket "aulas" com o nome <sha256>.<extensão>.
create table if not exists public.recursos (
  versao_id uuid not null references public.aula_versoes(id) on delete cascade,
  recurso text not null check (recurso ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  arquivo text not null check (arquivo ~ '^[a-z0-9._-]+\.(webp|png|jpg|svg|pdf|zip|mp3)$'),
  tipo text not null check (tipo in ('imagem', 'simulador', 'pdf', 'audio')),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  bytes integer not null check (bytes between 1 and 1572864),
  caminho text not null,
  primary key (versao_id, recurso)
);

-- 5. Progresso por etapa (retomada). Gravado só pela função registrar_etapa.
create table if not exists public.progresso_etapas (
  aula_id uuid not null references public.aulas(id) on delete cascade,
  etapa text not null check (etapa ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  versao_id uuid references public.aula_versoes(id) on delete set null,
  vista_em timestamptz not null default now(),
  concluida_em timestamptz,
  primary key (aula_id, etapa, user_id)
);

-- 6. Tentativas de cada questionário v2 (uma aula pode ter vários).
create table if not exists public.tentativas_questionario (
  aula_id uuid not null references public.aulas(id) on delete cascade,
  questionario text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  acertos smallint not null,
  total smallint not null,
  tentativas smallint not null default 1,
  respondido_em timestamptz not null default now(),
  primary key (aula_id, questionario, user_id)
);

-- Questões e gabaritos ganham o vínculo com o questionário e as explicações (só equipe).
alter table public.questoes add column if not exists questionario text, add column if not exists habilidade text;
alter table public.gabaritos add column if not exists explicacoes text[];

-- 7. Permissões
alter table public.importacoes enable row level security;
alter table public.aula_versoes enable row level security;
alter table public.aula_versoes_privado enable row level security;
alter table public.recursos enable row level security;
alter table public.progresso_etapas enable row level security;
alter table public.tentativas_questionario enable row level security;

create policy "Importações: equipe do curso vê" on public.importacoes for select to authenticated using (interno.leciona_curso(curso_id));
create policy "Versões: equipe do curso vê" on public.aula_versoes for select to authenticated using (interno.leciona_curso(interno.curso_da_aula(aula_id)));
create policy "Versões privadas: equipe do curso vê" on public.aula_versoes_privado for select to authenticated
  using (interno.leciona_curso(interno.curso_da_aula((select v.aula_id from public.aula_versoes v where v.id = versao_id))));
create policy "Recursos: equipe do curso vê" on public.recursos for select to authenticated
  using (interno.leciona_curso(interno.curso_da_aula((select v.aula_id from public.aula_versoes v where v.id = versao_id))));
create policy "Progresso por etapa: o aluno vê o seu, o professor da turma vê" on public.progresso_etapas for select to authenticated
  using (user_id = (select auth.uid()) or interno.avalia(user_id, interno.curso_da_aula(aula_id)));
create policy "Tentativas: o aluno vê as suas, o professor da turma vê" on public.tentativas_questionario for select to authenticated
  using (user_id = (select auth.uid()) or interno.avalia(user_id, interno.curso_da_aula(aula_id)));

-- Só leitura direta. Tudo o que grava passa pelas funções abaixo.
grant select on public.importacoes, public.aula_versoes, public.aula_versoes_privado, public.recursos,
  public.progresso_etapas, public.tentativas_questionario to authenticated;

-- Arquivos das aulas: equipe envia; quem está logado lê (o nome é o hash, não dá para adivinhar).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('aulas', 'aulas', false, 1572864, array['image/webp', 'image/png', 'image/jpeg', 'image/svg+xml', 'application/pdf', 'application/zip', 'audio/mpeg'])
  on conflict (id) do nothing;
drop policy if exists "Aulas (arquivos): logado lê" on storage.objects;
drop policy if exists "Aulas (arquivos): equipe envia" on storage.objects;
create policy "Aulas (arquivos): logado lê" on storage.objects for select to authenticated using (bucket_id = 'aulas');
create policy "Aulas (arquivos): equipe envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'aulas' and (select interno.tem_papel('coordenacao', 'professor')));

-- 8. Auditoria das versões (sem copiar o conteúdo inteiro).
create or replace function interno.auditar_versao() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.auditoria (tabela, acao, antes, depois) values ('aula_versoes', tg_op,
    case when tg_op <> 'INSERT' then jsonb_build_object('id', old.id, 'aula_id', old.aula_id, 'versao', old.versao, 'situacao', old.situacao, 'hash', old.hash) end,
    case when tg_op <> 'DELETE' then jsonb_build_object('id', new.id, 'aula_id', new.aula_id, 'versao', new.versao, 'situacao', new.situacao, 'hash', new.hash) end);
  return coalesce(new, old);
end $$;
drop trigger if exists aula_versoes_auditoria on public.aula_versoes;
create trigger aula_versoes_auditoria after insert or update or delete on public.aula_versoes for each row execute function interno.auditar_versao();

-- 9. Separação público × privado (R8). Função pura: recebe a aula v2 e devolve as duas partes.
create or replace function interno.separar_aula(p jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'publico', (p - 'notas_da_revisao' - 'cronograma' - 'autores')
      || jsonb_build_object('etapas', coalesce((select jsonb_agg(e - 'professor' order by i) from jsonb_array_elements(p->'etapas') with ordinality t(e, i)), '[]'::jsonb))
      || case when p ? 'questionarios' then jsonb_build_object('questionarios', coalesce((
           select jsonb_agg(q || jsonb_build_object('questoes', (
             select jsonb_agg(x - 'correta' - 'explicacoes' order by j) from jsonb_array_elements(q->'questoes') with ordinality u(x, j))) order by i)
           from jsonb_array_elements(p->'questionarios') with ordinality t(q, i)), '[]'::jsonb)) else '{}'::jsonb end,
    'privado', jsonb_build_object(
      'professor', coalesce((select jsonb_object_agg(e->>'id', e->'professor') from jsonb_array_elements(p->'etapas') e where e ? 'professor'), '{}'::jsonb),
      'cronograma', coalesce(p->'cronograma', '[]'::jsonb),
      'notas_da_revisao', p->'notas_da_revisao',
      'autores', coalesce(p->'autores', '[]'::jsonb),
      'gabaritos', coalesce((select jsonb_agg(jsonb_build_object('questionario', q->>'id', 'questao', j - 1, 'correta', (x->>'correta')::int,
          'explicacoes', coalesce(x->'explicacoes', '[]'::jsonb)) order by i, j)
        from jsonb_array_elements(p->'questionarios') with ordinality t(q, i), jsonb_array_elements(q->'questoes') with ordinality u(x, j)), '[]'::jsonb))) $$;

-- Conferências que o servidor repete, mesmo que a tela já tenha validado (a tela pode ser contornada).
create or replace function interno.conferir_aula_v2(p jsonb) returns text[]
language plpgsql stable set search_path = '' as $$
declare erros text[] := '{}'; v_ids text[]; v_chave text := p->>'chave'; n int;
begin
  if p->>'formato' is distinct from 'tech-solidario/aula@2' then erros := array_append(erros, 'formato: precisa ser tech-solidario/aula@2'); end if;
  if v_chave is null or v_chave !~ '^[a-z0-9-]+/[0-9]{2}-[a-z0-9-]+$' then erros := array_append(erros, 'chave inválida'); return erros; end if;
  if split_part(v_chave, '/', 1) is distinct from p->>'curso' then erros := array_append(erros, 'R7: a chave não é do curso informado'); end if;
  if substring(v_chave from '/([0-9]{2})-')::int is distinct from (p->>'numero')::int then erros := array_append(erros, 'R7: o número da chave difere de numero'); end if;
  if not exists (select 1 from public.cursos c where c.id = p->>'curso') then erros := array_append(erros, 'curso inexistente'); end if;
  if jsonb_typeof(p->'etapas') is distinct from 'array' or jsonb_array_length(p->'etapas') = 0 then erros := array_append(erros, 'sem etapas'); return erros; end if;
  select array_agg(id) into v_ids from (
    select e->>'id' id from jsonb_array_elements(p->'etapas') e
    union all select r->>'id' from jsonb_array_elements(coalesce(p->'recursos', '[]')) r
    union all select a->>'codigo' from jsonb_array_elements(coalesce(p->'atividades', '[]')) a
    union all select q->>'id' from jsonb_array_elements(coalesce(p->'questionarios', '[]')) q
    union all select h->>'id' from jsonb_array_elements(coalesce(p->'habilidades', '[]')) h) t;
  if (select count(*) from unnest(v_ids)) <> (select count(distinct x) from unnest(v_ids) x) then erros := array_append(erros, 'R1: identificador repetido'); end if;
  select count(*) into n from jsonb_array_elements(coalesce(p->'questionarios', '[]')) q, jsonb_array_elements(q->'questoes') x
    where jsonb_typeof(x->'correta') is distinct from 'number' or (x->>'correta')::int < 0 or (x->>'correta')::int >= jsonb_array_length(x->'alternativas');
  if n > 0 then erros := array_append(erros, 'R8: resposta correta fora das alternativas'); end if;
  if p::text ~* '<\s*/?\s*(script|iframe|style|object|embed)' then erros := array_append(erros, 'R10: HTML ou script no texto'); end if;
  return erros;
end $$;

-- 10. Prévia: o que acontece se importar este arquivo. Não grava nada.
create or replace function public.previa_importacao(p_aula jsonb) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_erros text[]; v_hash text; a record; b record; v record; atual record;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  if not interno.leciona_curso(p_aula->>'curso') then raise exception 'sem_acesso'; end if;
  v_erros := interno.conferir_aula_v2(p_aula);
  if cardinality(v_erros) > 0 then return json_build_object('situacao', 'invalida', 'erros', v_erros); end if;
  v_hash := encode(sha256(convert_to(p_aula::text, 'UTF8')), 'hex');
  select id, curso_id, numero, titulo into a from public.aulas where chave = p_aula->>'chave';
  if found and (a.curso_id <> p_aula->>'curso' or a.numero <> (p_aula->>'numero')::int) then
    return json_build_object('situacao', 'conflito', 'hash', v_hash, 'motivo', 'a chave já existe em outro curso ou número',
      'existente', json_build_object('aula_id', a.id, 'curso', a.curso_id, 'numero', a.numero, 'titulo', a.titulo));
  end if;
  if not found then
    select id, chave, titulo, publicada into b from public.aulas where curso_id = p_aula->>'curso' and numero = (p_aula->>'numero')::int;
    if found and b.chave is not null then
      return json_build_object('situacao', 'conflito', 'hash', v_hash, 'motivo', 'o número já pertence a outra chave',
        'existente', json_build_object('aula_id', b.id, 'chave', b.chave, 'titulo', b.titulo));
    end if;
    if found then
      return json_build_object('situacao', 'vincular', 'hash', v_hash,
        'existente', json_build_object('aula_id', b.id, 'titulo', b.titulo, 'publicada', b.publicada));
    end if;
    return json_build_object('situacao', 'nova', 'hash', v_hash);
  end if;
  select id, versao, situacao into v from public.aula_versoes where aula_id = a.id and hash = v_hash;
  if found then
    return json_build_object('situacao', 'sem_mudanca', 'hash', v_hash, 'aula_id', a.id, 'versao', v.versao, 'versao_situacao', v.situacao);
  end if;
  select x.id, x.versao, x.situacao, x.conteudo, pv.professor, pv.cronograma, pv.gabaritos into atual
    from public.aula_versoes x left join public.aula_versoes_privado pv on pv.versao_id = x.id
    where x.aula_id = a.id and x.situacao in ('rascunho', 'publicada') order by (x.situacao = 'rascunho') desc, x.versao desc limit 1;
  return json_build_object('situacao', 'nova_versao', 'hash', v_hash, 'aula_id', a.id,
    'anterior', case when atual.id is null then null else json_build_object('versao_id', atual.id, 'versao', atual.versao, 'situacao', atual.situacao,
      'conteudo', atual.conteudo, 'professor', atual.professor, 'cronograma', atual.cronograma, 'gabaritos', atual.gabaritos) end);
end $$;
revoke execute on function public.previa_importacao(jsonb) from public, anon;
grant execute on function public.previa_importacao(jsonb) to authenticated;

-- 11. Importa como rascunho. Tudo numa transação: ou entra inteiro, ou nada muda (exceto o registro do conflito).
create or replace function public.importar_aula(p_aula jsonb, p_arquivo text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  pv json := public.previa_importacao(p_aula);
  v_sit text := pv->>'situacao'; v_hash text := pv->>'hash'; v_aula uuid; v_versao uuid; v_num int; v_imp uuid;
  partes jsonb := interno.separar_aula(p_aula); v_resultado text;
begin
  if v_sit = 'invalida' then raise exception 'aula_invalida: %', array_to_string(array(select json_array_elements_text(pv->'erros')), '; '); end if;
  if v_sit = 'conflito' then
    insert into public.importacoes (chave, curso_id, numero, arquivo, hash, resultado, aula_id, detalhes)
      values (p_aula->>'chave', p_aula->>'curso', (p_aula->>'numero')::int, p_arquivo, v_hash, 'conflito',
              (pv->'existente'->>'aula_id')::uuid, pv::jsonb);
    return json_build_object('resultado', 'conflito', 'motivo', pv->>'motivo', 'existente', pv->'existente');
  end if;
  if v_sit = 'sem_mudanca' and pv->>'versao_situacao' = 'descartada' then
    -- O mesmo conteúdo de um rascunho descartado volta a ser o rascunho (não cria versão nova).
    v_aula := (pv->>'aula_id')::uuid;
    perform 1 from public.aulas where id = v_aula for update;
    update public.aula_versoes set situacao = 'descartada' where aula_id = v_aula and situacao = 'rascunho';
    update public.aula_versoes set situacao = 'rascunho' where aula_id = v_aula and hash = v_hash returning id into v_versao;
    insert into public.importacoes (chave, curso_id, numero, arquivo, hash, resultado, aula_id, versao_id)
      values (p_aula->>'chave', p_aula->>'curso', (p_aula->>'numero')::int, p_arquivo, v_hash, 'reativada', v_aula, v_versao);
    return json_build_object('resultado', 'reativada', 'aula_id', v_aula, 'versao_id', v_versao, 'versao', (pv->>'versao')::int);
  end if;
  if v_sit = 'sem_mudanca' then
    insert into public.importacoes (chave, curso_id, numero, arquivo, hash, resultado, aula_id, versao_id)
      values (p_aula->>'chave', p_aula->>'curso', (p_aula->>'numero')::int, p_arquivo, v_hash, 'sem_mudanca', (pv->>'aula_id')::uuid,
              (select id from public.aula_versoes where aula_id = (pv->>'aula_id')::uuid and hash = v_hash));
    return json_build_object('resultado', 'sem_mudanca', 'aula_id', pv->>'aula_id', 'versao', (pv->>'versao')::int);
  end if;

  if v_sit = 'nova' then
    insert into public.aulas (curso_id, numero, titulo, subtitulo, chave, encontro, publicada, obrigatoria, diagnostica, exige_presenca,
                              duracao_presencial, duracao_online)
      values (p_aula->>'curso', (p_aula->>'numero')::int, p_aula->>'titulo', p_aula->>'subtitulo', p_aula->>'chave',
              (p_aula->>'encontro')::int, false, coalesce((p_aula->>'obrigatoria')::boolean, true),
              coalesce((p_aula->>'diagnostica')::boolean, false), coalesce((p_aula->>'exige_presenca')::boolean, true),
              (p_aula->>'duracao_presencial')::int, (p_aula->>'duracao_online')::int)
      returning id into v_aula;
    v_resultado := 'criada';
  elsif v_sit = 'vincular' then
    v_aula := (pv->'existente'->>'aula_id')::uuid;
    update public.aulas set chave = p_aula->>'chave' where id = v_aula and chave is null;
    v_resultado := 'vinculada';
  else
    v_aula := (pv->>'aula_id')::uuid;
    v_resultado := 'nova_versao';
  end if;
  perform 1 from public.aulas where id = v_aula for update; -- duas importações da mesma aula não se cruzam

  insert into public.importacoes (chave, curso_id, numero, arquivo, hash, resultado, aula_id)
    values (p_aula->>'chave', p_aula->>'curso', (p_aula->>'numero')::int, p_arquivo, v_hash, v_resultado, v_aula)
    returning id into v_imp;
  update public.aula_versoes set situacao = 'descartada' where aula_id = v_aula and situacao = 'rascunho';
  select coalesce(max(versao), 0) + 1 into v_num from public.aula_versoes where aula_id = v_aula;
  insert into public.aula_versoes (aula_id, versao, hash, versao_conteudo, conteudo, importacao_id)
    values (v_aula, v_num, v_hash, p_aula->>'versao_conteudo', partes->'publico', v_imp)
    returning id into v_versao;
  insert into public.aula_versoes_privado (versao_id, professor, cronograma, notas_da_revisao, autores, gabaritos)
    values (v_versao, partes->'privado'->'professor', partes->'privado'->'cronograma', partes->'privado'->>'notas_da_revisao',
            partes->'privado'->'autores', partes->'privado'->'gabaritos');
  insert into public.recursos (versao_id, recurso, arquivo, tipo, sha256, bytes, caminho)
    select v_versao, r->>'id', r->>'arquivo', r->>'tipo', r->>'sha256', (r->>'bytes')::int,
           (r->>'sha256') || '.' || substring(r->>'arquivo' from '\.([a-z0-9]+)$')
    from jsonb_array_elements(coalesce(p_aula->'recursos', '[]')) r;
  update public.importacoes set versao_id = v_versao where id = v_imp;
  return json_build_object('resultado', v_resultado, 'aula_id', v_aula, 'versao_id', v_versao, 'versao', v_num,
    'recursos', (select coalesce(json_agg(json_build_object('recurso', recurso, 'arquivo', arquivo, 'sha256', sha256, 'bytes', bytes, 'caminho', caminho)), '[]')
                 from public.recursos where versao_id = v_versao));
end $$;
revoke execute on function public.importar_aula(jsonb, text) from public, anon;
grant execute on function public.importar_aula(jsonb, text) to authenticated;

-- 12. Descartar um rascunho (fica no histórico).
create or replace function public.descartar_rascunho(p_versao uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not interno.leciona_curso(interno.curso_da_aula((select aula_id from public.aula_versoes where id = p_versao))) then raise exception 'sem_acesso'; end if;
  update public.aula_versoes set situacao = 'descartada' where id = p_versao and situacao = 'rascunho';
  if not found then raise exception 'nao_e_rascunho'; end if;
end $$;
revoke execute on function public.descartar_rascunho(uuid) from public, anon;
grant execute on function public.descartar_rascunho(uuid) to authenticated;

-- 13. Publicar (ou reverter para) uma versão. Só a coordenação.
create or replace function public.publicar_versao(p_versao uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v record; pr record; c jsonb; q jsonb; x jsonb; qi int; xi int; ordem int := 0; v_qid uuid; mantidas text[];
begin
  if auth.uid() is null or not interno.tem_papel('coordenacao') then raise exception 'publicar_so_coordenacao'; end if;
  select * into v from public.aula_versoes where id = p_versao for update;
  if not found then raise exception 'versao_inexistente'; end if;
  if v.situacao not in ('rascunho', 'arquivada') then raise exception 'versao_nao_publicavel'; end if;
  select * into pr from public.aula_versoes_privado where versao_id = p_versao;
  c := v.conteudo;

  update public.aula_versoes set situacao = 'arquivada' where aula_id = v.aula_id and situacao = 'publicada';
  update public.aula_versoes set situacao = 'publicada', publicada_em = now(), publicada_por = auth.uid() where id = p_versao;

  update public.aulas set titulo = c->>'titulo', subtitulo = c->>'subtitulo',
      encontro = coalesce((c->>'encontro')::int, encontro),
      obrigatoria = coalesce((c->>'obrigatoria')::boolean, true), diagnostica = coalesce((c->>'diagnostica')::boolean, false),
      exige_presenca = coalesce((c->>'exige_presenca')::boolean, true),
      duracao_presencial = (c->>'duracao_presencial')::int, duracao_online = (c->>'duracao_online')::int,
      -- Resumo em Markdown para o leitor antigo, até o leitor em etapas entrar no ar.
      conteudo = (select string_agg('## ' || (e->>'titulo') || coalesce(E'\n\n' || (e->>'texto'), ''), E'\n\n' order by i)
                  from jsonb_array_elements(c->'etapas') with ordinality t(e, i)
                  where e->'experiencias' ? 'celular' or e->'experiencias' ? 'presencial'),
      dicionario = (select string_agg('**' || (d->>'termo') || '**: ' || (d->>'definicao'), E'\n') from jsonb_array_elements(coalesce(c->'dicionario', '[]')) d),
      encerramento = c->>'encerramento',
      versao_id = p_versao, publicada = true, atualizado_em = now()
    where id = v.aula_id;

  -- Atividades: atualiza pelo código. As que saíram do arquivo são apagadas, a não ser que já tenham entregas.
  insert into public.atividades (aula_id, codigo, ordem, titulo, instrucoes, instrucoes_celular, modalidade, tipo, obrigatoria, avaliativa,
      nota_maxima, categoria, peso, criterios, prazo_dias, tentativas, correcao, permite_recuperacao, formato_entrega, reposicao_no_laboratorio)
    select v.aula_id, a->>'codigo', coalesce((a->>'ordem')::int, (i - 1)::int), a->>'titulo', a->>'instrucoes', a->>'instrucoes_celular',
      a->>'modalidade', a->>'tipo', coalesce((a->>'obrigatoria')::boolean, false), coalesce((a->>'avaliativa')::boolean, false),
      (a->>'nota_maxima')::numeric, a->>'categoria', coalesce((a->>'peso')::numeric, 1), a->>'criterios', (a->>'prazo_dias')::int,
      coalesce((a->>'tentativas')::int, 1), coalesce(a->>'correcao', 'manual'), coalesce((a->>'permite_recuperacao')::boolean, false),
      (select array_agg(f) from jsonb_array_elements_text(a->'formato_entrega') f), coalesce((a->>'reposicao_no_laboratorio')::boolean, false)
    from jsonb_array_elements(coalesce(c->'atividades', '[]')) with ordinality t(a, i)
    on conflict (aula_id, codigo) do update set ordem = excluded.ordem, titulo = excluded.titulo, instrucoes = excluded.instrucoes,
      instrucoes_celular = excluded.instrucoes_celular, modalidade = excluded.modalidade, tipo = excluded.tipo,
      obrigatoria = excluded.obrigatoria, avaliativa = excluded.avaliativa, nota_maxima = excluded.nota_maxima,
      categoria = excluded.categoria, peso = excluded.peso, criterios = excluded.criterios, prazo_dias = excluded.prazo_dias,
      tentativas = excluded.tentativas, correcao = excluded.correcao, permite_recuperacao = excluded.permite_recuperacao,
      formato_entrega = excluded.formato_entrega, reposicao_no_laboratorio = excluded.reposicao_no_laboratorio;
  select array_agg(x2.codigo) into mantidas from public.atividades x2
    where x2.aula_id = v.aula_id and not exists (select 1 from jsonb_array_elements(coalesce(c->'atividades', '[]')) a where a->>'codigo' = x2.codigo)
      and exists (select 1 from public.entregas e where e.atividade_id = x2.id);
  delete from public.atividades x2 where x2.aula_id = v.aula_id
    and not exists (select 1 from jsonb_array_elements(coalesce(c->'atividades', '[]')) a where a->>'codigo' = x2.codigo)
    and not exists (select 1 from public.entregas e where e.atividade_id = x2.id);

  -- Questões e gabaritos: refeitos a partir da versão (as respostas dos alunos ficam em outras tabelas).
  delete from public.questoes where aula_id = v.aula_id;
  for q, qi in select t.q, t.i from jsonb_array_elements(coalesce(c->'questionarios', '[]')) with ordinality t(q, i) loop
    for x, xi in select u.x, u.j from jsonb_array_elements(q->'questoes') with ordinality u(x, j) loop
      ordem := ordem + 1;
      insert into public.questoes (aula_id, ordem, enunciado, alternativas, conta_nota, questionario, habilidade)
        values (v.aula_id, ordem, x->>'enunciado', array(select jsonb_array_elements_text(x->'alternativas')),
                coalesce((q->>'conta_nota')::boolean, false), q->>'id', x->>'habilidade')
        returning id into v_qid;
      insert into public.gabaritos (questao_id, correta, explicacoes)
        select v_qid, (g->>'correta')::int, array(select jsonb_array_elements_text(g->'explicacoes'))
        from jsonb_array_elements(pr.gabaritos) g where g->>'questionario' = q->>'id' and (g->>'questao')::int = xi - 1;
    end loop;
  end loop;

  return json_build_object('aula_id', v.aula_id, 'versao', v.versao, 'atividades_mantidas_por_ter_entregas', coalesce(mantidas, '{}'));
end $$;
revoke execute on function public.publicar_versao(uuid) from public, anon;
grant execute on function public.publicar_versao(uuid) to authenticated;

-- 14. Leitor do aluno (A11): só a parte pública da versão publicada, e só de aula aberta.
create or replace function public.aula_estudo(p_aula uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare a record;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select au.id, au.curso_id, au.numero, au.titulo, au.versao_id into a from public.aulas au where au.id = p_aula and au.publicada;
  if not found or not interno.estudo_o_curso(a.curso_id) then raise exception 'sem_acesso'; end if;
  if not interno.aula_aberta(auth.uid(), p_aula) then raise exception 'aula_bloqueada'; end if;
  if a.versao_id is null then return json_build_object('aula_id', a.id, 'formato', 'antigo'); end if;
  return (select json_build_object('aula_id', a.id, 'curso', a.curso_id, 'numero', a.numero, 'formato', 'v2', 'versao', v.versao,
      'conteudo', v.conteudo,
      'recursos', (select coalesce(json_agg(json_build_object('recurso', r.recurso, 'tipo', r.tipo, 'caminho', r.caminho)), '[]') from public.recursos r where r.versao_id = v.id),
      'progresso', (select coalesce(json_agg(json_build_object('etapa', pe.etapa, 'vista_em', pe.vista_em, 'concluida_em', pe.concluida_em) order by pe.vista_em), '[]')
                    from public.progresso_etapas pe where pe.aula_id = a.id and pe.user_id = auth.uid()),
      'ultima_etapa', (select pe.etapa from public.progresso_etapas pe where pe.aula_id = a.id and pe.user_id = auth.uid() order by pe.vista_em desc limit 1))
    from public.aula_versoes v where v.id = a.versao_id);
end $$;
revoke execute on function public.aula_estudo(uuid) from public, anon;
grant execute on function public.aula_estudo(uuid) to authenticated;

-- Retomada: o aluno marca a etapa vista ou concluída.
create or replace function public.registrar_etapa(p_aula uuid, p_etapa text, p_concluida boolean default false) returns json
language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select au.curso_id, au.versao_id into a from public.aulas au where au.id = p_aula and au.publicada;
  if not found or not interno.estudo_o_curso(a.curso_id) then raise exception 'sem_acesso'; end if;
  if not interno.aula_aberta(auth.uid(), p_aula) then raise exception 'aula_bloqueada'; end if;
  if not exists (select 1 from public.aula_versoes v, jsonb_array_elements(v.conteudo->'etapas') e where v.id = a.versao_id and e->>'id' = p_etapa) then
    raise exception 'etapa_inexistente';
  end if;
  insert into public.progresso_etapas (aula_id, etapa, user_id, versao_id, vista_em, concluida_em)
    values (p_aula, p_etapa, auth.uid(), a.versao_id, now(), case when p_concluida then now() end)
    on conflict (aula_id, etapa, user_id) do update set vista_em = now(), versao_id = excluded.versao_id,
      concluida_em = coalesce(public.progresso_etapas.concluida_em, excluded.concluida_em);
  insert into public.progresso_aulas (aula_id, user_id, iniciada_em) values (p_aula, auth.uid(), now())
    on conflict (aula_id, user_id) do update set iniciada_em = coalesce(public.progresso_aulas.iniciada_em, excluded.iniciada_em);
  return json_build_object('etapa', p_etapa, 'concluida', p_concluida);
end $$;
revoke execute on function public.registrar_etapa(uuid, text, boolean) from public, anon;
grant execute on function public.registrar_etapa(uuid, text, boolean) to authenticated;

-- Questionário v2: corrige no servidor só as questões daquele questionário.
-- Devolve, por questão, se acertou e a explicação da alternativa escolhida (nunca o índice certo).
-- Se conta_nota, a nota vai para a atividade ligada a ele (R9: simulador e treino nunca dão nota).
create or replace function public.responder_questionario(p_aula uuid, p_questionario text, p_respostas smallint[]) returns json
language plpgsql security definer set search_path = '' as $$
declare
  a record; qz jsonb; x record; t record; v_acertos int := 0; v_total int := 0; i int := 0;
  v_fb jsonb := '[]'::jsonb; v_mostrar text; v_conta boolean; v_ativ record; v_nota numeric; v_max int; e record;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select au.curso_id, au.versao_id into a from public.aulas au where au.id = p_aula and au.publicada;
  if not found or not interno.estudo_o_curso(a.curso_id) then raise exception 'sem_acesso'; end if;
  if not interno.aula_aberta(auth.uid(), p_aula) then raise exception 'aula_bloqueada'; end if;
  select q into qz from public.aula_versoes v, jsonb_array_elements(v.conteudo->'questionarios') q where v.id = a.versao_id and q->>'id' = p_questionario;
  if qz is null then raise exception 'questionario_inexistente'; end if;
  v_mostrar := coalesce(qz->>'mostrar_explicacao', 'depois_de_cada');
  v_conta := coalesce((qz->>'conta_nota')::boolean, false);
  v_max := coalesce((qz->>'tentativas')::int, 1);
  if v_conta then
    select * into v_ativ from public.atividades where aula_id = p_aula and codigo = qz->>'atividade';
    if not found or not v_ativ.avaliativa then raise exception 'questionario_sem_atividade'; end if;
    v_max := v_ativ.tentativas;
  end if;
  select * into t from public.tentativas_questionario where aula_id = p_aula and questionario = p_questionario and user_id = auth.uid();
  if v_conta and found and t.tentativas >= v_max then raise exception 'sem_tentativas'; end if;

  for x in select g.correta, g.explicacoes from public.questoes q join public.gabaritos g on g.questao_id = q.id
           where q.aula_id = p_aula and q.questionario = p_questionario order by q.ordem loop
    i := i + 1; v_total := v_total + 1;
    if p_respostas[i] = x.correta then v_acertos := v_acertos + 1; end if;
    v_fb := v_fb || jsonb_build_object('certa', p_respostas[i] = x.correta,
      'explicacao', case when v_mostrar <> 'nunca' and p_respostas[i] is not null then x.explicacoes[p_respostas[i] + 1] end);
  end loop;
  if v_total = 0 then raise exception 'questionario_sem_questoes'; end if;

  insert into public.progresso_aulas (aula_id, user_id, iniciada_em) values (p_aula, auth.uid(), now())
    on conflict (aula_id, user_id) do update set iniciada_em = coalesce(public.progresso_aulas.iniciada_em, excluded.iniciada_em);
  insert into public.tentativas_questionario (aula_id, questionario, user_id, acertos, total)
    values (p_aula, p_questionario, auth.uid(), v_acertos, v_total)
    on conflict (aula_id, questionario, user_id) do update set acertos = excluded.acertos, total = excluded.total,
      tentativas = public.tentativas_questionario.tentativas + 1, respondido_em = now();
  if v_conta then
    v_nota := round(v_acertos::numeric / v_total * v_ativ.nota_maxima, 2);
    select * into e from public.entregas where atividade_id = v_ativ.id and user_id = auth.uid();
    insert into public.entregas (atividade_id, user_id, situacao, nota, tentativas, entregue_em)
      values (v_ativ.id, auth.uid(), 'corrigida', v_nota, 1, now())
      on conflict (atividade_id, user_id) do update set situacao = 'corrigida',
        nota = greatest(public.entregas.nota, excluded.nota), tentativas = public.entregas.tentativas + 1, entregue_em = now();
  end if;
  return json_build_object('acertos', v_acertos, 'total', v_total, 'nota', v_nota,
    'tentativas_restantes', case when v_conta then v_max - coalesce(t.tentativas, 0) - 1 end,
    'questoes', case when v_mostrar = 'nunca' then null else v_fb end);
end $$;
revoke execute on function public.responder_questionario(uuid, text, smallint[]) from public, anon;
grant execute on function public.responder_questionario(uuid, text, smallint[]) to authenticated;

-- 15. Área do professor (A12).
-- Aula completa para conduzir: parte pública + notas do professor, cronograma e gabarito. p_versao permite ver um rascunho.
create or replace function public.aula_professor(p_aula uuid, p_versao uuid default null) returns json
language plpgsql stable security definer set search_path = '' as $$
declare a record; v record;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select id, curso_id, numero, titulo, versao_id, publicada into a from public.aulas where id = p_aula;
  if not found or not interno.leciona_curso(a.curso_id) then raise exception 'sem_acesso'; end if;
  select x.*, pv.professor, pv.cronograma, pv.notas_da_revisao, pv.gabaritos into v
    from public.aula_versoes x left join public.aula_versoes_privado pv on pv.versao_id = x.id
    where x.id = coalesce(p_versao, a.versao_id) and x.aula_id = p_aula;
  if not found then return json_build_object('aula_id', a.id, 'formato', 'antigo'); end if;
  return json_build_object('aula_id', a.id, 'curso', a.curso_id, 'numero', a.numero, 'publicada', a.publicada, 'formato', 'v2',
    'versao', v.versao, 'situacao', v.situacao, 'conteudo', v.conteudo, 'professor', v.professor, 'cronograma', v.cronograma,
    'notas_da_revisao', v.notas_da_revisao, 'gabaritos', v.gabaritos,
    'recursos', (select coalesce(json_agg(json_build_object('recurso', r.recurso, 'tipo', r.tipo, 'caminho', r.caminho)), '[]') from public.recursos r where r.versao_id = v.id));
end $$;
revoke execute on function public.aula_professor(uuid, uuid) from public, anon;
grant execute on function public.aula_professor(uuid, uuid) to authenticated;

-- Turmas que a pessoa pode conduzir, com o calendário.
create or replace function public.minhas_turmas() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('turma_id', t.id, 'curso', t.curso_id, 'ciclo', t.ciclo, 'horario', t.horario,
      'inicio', t.inicio, 'fim', t.fim,
      'encontros', (select coalesce(json_agg(json_build_object('encontro_id', e.id, 'numero', e.numero, 'data', e.data) order by e.numero), '[]')
                    from public.encontros e where e.turma_id = t.id)) order by t.curso_id, t.inicio), '[]')
  from public.turmas t where auth.uid() is not null and interno.leciona(t.id) $$;
revoke execute on function public.minhas_turmas() from public, anon;
grant execute on function public.minhas_turmas() to authenticated;

-- Chamada de um encontro: alunos matriculados e a situação de cada um.
create or replace function public.chamada(p_encontro uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_turma uuid;
begin
  select turma_id into v_turma from public.encontros where id = p_encontro;
  if auth.uid() is null or v_turma is null or not interno.leciona(v_turma) then raise exception 'sem_acesso'; end if;
  return (select coalesce(json_agg(json_build_object('user_id', e.user_id, 'nome', e.nome, 'situacao', p.situacao,
      'solicitada_em', p.solicitada_em, 'registrada_em', p.registrada_em, 'reposicao', p.reposicao, 'observacao', p.observacao) order by e.nome), '[]')
    from public.inscricoes i join public.estudantes e on e.id = i.estudante_id
    left join public.presencas p on p.encontro_id = p_encontro and p.user_id = e.user_id
    where i.turma_id = v_turma and i.situacao in ('matriculada', 'concluida') and e.user_id is not null);
end $$;
revoke execute on function public.chamada(uuid) from public, anon;
grant execute on function public.chamada(uuid) to authenticated;

-- Progresso da turma: estado de cada aula por aluno.
create or replace function public.progresso_turma(p_turma uuid) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_curso text;
begin
  select curso_id into v_curso from public.turmas where id = p_turma;
  if auth.uid() is null or v_curso is null or not interno.leciona(p_turma) then raise exception 'sem_acesso'; end if;
  return (select coalesce(json_agg(json_build_object('user_id', e.user_id, 'nome', e.nome,
      'aulas', (select coalesce(json_agg(json_build_object('aula_id', s.aula_id, 'numero', s.numero, 'estado', s.estado) order by s.numero), '[]')
                from interno.estado_aulas(e.user_id, v_curso) s)) order by e.nome), '[]')
    from public.inscricoes i join public.estudantes e on e.id = i.estudante_id
    where i.turma_id = p_turma and i.situacao in ('matriculada', 'concluida') and e.user_id is not null);
end $$;
revoke execute on function public.progresso_turma(uuid) from public, anon;
grant execute on function public.progresso_turma(uuid) to authenticated;
