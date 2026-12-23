import { useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { formatDistanceToNowStrict } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { X } from 'lucide-react';
import { RADAR_LEILOES_ETIQUETA, brl } from '@/lib/radarLeiloes';
import { EVENTO_ABRIR_CARD_RADAR, RADAR_NEGOCIOS_PATH, exemploAlertaRadar, filaAlertasRadar, textosAlertaRadar, type AlertaRadar } from '@/lib/radarLeiloesAlerta';
import { useMarcarAlertasRadarVistos, useRadarLeiloesAlertas } from '@/hooks/useRadarLeiloesAlertas';
import { PINO_X, RadarMapaAlerta } from './RadarMapaAlerta';

// Visual próprio e sempre escuro (lembra o mapa do Radar de Leilões), também com o app em tema claro.
const CSS = `
.rla-raiz { position: fixed; z-index: 40; right: 16px; bottom: 16px; width: 440px; max-width: calc(100vw - 32px); pointer-events: none;
  font-family: 'Instrument Sans', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif; }
.rla-cartao { pointer-events: auto; position: relative; overflow: hidden; border-radius: 24px; background: #141416; color: #fff;
  border: 1px solid rgba(179,243,2,.6); box-shadow: 0 0 0 1px rgba(179,243,2,.08), 0 0 34px rgba(179,243,2,.2), 0 22px 60px rgba(0,0,0,.6);
  animation: rla-sobe .45s cubic-bezier(.2,.8,.2,1) both; }
.rla-topo { position: relative; height: 170px; overflow: hidden; }
.rla-mapa { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.rla-pino { animation: rla-cai .6s cubic-bezier(.3,1.45,.5,1) .25s both; }
.rla-pulso { transform-box: fill-box; transform-origin: center; animation: rla-pulsa 3.8s ease-out .8s infinite; opacity: 0; }
.rla-pilula { position: absolute; top: 137px; left: calc(50% + 15px); transform: translate(-50%, -50%); white-space: nowrap; padding: 4px 11px; border-radius: 999px;
  background: #141416; border: 1px solid #B3F302; color: #fff; font-size: 11px; font-weight: 600; letter-spacing: .01em; line-height: 1.3; }
.rla-placa { position: absolute; top: 44px; left: calc(50% + ${PINO_X - 220 + 18}px); max-width: calc(50% + ${220 - PINO_X - 18 - 52}px); padding: 6px 10px; border-radius: 10px;
  background: rgba(30,31,30,.86); backdrop-filter: blur(3px); line-height: 1.25; }
.rla-placa b { display: block; font-size: 13px; font-weight: 700; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rla-placa span { display: block; font-size: 11.5px; color: #9A9AA0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rla-fechar { position: absolute; top: 10px; right: 10px; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 999px; border: 1px solid rgba(255,255,255,.14);
  background: rgba(20,20,22,.78); color: #fff; cursor: pointer; }
.rla-fechar:hover { background: #2A2B2A; }
.rla-exemplo { position: absolute; top: 14px; left: 14px; padding: 3px 9px; border-radius: 999px; background: rgba(20,20,22,.85); border: 1px dashed #9A9AA0; color: #fff;
  font-size: 10.5px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; }
.rla-corpo { position: relative; padding: 0 20px 18px; margin-top: -14px; }
.rla-nome { margin: 0; font-size: 23px; line-height: 1.18; font-weight: 700; letter-spacing: -.01em; color: #fff; overflow-wrap: anywhere;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rla-linha { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 10px; }
.rla-etiqueta { padding: 3px 10px; border-radius: 999px; background: rgba(179,243,2,.12); border: 1px solid rgba(179,243,2,.55); color: #B3F302; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.rla-cinza { color: #9A9AA0; font-size: 12.5px; }
.rla-imovel { margin: 12px 0 0; padding: 0; font-size: 13px; color: #C9C9CE; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rla-valor { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-top: 6px; }
.rla-preco { font-size: 22px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; white-space: nowrap; }
.rla-fila { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 12px; padding-top: 10px; border-top: 1px solid #2A2B2A; }
.rla-fila b { color: #B3F302; font-size: 12.5px; font-weight: 600; }
.rla-link { background: none; border: 0; padding: 4px 2px; color: #C9C9CE; font: inherit; font-size: 12.5px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; border-radius: 6px; }
.rla-link:hover { color: #fff; }
.rla-botoes { display: flex; gap: 10px; margin-top: 14px; }
.rla-btn { flex: 1 1 0; min-width: 0; height: 42px; padding: 0 16px; border-radius: 999px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; white-space: nowrap;
  transition: transform .12s ease, background-color .12s ease; }
.rla-btn:active { transform: scale(.98); }
.rla-btn-lima { flex-grow: 1.4; background: #B3F302; color: #0B0B0C; border: 1px solid #B3F302; }
.rla-btn-lima:hover { background: #C4FF2E; }
.rla-btn-escuro { background: #1E1F1E; color: #fff; border: 1px solid #3A3B39; }
.rla-btn-escuro:hover { background: #2A2B2A; }
.rla-cartao :is(button):focus-visible { outline: 2px solid #B3F302; outline-offset: 2px; }
.rla-btn-lima:focus-visible { outline-color: #fff !important; }
@keyframes rla-sobe { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes rla-cai { from { opacity: 0; transform: translateY(-46px); } to { opacity: 1; transform: none; } }
@keyframes rla-pulsa { 0% { transform: scale(.26); opacity: .85; } 70% { opacity: .18; } 100% { transform: scale(1); opacity: 0; } }
@media (max-width: 639px) {
  .rla-raiz { left: 0; right: 0; bottom: 0; width: 100%; max-width: none; }
  .rla-cartao { border-radius: 22px 22px 0 0; border-bottom: 0; }
  .rla-corpo { padding-bottom: max(16px, env(safe-area-inset-bottom)); }
}
@media (prefers-reduced-motion: reduce) {
  .rla-cartao, .rla-pino { animation: none; }
  .rla-pulso { animation: none; display: none; }
  .rla-btn { transition: none; }
}
`;

/**
 * Alerta global de cliente novo na pipeline do Radar de Leilões (admin e BU radar_leiloes). Montado no layout principal.
 * Cartão flutuante, sem escurecer a tela e sem tomar o foco; fica abaixo dos avisos gerais e da Sala de crise (que são modais). Um alerta por vez, em fila.
 */
export function RadarAlertaNovoCliente() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pendentes = useRadarLeiloesAlertas().data ?? [];
  const marcar = useMarcarAlertasRadarVistos();
  const exemplo = useSyncExternalStore(exemploAlertaRadar.assinar, exemploAlertaRadar.ler);
  const { atual, naFila } = filaAlertasRadar(pendentes, exemplo);
  if (!atual) return null;

  const dispensar = (a: AlertaRadar) => (a.exemplo ? exemploAlertaRadar.fechar() : marcar.mutate([a.id]));
  const abrir = (a: AlertaRadar) => {
    dispensar(a);
    if (pathname === RADAR_NEGOCIOS_PATH) window.dispatchEvent(new CustomEvent(EVENTO_ABRIR_CARD_RADAR, { detail: a.deal_id }));
    else navigate(`${RADAR_NEGOCIOS_PATH}?deal=${a.deal_id}`);
  };
  return <RadarAlertaCartao atual={atual} naFila={naFila} onAbrir={() => abrir(atual)} onDispensar={() => dispensar(atual)} onDispensarTodos={() => marcar.mutate(pendentes.map((p) => p.id))} />;
}

/** Só a apresentação do cartão (sem consultas), para o alerta real e para a prévia. */
export function RadarAlertaCartao({ atual, naFila, onAbrir, onDispensar, onDispensarTodos }: { atual: AlertaRadar; naFila: number; onAbrir: () => void; onDispensar: () => void; onDispensarTodos: () => void }) {
  const t = textosAlertaRadar(atual);
  const desde = t.pedidoEm ? formatDistanceToNowStrict(new Date(t.pedidoEm), { locale: ptBR }) : null;
  return (
    <div className="rla-raiz" data-testid="radar-alerta">
      <style>{CSS}</style>
      <section key={atual.id} className="rla-cartao" role="status" aria-live="polite" aria-label={`Novo cliente no Radar de Leilões: ${t.cliente}`}>
        <div className="rla-topo" aria-hidden="true">
          <RadarMapaAlerta />
          {(t.imovel || t.local) && (
            <div className="rla-placa">
              <b>{t.imovel ?? t.local}</b>
              {t.imovel && t.local && <span>{t.local}</span>}
            </div>
          )}
          <div className="rla-pilula">Novo cliente no Radar</div>
          {atual.exemplo && <div className="rla-exemplo">Exemplo</div>}
        </div>
        <button type="button" className="rla-fechar" aria-label="Ver depois" onClick={onDispensar}><X size={16} aria-hidden /></button>
        <div className="rla-corpo">
          <h2 className="rla-nome" title={t.cliente}>{t.cliente}</h2>
          <div className="rla-linha">
            <span className="rla-etiqueta">{RADAR_LEILOES_ETIQUETA}</span>
            {t.contagem && <span className="rla-cinza">{t.contagem}</span>}
          </div>
          {(t.imovel || t.local) && <p className="rla-imovel" title={t.imovel ?? undefined}>{[t.imovel, t.local].filter(Boolean).join(' · ')}</p>}
          {(t.preco !== null || desde) && (
            <div className="rla-valor">
              <span className="rla-preco">{t.preco !== null ? brl(t.preco) : ''}</span>
              {desde && <span className="rla-cinza">Pedido há {desde}</span>}
            </div>
          )}
          {naFila > 0 && (
            <div className="rla-fila">
              <b>+{naFila} na fila</b>
              <button type="button" className="rla-link" onClick={onDispensarTodos}>Dispensar todos</button>
            </div>
          )}
          <div className="rla-botoes">
            <button type="button" className="rla-btn rla-btn-lima" onClick={onAbrir}>Abrir atendimento</button>
            <button type="button" className="rla-btn rla-btn-escuro" onClick={onDispensar}>Ver depois</button>
          </div>
        </div>
      </section>
    </div>
  );
}
