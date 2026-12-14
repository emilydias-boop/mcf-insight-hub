import { strict as a } from 'node:assert';
import { semMudancaHarvey, csvPendenciasHarvey } from './harveyCotasSync';
a.equal(semMudancaHarvey({ examinadas: 1588, enviadas: 1500, erros: 20 }), 68);
a.equal(semMudancaHarvey({ examinadas: 0, enviadas: 1, erros: 1 }), 0);
const csv = csvPendenciasHarvey([{ card_id: '1', cliente: '=FORMULA()', grupo: '7272', cota: '929', erro: 'texto "com aspas"' }]);
a.ok(csv.includes(`"'=FORMULA()"`)); a.ok(csv.includes('"texto ""com aspas"""')); a.ok(csv.startsWith('\uFEFF'));
console.log('OK totais sem mudança e exportação segura');
