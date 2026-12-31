-- Conferência do Painel do CEO: indicador do painel x contagem direta nas tabelas (só leitura).
-- Na tela/aplicação (admin): select * from public.ceo_bu_auditoria('pos_venda', '2026-12-01', '2026-12-31');
-- No editor SQL (sem sessão de admin) usar ceo_private.auditoria, como abaixo.
-- Casos de 31/12/2026: dezembro, novembro, semanas com início em cada dia (seg a dom), intervalo cruzando meses e um dia.
with p(caso, ini, fim) as (values
 ('dez', date '2026-12-01', date '2026-12-31'), ('nov', '2026-11-01', '2026-11-30'),
 ('sem_seg 21-27/12', '2026-12-21', '2026-12-27'), ('sem_ter 15-21/12', '2026-12-15', '2026-12-21'), ('sem_qua 23-29/12', '2026-12-23', '2026-12-29'),
 ('sem_qui 17-23/12', '2026-12-17', '2026-12-23'), ('sem_sex 18-24/12', '2026-12-18', '2026-12-24'), ('sem_sab 19-25/12', '2026-12-19', '2026-12-25'),
 ('sem_dom 20-26/12', '2026-12-20', '2026-12-26'), ('intervalo 20/11-10/12', '2026-11-20', '2026-12-10'), ('dia 30/12', '2026-12-30', '2026-12-30')),
b(bu) as (values ('pos_venda'), ('incorporador'), ('consorcio'), ('credito'))
select a.bu, p.caso, a.indicador, a.unidade, a.painel, a.direto, a.confere
from p cross join b cross join lateral ceo_private.auditoria(b.bu, p.ini, p.fim) a
order by a.bu, p.ini, p.fim, a.indicador;
