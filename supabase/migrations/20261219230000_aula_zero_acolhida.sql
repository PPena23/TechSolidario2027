-- Aula 0: a acolhida que abre cada curso (portal e criação do Gmail).
alter table public.aulas drop constraint aulas_numero_check;
alter table public.aulas add constraint aulas_numero_check check (numero >= 0 and numero <= 60);

insert into public.aulas (curso_id, numero, titulo, entrega, publicada)
select id, 0, 'Acolhida', 'Entrar no portal com o próprio Gmail.', false from public.cursos
on conflict (curso_id, numero) do nothing;
