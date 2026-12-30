import { useEffect, useRef, useState } from 'react';
import { Tooltip } from 'bootstrap';
import List from '../components/patients/List';
import EmailStatusIcon from '../components/patients/EmailStatusIcon';
import { toast } from 'react-toastify';
import useAuth from '../context/useAuth';
import { enviarCorreo, getPatientResultsDatesApproved, updatePatient } from '../services/patientsService';

function failed(response) {
  return response === false || response?.success === false || response?.ok === false || Boolean(response?.error);
}

function SelectedPatients({ patients }) {
  return (
    <section aria-label="Pacientes seleccionados">
      <div className="table-responsive">
        <table className="table align-middle text-nowrap mb-0">
          <thead className="small">
            <tr>
              {['', 'Sec.', 'Paciente', 'Edad', 'Sexo', 'Hora ingreso', 'Teléfono', 'Email'].map(title =>
                <th key={title} scope="col" className="text-secondary py-3">{title}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {patients.map(patient => (
              <tr key={patient.id ?? patient.patient_id ?? patient.patientId}>
                <td className="text-center py-3">
                  <EmailStatusIcon status={patient.email_status} />
                </td>
                <td>{patient.patient_position}</td>
                <td>{patient.name}</td>
                <td>{patient.age} {patient.month_year}</td>
                <td>{({'1': 'Masculino', '0': 'Femenino'})[patient.sex] ?? patient.sex ?? '—'}</td>
                <td>{String(patient.admission_time ?? '').match(/\d{2}:\d{2}(?::\d{2})?/)?.[0] ?? '—'}</td>
                <td>{patient.phone}</td>
                <td>{patient.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function SendEmail() {
  const { session } = useAuth();
  const [sending, setSending] = useState(false);
  const pendingUpdates = useRef(new Map());
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
  });
  const [revision, setRevision] = useState(0);
  const [patients, setPatients] = useState(null);
  const [error, setError] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [checked, setChecked] = useState(() => new Set());
  const togglePatient = (patient, enabled) => {
    setChecked(previous => {
      const next = new Set(previous);
      if (enabled) next.add(patient);
      else next.delete(patient);
      return next;
    });
  };
  const refreshButtonRef = useRef(null);

  useEffect(() => {
    const tooltip = new Tooltip(refreshButtonRef.current, {
      title: 'Reiniciar búsqueda',
      container: 'body',
    });
    return () => tooltip.dispose();
  }, []);

  useEffect(() => {
    if (!selectedDate) return undefined;
    let active = true;
    async function loadPatients() {
      try {
        const response = await getPatientResultsDatesApproved(selectedDate);
        const rows = Array.isArray(response) ? response : response?.patients ?? response?.data;
        if (!Array.isArray(rows) || response?.success === false || response?.error) {
          throw new Error('Respuesta de pacientes inválida.');
        }
        if (active) setPatients(rows);
      } catch {
        if (active) setError(true);
      }
    }
    loadPatients();
    return () => { active = false; };
  }, [selectedDate, revision]);

  const resetList = () => {
    setPatients(null);
    setChecked(new Set());
    setSelectedPatientId(null);
    setError(false);
  };

  const selectedPatients = (patients ?? []).filter(patient => checked.has(patient));

  async function handleSend() {
    if (sending || !selectedPatients.length) return;
    const userId = session?.user?.id;
    if (userId == null) return toast.error('No se pudo identificar al usuario conectado.');

    setSending(true);
    const updated = new Map();
    try {
      for (const patient of selectedPatients) {
        const id = patient.id ?? patient.patient_id ?? patient.patientId;
        try {
          if (id == null) throw new Error('Paciente sin ID');
          if (!pendingUpdates.current.has(id)) {
            const response = await enviarCorreo(id);
            if (response !== 'Correo enviado con éxito.') {
              throw new Error('Envío sin confirmar');
            }
            pendingUpdates.current.set(id, {
              email_status: true,
              deliver_date: new Date().toISOString(),
              delivery_id: userId,
              receive: 'Por correo',
            });
          }
          const changes = pendingUpdates.current.get(id);
          const result = await updatePatient(id, changes);
          if (failed(result)) throw new Error('Entrega sin registrar');
          pendingUpdates.current.delete(id);
          updated.set(patient, { ...patient, ...changes });
        } catch {
          toast.error(pendingUpdates.current.has(id)
            ? `Correo enviado a ${patient.name}, pero no se pudo registrar la entrega.`
            : `No se confirmó el envío a ${patient.name}.`);
        }
      }
      if (updated.size) {
        setPatients(patients.map(patient => updated.get(patient) ?? patient));
        setChecked(new Set(selectedPatients.filter(patient => !updated.has(patient))));
        toast.success(`Entregas registradas: ${updated.size} de ${selectedPatients.length}.`);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="dashboard-content setting-exams-page">
      <div className="history-columns flex-grow-1 overflow-hidden">
        <div className="setting-exams-groups history-list-column">
          <h1>Entrega resultados</h1>
          <div className="worksheet-search-controls">
            <input
              type="date"
              className="form-control"
              aria-label="Fecha de los resultados"
              value={selectedDate}
              disabled={sending}
              onChange={(event) => {
                resetList();
                setSelectedDate(event.target.value);
              }}
            />
            <button
              ref={refreshButtonRef}
              type="button"
              className="worksheet-reset"
              aria-label="Reiniciar búsqueda"
              disabled={sending || !selectedDate}
              onClick={() => {
                Tooltip.getInstance(refreshButtonRef.current)?.hide();
                resetList();
                setRevision((value) => value + 1);
              }}
            >
              <span className="ico ico-refresh1" aria-hidden="true" />
            </button>
          </div>
          {error && <p className="text-danger mt-3" role="alert">No se pudieron cargar los pacientes.</p>}
          {selectedDate && !error && !patients && <p className="mt-3" role="status">Cargando pacientes…</p>}
          {patients && (
            <List
              showCheckbox
              showEmailStatus
              checkedPatients={checked}
              onCheckPatient={sending ? undefined : togglePatient}
              patients={patients}
              selectedPatientId={selectedPatientId}
              onSelectPatient={setSelectedPatientId}
              onSelectExam={(patient) => setSelectedPatientId(patient.id ?? patient.patient_id ?? patient.patientId)}
              showActions={false}
            />
          )}
        </div>
        <div className="setting-exams-detail overflow-auto">
          <button
            type="button"
            className="btn btn-primary align-self-end d-inline-flex align-items-center gap-2"
            disabled={sending || selectedPatients.length === 0}
            onClick={handleSend}
          >
            <span className="ico ico-enviomail" aria-hidden="true" />
            {sending ? 'Enviando…' : 'Enviar'}
          </button>
          <SelectedPatients patients={selectedPatients} />
        </div>
      </div>
    </div>
  );
}
