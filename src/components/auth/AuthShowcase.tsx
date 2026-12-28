import { ArrowUpRight, CalendarDays, Check, ChevronRight, Search, Users, Video } from 'lucide-react';

// Deliberately static, invented demo data. Never reads customer or meeting records.
const etapas = [
  { nome: 'Novos negócios', classe: 'novo', cards: [['Nina Valverde', 'Primeiro contato'], ['Theo Fontana', 'Qualificação']] },
  { nome: 'Em conversa', classe: 'conversa', cards: [['Caio Venturi', 'R1 agendada']] },
  { nome: 'Concluídos', classe: 'concluido', cards: [['Lia Monteverde', 'Contrato pago']] },
];
export function AuthShowcase() {
  return (
    <aside className="auth-showcase" aria-label="Demonstração do MCF Gestão com dados fictícios">
      <div className="auth-showcase-intro">
        <span className="auth-eyebrow">RELACIONAMENTO · NEGÓCIOS · REUNIÕES</span>
        <h2>Uma visão completa.<br /><span>Mais espaço para vender.</span></h2>
        <p>Do primeiro contato à próxima reunião, tudo conectado.</p>
      </div>
      <div className="auth-composition">
        <section className="auth-demo-card auth-demo-consulta">
          <header><span className="auth-eyebrow">CLIENTE 360 <ChevronRight /> CONSULTA</span><span className="auth-demo-tag">Demonstração</span></header>
          <div className="auth-demo-search"><Search /><span>Buscar cliente por nome ou contato</span><kbd>⌘K</kbd></div>
          <div className="auth-demo-result"><span className="auth-demo-avatar">NV</span><div><strong>Nina Valverde</strong><small>Cliente · relacionamento unificado</small></div><span className="auth-demo-tag">3 cadastros</span><ArrowUpRight /></div>
          <div className="auth-demo-result auth-demo-secondary"><span className="auth-demo-avatar">TF</span><div><strong>Theo Fontana</strong><small>Cliente · 2 unidades de negócio</small></div><span className="auth-demo-tag">2 cadastros</span></div>
          <div className="auth-demo-vision"><header><span className="auth-eyebrow">VISÃO 360</span><span className="auth-demo-highlight">Relacionamento ativo</span></header><div className="auth-demo-metrics"><div><span className="auth-eyebrow">COMPRAS</span><strong>04</strong><small>Histórico integrado</small></div><div><span className="auth-eyebrow">REUNIÕES</span><strong>08</strong><small>Ao longo da jornada</small></div><div><span className="auth-eyebrow">UNIDADES</span><strong>02</strong><small>Uma só visão</small></div></div></div>
        </section>
        <section className="auth-demo-card auth-demo-kanban">
          <header><span className="auth-eyebrow"><Users /> KANBAN DE NEGÓCIOS</span><span className="auth-demo-tag">Visão da equipe</span></header>
          <div className="auth-demo-columns">{etapas.map(etapa => <div className={`auth-demo-column ${etapa.classe}`} key={etapa.nome}><h3>{etapa.nome}<span>{etapa.cards.length.toString().padStart(2, '0')}</span></h3>{etapa.cards.map(([nome, status]) => <div className="auth-demo-deal" key={nome}><strong>{nome}</strong><small>Relacionamento comercial</small><div><span>{status}</span>{etapa.classe === 'concluido' ? <Check /> : <ArrowUpRight />}</div></div>)}</div>)}</div>
        </section>
        <section className="auth-demo-card auth-demo-agenda">
          <header><span className="auth-eyebrow"><CalendarDays /> AGENDA DOS CLOSERS</span><span className="auth-demo-tag">Hoje</span></header>
          <div className="auth-demo-meeting"><time>09:00</time><span className="auth-demo-meeting-icon"><Video /></span><div><strong>R1 · Nina Valverde</strong><small>Closer: Davi Altamar</small></div><span className="auth-demo-status confirmado">Confirmada</span></div>
          <div className="auth-demo-meeting"><time>10:30</time><span className="auth-demo-meeting-icon"><Video /></span><div><strong>R2 · Caio Venturi</strong><small>Closer: Maya Sereno</small></div><span className="auth-demo-status agendado">Agendada</span></div>
        </section>
      </div>
      <p className="auth-demo-disclaimer">Interface ilustrativa · nomes e indicadores fictícios</p>
    </aside>
  );
}
