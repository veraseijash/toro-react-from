import { useEffect, useState } from 'react';
import { getPatientsSpecial } from '../../services/patientsService';
import femaleAvatar from '../../assets/images/patient-female.svg';
import maleAvatar from '../../assets/images/patient-male.svg';

function formatTime(value) {
  const match = String(value).match(/(\d{1,2}):(\d{2})/);
  if (!match) return '—';
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
}

async function loadPatients(lab, from, to) {
  const items = typeof lab.specialTestItems === 'string'
    ? JSON.parse(lab.specialTestItems) : lab.specialTestItems ?? [];
  const exam = items.map(item => Number(item.exam_list_Id)).filter(id => Number.isInteger(id) && id > 0);
  if (!exam.length) return [];
  const newQuery = { firstDate: from, lastDate: to, examIds: exam };
  const rows = await getPatientsSpecial(newQuery);
  if (!Array.isArray(rows)) throw new Error('Respuesta de pacientes inválida');
  return rows;
}

function PatientRows({ patient, checked, onCheck, print }) {
  const [open, setOpen] = useState(false);
  const male = Number(patient.sex) === 1;
  return (
    <tbody className={print ? '' : 'd-print-none'}>
      <tr>
        <td className="d-print-none">
          <button type="button" className="btn btn-sm rounded-circle" aria-expanded={open}
            aria-label={`Exámenes de ${patient.name}`} onClick={() => setOpen(!open)}>
            <span className={`ico ico-chevron-${open ? 'up' : 'down'}1`} aria-hidden="true" />
          </button>
        </td>
        <td className="d-print-none">
          <input type="checkbox" className="form-check-input" checked={checked} onChange={onCheck}
            aria-label={`Seleccionar a ${patient.name}`} />
        </td>
        <td className="text-nowrap">{patient.admission_date?.slice(0, 10)}</td>
        <td className="text-nowrap">{formatTime(patient.admission_time)}</td>
        <td className="text-center">{patient.patient_position}</td>
        <td>{patient.name}</td>
        <td>{String(patient.document_number ?? '').replace(/\B(?=(\d{3})+$)/g, '.')}</td>
        <td>{patient.age} {patient.month_year}</td>
        <td className="text-center"><img width="24" height="24" src={male ? maleAvatar : femaleAvatar} alt={male ? 'Masculino' : 'Femenino'} /></td>
        <td>{patient.phone}</td>
        <td>{patient.observation}</td>
      </tr>
      <tr className={open ? '' : 'd-none d-print-table-row'}>
        <td colSpan={11} className="ps-4">
          {patient.exams?.map(exam => <div key={exam.id}>- {exam.description}</div>)}
        </td>
      </tr>
    </tbody>
  );
}

export default function SpecialPatients({ lab, from, to, selected, setSelected }) {
  const [patients, setPatients] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    loadPatients(lab, from, to)
      .then(rows => { if (active) setPatients(rows); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [lab, from, to]);

  if (error) return <p role="alert" className="mt-3 text-danger">No se pudieron consultar las pruebas especiales.</p>;
  if (!patients) return <p role="status" className="mt-3">Cargando pacientes…</p>;
  if (!patients.length) return <p role="status" className="mt-3">No hay pruebas para este laboratorio en el período seleccionado.</p>;

  const all = selected.size === patients.length;
  function toggle(patient) {
    setSelected(new Set(patients.filter(row => row === patient ? !selected.has(row) : selected.has(row))));
  }

  return (
    <div className="table-responsive mt-4 special-results">
      <table className="table align-middle" aria-label="Pacientes con pruebas especiales">
        <thead>
          <tr>
            <th className="d-print-none" />
            <th className="d-print-none">
              <input type="checkbox" className="form-check-input" aria-label="Seleccionar todos"
                checked={all} ref={node => { if (node) node.indeterminate = selected.size > 0 && !all; }}
                onChange={() => setSelected(new Set(all ? [] : patients))} />
            </th>
            <th>Fecha</th><th>Hora</th><th className="text-center">Secuencia</th>
            <th>Paciente</th><th>CI</th><th>Edad</th><th className="text-center">Sexo</th><th>Teléfono</th><th>Observación</th>
          </tr>
        </thead>
        {patients.map(patient => (
          <PatientRows key={patient.id} patient={patient} checked={selected.has(patient)}
            onCheck={() => toggle(patient)} print={!selected.size || selected.has(patient)} />
        ))}
      </table>
    </div>
  );
}
