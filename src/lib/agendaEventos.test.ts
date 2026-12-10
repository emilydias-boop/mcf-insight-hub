// Agenda de Eventos MCF: regras de link do Google Agenda, horários/abas e, com o SQL real da migração em PostgreSQL isolado
// (nunca toca o banco conectado), quem publica, quem vê, página pública, avisos e lembretes. Rode com: bun src/lib/agendaEventos.test.ts
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { campoParaIso, contagemEvento, decodificarTmeid, diaBrasilia, eventosDaAba, extrairLinkGoogleAgenda, gradeDoMes, horarioEvento, isoParaCampo, linkGoogleAgendaValido, linkHttpsValido } from './agendaEventos';

// ---- 1. Link do Google Agenda ----
const tmeid = Buffer.from('abc123evento agenda.mcf@m').toString('base64url');
const html = `<a target="_blank" href="https://calendar.google.com/calendar/event?action=TEMPLATE&amp;tmeid=${tmeid}&amp;tmsrc=agenda.mcf%40gmail.com"><img border="0" src="https://calendar.google.com/calendar/images/ext/gc_button1_pt-BR.gif"></a>`;
const r1 = extrairLinkGoogleAgenda(html);
assert.ok(r1.ok);
assert.equal(r1.ok && r1.url, `https://calendar.google.com/calendar/event?action=TEMPLATE&tmeid=${tmeid}&tmsrc=agenda.mcf%40gmail.com`);
assert.equal(r1.ok && r1.eventId, 'abc123evento');
assert.equal(r1.ok && r1.email, 'agenda.mcf@gmail.com'); // "@m" é a abreviação de gmail.com
assert.ok(r1.ok && !/[<>"]/.test(r1.url), 'nenhum pedaço do HTML colado sobra no link');
const r2 = extrairLinkGoogleAgenda(`https://calendar.google.com/calendar/event?action=TEMPLATE&tmeid=${tmeid}`);
assert.equal(r2.ok && r2.eventId, 'abc123evento');
assert.deepEqual(decodificarTmeid(Buffer.from('ev1 time@mcfgestao.com').toString('base64url')), { eventId: 'ev1', email: 'time@mcfgestao.com' });
assert.deepEqual(decodificarTmeid('***'), { eventId: null, email: null });
for (const ruim of ['', 'texto qualquer', 'http://calendar.google.com/calendar/event?action=TEMPLATE&tmeid=x', 'https://calendar.google.com.evil.com/calendar/event?action=TEMPLATE',
  'https://calendar.google.com/calendar/event?action=EDIT&tmeid=x', 'https://evil.com/?u=calendar.google.com/calendar/event?action=TEMPLATE', '<a href="javascript:alert(1)">x</a>',
  'https://calendar.google.com/calendar/render?action=TEMPLATE']) {
  assert.equal(extrairLinkGoogleAgenda(ruim).ok, false, `deveria recusar: ${ruim}`);
}
assert.ok(linkGoogleAgendaValido(r1.ok ? r1.url : ''));
assert.equal(linkGoogleAgendaValido('https://calendar.google.com/calendar/event?action=TEMPLATEX'), false);
assert.equal(linkHttpsValido('javascript:alert(1)'), false);
assert.equal(linkHttpsValido('http://meet.google.com/abc'), false);
assert.ok(linkHttpsValido('https://meet.google.com/abc-defg-hij'));

// ---- 2. Horários em Brasília, contagem e abas ----
const ini = campoParaIso('2026-12-11T16:00'), fim = campoParaIso('2026-12-11T17:00');
assert.equal(ini, '2026-12-11T16:00:00-03:00');
assert.equal(horarioEvento(ini, fim), '16:00 – 17:00 (Brasília)');
assert.equal(isoParaCampo('2026-12-11T19:00:00Z'), '2026-12-11T16:00');
assert.equal(diaBrasilia('2026-12-12T01:30:00Z'), '2026-12-11'); // 22:30 de Brasília ainda é dia 11
const t = (s: string) => new Date(s).getTime();
assert.deepEqual(contagemEvento(ini, fim, t('2026-12-11T14:00:00-03:00')), { fase: 'futuro', texto: 'começa em 2 h' });
assert.equal(contagemEvento(ini, fim, t('2026-12-11T15:48:00-03:00')).texto, 'começa em 12 min');
assert.equal(contagemEvento(ini, fim, t('2026-12-08T16:00:00-03:00')).texto, 'começa em 3 dias');
assert.equal(contagemEvento(ini, fim, t('2026-12-11T16:30:00-03:00')).texto, 'acontecendo agora');
assert.equal(contagemEvento(ini, fim, t('2026-12-11T17:00:00-03:00')).texto, 'encerrado');
const evs = [
  { id: 'ontem', inicio: campoParaIso('2026-12-10T10:00'), fim: campoParaIso('2026-12-10T11:00') },
  { id: 'hoje-cedo', inicio: campoParaIso('2026-12-11T08:00'), fim: campoParaIso('2026-12-11T09:00') },
  { id: 'hoje-tarde', inicio: ini, fim },
  { id: 'semana', inicio: campoParaIso('2026-12-15T10:00'), fim: campoParaIso('2026-12-15T11:00') },
];
const agora = t('2026-12-11T12:00:00-03:00');
assert.deepEqual(eventosDaAba(evs, 'proximos', agora).map((e) => e.id), ['hoje-tarde', 'semana']);
assert.deepEqual(eventosDaAba(evs, 'hoje', agora).map((e) => e.id), ['hoje-cedo', 'hoje-tarde']);
assert.deepEqual(eventosDaAba(evs, 'passados', agora).map((e) => e.id), ['hoje-cedo', 'ontem']);
const dez = gradeDoMes(2026, 12);
assert.equal(dez[0][0], '2026-11-29'); assert.equal(dez[0][2], '2026-12-01'); assert.equal(dez.at(-1)!.at(-1), '2027-01-02'); assert.equal(dez.length, 5);

// ---- 3. Banco: migração real em PostgreSQL isolado ----
const MIGRACAO = process.env.MIGRACAO_TESTE || new URL('../../supabase/migrations/20261210151135_f12747de-5200-4464-a924-5793bb648de0.sql', import.meta.url);
const db = new PGlite();
const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const admin = u(1), gestor = u(2), coord = u(3), sdr = u(4), outro = u(5), inativo = u(6), diretor = u(7);
await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO anon, authenticated;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE TABLE profiles(id uuid PRIMARY KEY, full_name text, email text, avatar_url text, access_status text DEFAULT 'ativo', blocked_until timestamptz);
INSERT INTO profiles(id, full_name, email) VALUES('${admin}','Thobson','t@mcf.com'),('${gestor}','Gestora','g@mcf.com'),('${coord}','Coordenador','c@mcf.com'),('${sdr}','Sdr Ana','a@mcf.com'),('${outro}','Outro Beto','b@mcf.com'),('${diretor}','Diretor Vinicius','v@mcf.com');
INSERT INTO profiles(id, full_name, email, access_status) VALUES('${inativo}','Gestor Inativo','i@mcf.com','inativo');
CREATE TABLE user_roles(user_id uuid, role text);
INSERT INTO user_roles VALUES('${admin}','admin'),('${diretor}','admin'),('${gestor}','manager'),('${coord}','coordenador'),('${sdr}','sdr'),('${outro}','closer'),('${inativo}','manager');
CREATE TABLE audit_logs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, action text NOT NULL, table_name text NOT NULL, record_id uuid, old_data jsonb, new_data jsonb, created_at timestamptz DEFAULT now());
CREATE TABLE alertas(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text NOT NULL CHECK (tipo IN ('critico','aviso','info')), titulo text NOT NULL, descricao text, lido boolean NOT NULL DEFAULT false,
  resolvido boolean NOT NULL DEFAULT false, user_id uuid NOT NULL, metadata jsonb, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
`);
await db.exec(readFileSync(MIGRACAO, 'utf8'));
const como = async (id: string | null) => { await db.exec(`SELECT set_config('test.uid','${id ?? ''}',false)`); };
const um = async <T = any>(sql: string, p: any[] = []) => (await db.query<T>(sql, p)).rows[0];
const falha = async (sql: string, p: any[], padrao: RegExp) => { await assert.rejects(() => db.query(sql, p), padrao); };
const SALVAR = 'SELECT public.agenda_evento_salvar($1::uuid, $2::jsonb, $3::jsonb) AS id';
const emHoras = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
const dados = (x: Record<string, unknown> = {}) => JSON.stringify({ titulo: 'Reunião com cliente', tipo: 'cliente', inicio: emHoras(72), fim: emHoras(73),
  link_reuniao: 'https://meet.google.com/abc-defg-hij', google_agenda_url: `https://calendar.google.com/calendar/event?action=TEMPLATE&tmeid=${tmeid}`, descricao: 'pauta interna', ...x });
const avisos = async (id: string) => (await db.query<{ titulo: string; metadata: any; tipo: string }>('SELECT titulo, metadata, tipo FROM alertas WHERE user_id=$1 ORDER BY created_at, titulo', [id])).rows;

// 3.1 Quem publica: admin, gestor e coordenador; SDR, inativo e sem login não.
for (const [quem, pode] of [[admin, true], [gestor, true], [coord, true], [sdr, false], [inativo, false], [null, false]] as const) {
  await como(quem);
  assert.equal((await um('SELECT public.agenda_meu_papel() AS p')).p.publica, pode);
  if (!pode) await falha(SALVAR, [null, dados(), '[]'], /Só administradores, gestores e coordenadores/);
}

// 3.2 Publicação: tmeid decodificado, organizador entra como participante, avisos só aos internos (menos quem publicou).
await como(gestor);
const parts = JSON.stringify([{ profile_id: sdr }, { profile_id: diretor, papel: 'diretor' }, { nome: 'Cliente Carlos', email: 'Carlos@Cliente.com', papel: 'cliente' }]);
const ev = (await um(SALVAR, [null, dados(), parts])).id as string;
const linha = await um('SELECT * FROM agenda_eventos WHERE id=$1', [ev]);
assert.equal(linha.google_event_id, 'abc123evento'); assert.equal(linha.google_calendar_email, 'agenda.mcf@gmail.com');
assert.equal(linha.status, 'agendado'); assert.equal(linha.organizador_id, gestor); assert.ok(linha.slug_publico.length >= 60);
assert.equal((await um('SELECT count(*)::int n FROM agenda_evento_participantes WHERE evento_id=$1', [ev])).n, 4);
assert.equal((await um(`SELECT papel FROM agenda_evento_participantes WHERE evento_id=$1 AND profile_id=$2`, [ev, gestor])).papel, 'organizador');
assert.equal((await avisos(sdr)).length, 1); assert.match((await avisos(sdr))[0].titulo, /^Novo evento na Agenda MCF: Reunião com cliente/);
assert.equal((await avisos(sdr))[0].metadata.url, `/agenda?evento=${ev}`);
assert.equal((await avisos(diretor)).length, 1); assert.equal((await avisos(gestor)).length, 0);
assert.ok((await um(`SELECT count(*)::int n FROM audit_logs WHERE table_name='agenda_eventos' AND action='INSERT' AND record_id=$1 AND user_id=$2`, [ev, gestor])).n === 1);

// 3.3 Links: só o do Google Agenda e só https na reunião.
await falha(SALVAR, [null, dados({ google_agenda_url: 'https://evil.com/calendar/event?action=TEMPLATE' }), '[]'], /Google Agenda/);
await falha(SALVAR, [null, dados({ google_agenda_url: 'https://calendar.google.com/calendar/event?action=TEMPLATE&x="><script>' }), '[]'], /Google Agenda/);
await falha(SALVAR, [null, dados({ link_reuniao: 'javascript:alert(1)' }), '[]'], /https/);
await falha(SALVAR, [null, dados({ fim: emHoras(71) }), '[]'], /depois do início/);

// 3.4 Quem vê: admin e diretoria (admins) veem tudo; participante vê; quem não participa, não; inativo, nada.
const ids = async () => ((await um('SELECT public.agenda_eventos_lista() AS l')).l as any[]).map((e) => e.id);
await como(coord); const evCoord = (await um(SALVAR, [null, dados({ titulo: 'Alinhamento da equipe', tipo: 'equipe' }), '[]'])).id as string;
await como(admin); assert.deepEqual((await ids()).sort(), [ev, evCoord].sort());
await como(diretor); assert.deepEqual((await ids()).sort(), [ev, evCoord].sort());
await como(sdr); assert.deepEqual(await ids(), [ev]);
await como(outro); assert.deepEqual(await ids(), []);
await como(gestor); assert.deepEqual(await ids(), [ev]);
await como(inativo); assert.deepEqual(await ids(), []);
// participante comum não recebe e-mails nem os dados do Google; quem edita recebe
await como(sdr); let visto = ((await um('SELECT public.agenda_eventos_lista() AS l')).l as any[])[0];
assert.equal(visto.pode_editar, false); assert.equal(visto.google_calendar_email, null);
assert.ok(visto.participantes.every((p: any) => p.email === null));
await como(gestor); visto = ((await um('SELECT public.agenda_eventos_lista() AS l')).l as any[])[0];
assert.equal(visto.pode_editar, true); assert.equal(visto.participantes.find((p: any) => p.externo).email, 'carlos@cliente.com');

// 3.5 Só o organizador ou admin altera; outro gestor/coordenador não.
await como(coord); await falha(SALVAR, [ev, dados(), parts], /Só o organizador ou um administrador/);
await falha('SELECT public.agenda_evento_definir_status($1::uuid, $2)', [ev, 'cancelado'], /Só o organizador ou um administrador/);
await como(sdr); await falha('SELECT public.agenda_evento_definir_status($1::uuid, $2)', [ev, 'cancelado'], /Só o organizador ou um administrador/);

// 3.6 Presença, edição simples (só avisa quem entrou) e remarcação (avisa todos, zera confirmações).
await como(sdr); await db.query('SELECT public.agenda_evento_confirmar_presenca($1::uuid)', [ev]);
await como(outro); await falha('SELECT public.agenda_evento_confirmar_presenca($1::uuid)', [ev], /não está entre os participantes/);
await como(gestor);
const parts2 = JSON.stringify([{ profile_id: sdr }, { profile_id: diretor, papel: 'diretor' }, { profile_id: outro }, { nome: 'Cliente Carlos', email: 'carlos@cliente.com' }]);
await db.query(SALVAR, [ev, JSON.stringify({ ...JSON.parse(dados()), inicio: linha.inicio, fim: linha.fim, titulo: 'Reunião com cliente (pauta nova)' }), parts2]);
assert.equal((await um('SELECT status FROM agenda_eventos WHERE id=$1', [ev])).status, 'agendado');
assert.equal((await avisos(outro)).length, 1); assert.equal((await avisos(sdr)).length, 1, 'quem já estava não é avisado de edição simples');
assert.ok((await um('SELECT confirmado_em FROM agenda_evento_participantes WHERE evento_id=$1 AND profile_id=$2', [ev, sdr])).confirmado_em, 'confirmação mantida');
await db.query(SALVAR, [ev, dados({ inicio: emHoras(96), fim: emHoras(97) }), parts2]);
assert.equal((await um('SELECT status FROM agenda_eventos WHERE id=$1', [ev])).status, 'remarcado');
assert.match((await avisos(sdr)).at(-1)!.titulo, /^Evento remarcado: /); assert.equal((await avisos(sdr)).at(-1)!.tipo, 'aviso');
assert.equal((await avisos(outro)).length, 2); assert.equal((await avisos(gestor)).length, 0);
assert.equal((await um('SELECT confirmado_em FROM agenda_evento_participantes WHERE evento_id=$1 AND profile_id=$2', [ev, sdr])).confirmado_em, null);
// tirar um participante: deixa de ver
await db.query(SALVAR, [ev, dados({ inicio: emHoras(96), fim: emHoras(97) }), JSON.stringify([{ profile_id: sdr }, { profile_id: diretor }])]);
await como(outro); assert.deepEqual(await ids(), []);

// 3.7 Página pública: só título, horário, links, situação e nome do organizador; sem participantes, e-mails ou descrição.
const slug = linha.slug_publico as string;
await como(null);
await db.exec('SET ROLE anon');
const pub = (await um('SELECT public.agenda_evento_publico($1) AS p', [slug])).p;
assert.deepEqual(Object.keys(pub).sort(), ['fim', 'fuso', 'google_agenda_url', 'inicio', 'link_reuniao', 'organizador_nome', 'status', 'titulo']);
assert.equal(pub.organizador_nome, 'Gestora'); assert.equal(pub.link_reuniao, 'https://meet.google.com/abc-defg-hij');
assert.ok(!JSON.stringify(pub).includes('@cliente.com') && !JSON.stringify(pub).includes('pauta interna'));
assert.equal((await um('SELECT public.agenda_evento_publico($1) AS p', ['x'])).p, null);
assert.equal((await um('SELECT public.agenda_evento_publico($1) AS p', [slug.slice(0, 40)])).p, null);
await falha('SELECT public.agenda_eventos_lista()', [], /permission denied/);
await falha('SELECT * FROM agenda_eventos', [], /permission denied/);
await db.exec('RESET ROLE; SET ROLE authenticated');
await como(sdr);
await falha(`INSERT INTO agenda_eventos(titulo, inicio, fim, organizador_id) VALUES('Direto', now(), now() + interval '1 hour', '${sdr}')`, [], /permission denied/);
await falha(`UPDATE agenda_evento_participantes SET papel='organizador'`, [], /permission denied/);
assert.equal((await db.query('SELECT id FROM agenda_eventos')).rows.length, 1, 'RLS: participante lê só os seus');
await como(outro); assert.equal((await db.query('SELECT id FROM agenda_eventos')).rows.length, 0);
assert.equal((await db.query('SELECT id FROM agenda_evento_participantes')).rows.length, 0);
await db.exec('RESET ROLE');

// 3.8 Cancelar avisa todos e tira os links da página pública.
await como(admin); await db.query('SELECT public.agenda_evento_definir_status($1::uuid, $2)', [ev, 'cancelado']);
assert.match((await avisos(sdr)).at(-1)!.titulo, /^Evento cancelado: /); assert.match((await avisos(gestor)).at(-1)!.titulo, /^Evento cancelado: /);
const pubC = (await um('SELECT public.agenda_evento_publico($1) AS p', [slug])).p;
assert.equal(pubC.status, 'cancelado'); assert.equal(pubC.link_reuniao, null); assert.equal(pubC.google_agenda_url, null);

// 3.9 Lembretes: 1 dia antes e 1 hora antes, uma vez por pessoa, evento e janela; cancelado não lembra.
const LEMB = 'SELECT public.agenda_lembretes_verificar() AS n';
await como(sdr); assert.equal((await um(LEMB)).n, 0, 'evento cancelado e eventos distantes não geram lembrete');
await como(gestor);
const evL = (await um(SALVAR, [null, dados({ titulo: 'Diretoria semanal', tipo: 'diretoria', inicio: emHoras(20), fim: emHoras(21) }), JSON.stringify([{ profile_id: sdr }])])).id as string;
await como(sdr); const antes = (await avisos(sdr)).length;
assert.equal((await um(LEMB)).n, 1); assert.equal((await um(LEMB)).n, 0, 'não repete na mesma janela');
assert.match((await avisos(sdr)).find((a) => a.metadata.acao === 'lembrete_1d')!.titulo, /^Lembrete — amanhã: Diretoria semanal/);
assert.equal((await avisos(sdr)).length, antes + 1);
await db.query(`UPDATE agenda_eventos SET inicio = now() + interval '40 minutes', fim = now() + interval '100 minutes' WHERE id=$1`, [evL]);
assert.equal((await um(LEMB)).n, 1); assert.equal((await um(LEMB)).n, 0);
assert.ok((await avisos(sdr)).some((a) => a.metadata.acao === 'lembrete_1h' && a.metadata.evento_id === evL));
await como(outro); assert.equal((await um(LEMB)).n, 0, 'quem não participa não recebe lembrete');
await como(gestor); assert.equal((await um(LEMB)).n, 1, 'o organizador também é lembrado');

// 3.10 Busca de participantes: só quem publica; inativos fora.
await como(gestor);
const achados = (await um('SELECT public.agenda_buscar_usuarios($1) AS r', ['gest'])).r as any[];
assert.deepEqual(achados.map((x) => x.nome), ['Gestora']);
await como(sdr); await falha('SELECT public.agenda_buscar_usuarios($1)', ['ana'], /Sem permissão/);

console.log('agendaEventos: ok');
