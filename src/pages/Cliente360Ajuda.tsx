import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Bloco = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <Card><CardHeader><CardTitle className="text-base">{t}</CardTitle></CardHeader><CardContent className="text-sm space-y-2 text-muted-foreground">{children}</CardContent></Card>
);

export default function Cliente360Ajuda() {
  return (
    <div className="max-w-3xl mx-auto space-y-4 py-6">
      <h1 className="text-2xl font-semibold">Como usar a Visão 360</h1>
      <Bloco t="Consulta">
        <p>Em <Link className="text-primary underline" to="/cliente-360/consulta">Cliente 360 - Consulta</Link>, busque o cliente por nome, CPF, e-mail ou telefone e clique no resultado.</p>
        <p>Todos os usuários ativos podem ver a Visão 360 completa. Só admin e gestores (manager e coordenador) podem editar. Criar uma oportunidade também é permitido a financeiro e aos gerentes de relacionamento. Cada consulta fica registrada (quem abriu, qual cliente e quando).</p>
      </Bloco>
      <Bloco t="Selo do cliente">
        <p><b>A+ Premium</b>: atende o A, tem investimento (aporte válido na holding ou carta de consórcio ativa) e está 100% em dia.</p>
        <p><b>A Ouro</b>: cadastro ativo no HARVEY e ao menos uma OS de crédito. Membro vitalício conta como ativo.</p>
        <p><b>B</b>: comprou A003 e não atende o A. <b>C</b>: tem relacionamento, mas não tem OS. <b>D</b>: nenhum dos anteriores.</p>
        <p>Aportes aguardando assinatura ou pagamento aparecem como "em andamento" e ainda não contam como investimento.</p>
      </Bloco>
      <Bloco t="Índice de relacionamento (0 a 100)">
        <p>Investimentos 40% · Adimplência 25% · Tempo desde a primeira compra 20% (linear até 24 meses) · Cadastro ativo no HARVEY 15%.</p>
        <p>Quando um fator não tem dado, ele aparece como "sem dado" e o peso dele é dividido entre os outros fatores.</p>
      </Bloco>
      <Bloco t="Alertas (Crédito 360 › Alertas)">
        <ul className="list-disc pl-5 space-y-1">
          <li>Cadastro HARVEY vence em até 30 dias, ou já expirou ou está inativo. Para renovar, use a tela de Renovações.</li>
          <li>Pré-análise vencida ou que vence em até 15 dias, e o cliente ainda não tem OS.</li>
          <li>OS parada no mesmo status por mais dias do que o prazo daquele status (o admin ajusta os prazos). As OS paradas há mais de 90 dias ficam num contador separado.</li>
          <li>Pós-Venda sem 1º contato 2 dias úteis depois da atribuição do gerente. Vale só para atribuições a partir de 12/11. Uma reunião marcada conta como contato. Se a reunião já passou e não foi registrada como realizada, aparece como pendência.</li>
          <li>Aporte aguardando assinatura ou pagamento há mais de 7 dias.</li>
          <li>Carta de consórcio cancelada: oportunidade de reativação.</li>
        </ul>
        <p>Os alertas só aparecem na tela. Nenhuma mensagem é enviada.</p>
      </Bloco>
      <Bloco t="Quando aparece 'sem dado'">
        <p>A tela mostra "sem dado" quando o histórico não existe, por exemplo a data do gerente antes de 12/11 ou um contato que nunca foi registrado. Nenhum valor é inventado.</p>
      </Bloco>
    </div>
  );
}
