import { strict as a } from 'node:assert';
import { horarioNaGrade } from './QuickScheduleModal';
// Encaminhamento só pode usar horário livre da agenda do closer (o 09:00 inicial não vale sozinho)
a.equal(horarioNaGrade('09:00', ['12:00', '13:00', '14:00', '15:00']), false);
a.equal(horarioNaGrade('13:00', ['12:00', '13:00', '14:00', '15:00']), true);
a.equal(horarioNaGrade('09:00', []), false);
a.equal(horarioNaGrade('', ['09:00']), false);
console.log('ok horarioNaGrade');
