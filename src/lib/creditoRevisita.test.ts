import { strict as a } from 'node:assert';
import { janelaRevisita,diasMesesAntes,indicadoresRevisita,Revisita } from './creditoRevisita';
a.equal(diasMesesAntes('2027-01-31',11),'2026-02-28');a.equal(diasMesesAntes('2027-01-01',12),'2026-01-01');
a.equal(janelaRevisita('2026-06-11','2026-12-11'),true);a.equal(janelaRevisita('2025-12-11','2026-12-11'),true);a.equal(janelaRevisita('2025-12-10','2026-12-11'),false);a.equal(janelaRevisita('2026-06-12','2026-12-11'),false);a.equal(janelaRevisita('2025-12-10','2026-12-11',6,12,true),true);
const rows=[{status:'a_contatar',encerrado_em:null},{status:'com_interesse',encerrado_em:null},{status:'nova_os',encerrado_em:'2026-12-11',valor_gerado:250000},{status:'sem_retorno',encerrado_em:'2026-12-11'}] as Revisita[];
a.deepEqual(indicadoresRevisita(rows),{abertas:2,taxa:75,novas:1,valor:250000});a.deepEqual(indicadoresRevisita([]),{abertas:0,taxa:0,novas:0,valor:0});console.log('OK limites inclusivos, meses calendários, virada de ano e indicadores por revisita');
