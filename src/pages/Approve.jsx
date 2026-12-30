import { useEffect, useRef, useState } from 'react';
import { Tooltip } from 'bootstrap';
import { toast } from 'react-toastify';
import useAuth from '../context/useAuth';
import Examen from '../components/patients/Examen';
import List from '../components/patients/List';
import { getPatientsDateResult, updateExam } from '../services/patientsService';
import PatientDetail from '../components/patients/PatientDetail';
import SignatureDropdown from '../components/patients/SignatureDropdown';

const patientIdOf = (patient) => patient.id ?? patient.patient_id ?? patient.patientId;
const hasResult = (exam) => typeof exam.result === 'string' && Boolean(exam.result.trim());

function ApprovalPatients({ patients, error, selectedPatientId, onSelectPatient, onSelectExam }) {
  if (error) return <p className="text-danger mt-3" role="alert">No se pudieron cargar los pacientes.</p>;
  if (!patients) return <p className="mt-3" role="status">Cargando pacientes…</p>;
  return (
    <List
      patients={patients}
      selectedPatientId={selectedPatientId}
      onSelectPatient={onSelectPatient}
      onSelectExam={onSelectExam}
      showActions={false}
    />
  );
}

export default function Approve() {
  const { session } = useAuth();
  const user = session?.user;
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
  });
  const [searchRevision, setSearchRevision] = useState(0);
  const [patients, setPatients] = useState(null);
  const [error, setError] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  const [selectedExamId, setSelectedExamId] = useState(null);
  const patient = patients?.find((item) => String(patientIdOf(item)) === String(selectedPatientId));
  const patientExams = patient?.exams ?? [];
  const exams = selectedExamId == null
    ? patientExams
    : patientExams.filter((exam) => exam.id === selectedExamId);

  const pendingIds = [...new Set(exams
    .filter((exam) => exam.id != null && hasResult(exam) && !Number(exam.approved_id))
    .map((exam) => exam.id))];

  const updateSelectedExams = (modify) => {
    setPatients((current) => current?.map((item) => (
      patientIdOf(item) === selectedPatientId
        ? { ...item, exams: item.exams.map(modify) }
        : item
    )));
  };

  const handleResultLoaded = (id, result, approvedId) => {
    updateSelectedExams((exam) => exam.id === id
      ? { ...exam, result, approved_id: approvedId ?? exam.approved_id }
      : exam);
  };

  const hasSignature = Boolean(String(user?.passwordSignature ?? '').trim());
  const singleExam = selectedExamId != null && exams.length === 1;
  const canChangeApproval = user?.id != null && Number(patient?.canceled) !== 1
    && !approving && !rejecting;
  const canApprove = canChangeApproval && pendingIds.length > 0;
  const showReject = hasSignature && singleExam;
  const canReject = canChangeApproval && showReject && Number(exams[0].approved_id) > 0;

  const handleReject = async () => {
    if (!canReject) return;
    setRejecting(true);
    try {
      const response = await updateExam(selectedExamId, { approved_id: 0 });
      if (response?.success === false || response?.ok === false || response?.error) {
        throw new Error('No se pudo quitar la aprobación.');
      }
      updateSelectedExams((exam) => exam.id === selectedExamId
        ? { ...exam, approved_id: 0 }
        : exam);
      toast.success('Examen rechazado correctamente.');
    } catch {
      toast.error('No se pudo rechazar el examen.');
    } finally {
      setRejecting(false);
    }
  };

  const handleApprove = async (approverId) => {
    if (!canApprove) return;
    setApproving(true);
    try {
      const responses = await Promise.allSettled(pendingIds.map(async (id) => {
        const response = await updateExam(id, { approved_id: approverId });
        if (response?.success === false || response?.ok === false || response?.error) {
          throw new Error('Aprobación rechazada.');
        }
        return id;
      }));
      const approved = new Set(responses
        .filter((response) => response.status === 'fulfilled')
        .map((response) => response.value));
      updateSelectedExams((exam) => approved.has(exam.id)
        ? { ...exam, approved_id: approverId }
        : exam);
      if (approved.size === pendingIds.length) {
        toast.success('Resultados aprobados correctamente.');
      } else {
        toast.error(`Se aprobaron ${approved.size} de ${pendingIds.length} resultados. Revisa los pendientes.`);
      }
    } finally {
      setApproving(false);
    }
  };

  const selectPatient = (id, examId = null) => {
    setSelectedPatientId(id);
    setSelectedExamId(examId);
  };

  useEffect(() => {
    if (!selectedDate) return undefined;
    let active = true;
    async function loadPatients() {
      try {
        const response = await getPatientsDateResult(selectedDate);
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
  }, [selectedDate, searchRevision]);

  const handlePatientUpdated = (patientId, updatedPatient) => {
    setPatients((currentPatients) => currentPatients?.map((patient) => {
      const currentPatientId = patient.id ?? patient.patient_id ?? patient.patientId;
      return String(currentPatientId) === String(patientId)
        ? { ...patient, ...updatedPatient }
        : patient;
    }));
  };

  const resetPatients = () => {
    setPatients(null);
    setError(false);
    selectPatient(null);
  };

  const refreshButtonRef = useRef(null);

  useEffect(() => {
    const tooltip = new Tooltip(refreshButtonRef.current, {
      title: 'Reiniciar búsqueda',
      container: 'body',
    });
    return () => tooltip.dispose();
  }, []);

  return (
    <div className="dashboard-content setting-exams-page">
      <div className="history-columns flex-grow-1 overflow-hidden">
        <div className="setting-exams-groups history-list-column">
          <h1>Aprobar</h1>
          <div className="worksheet-search-controls">
            <input
              type="date"
              className="form-control"
              aria-label="Fecha de los resultados"
              value={selectedDate}
              onChange={(event) => {
                resetPatients();
                setSelectedDate(event.target.value);
              }}
            />
            <button ref={refreshButtonRef} type="button" className="worksheet-reset" aria-label="Reiniciar búsqueda"
              disabled={!selectedDate}
              onClick={() => {
                Tooltip.getInstance(refreshButtonRef.current)?.hide();
                resetPatients();
                setSearchRevision((revision) => revision + 1);
              }}>
              <span className="ico ico-refresh1" aria-hidden="true" />
            </button>
          </div>
          {selectedDate && (
            <ApprovalPatients
              patients={patients}
              error={error}
              selectedPatientId={selectedPatientId}
              onSelectPatient={selectPatient}
              onSelectExam={(item, exam) => selectPatient(patientIdOf(item), exam.id)}
            />
          )}
        </div>
        <PatientDetail
          patients={patients}
          selectedPatientId={selectedPatientId}
          onPatientUpdated={handlePatientUpdated}
          className="setting-exams-detail overflow-auto"
        >
          <article className="card card-white patient-exam-card flex-grow-1 mt-0" style={{ minHeight: 0, height: 'auto' }}>
            <div className="card-header patient-exam-card-header">
              <span>DESCRIPCIÓN</span>
              <span>VALOR DE REFERENCIA</span>
            </div>
            <div className="card-body patient-exam-card-body" key={JSON.stringify([selectedPatientId, selectedExamId])}>
              {exams.length === 0 && <p>No hay exámenes para este paciente.</p>}
              {exams.map((exam, index) => (
                <div
                  key={exam.id ?? index}
                  className={index ? 'border-top mt-3 pt-3' : undefined}
                >
                  {hasResult(exam) ? (
                    <div dangerouslySetInnerHTML={{ __html: exam.result }} />
                  ) : (
                    <Examen examId={exam.id} resultsOnly onResultLoaded={handleResultLoaded} />
                  )}
                </div>
              ))}
            </div>
            <div className="card-footer patient-exam-card-footer d-flex justify-content-end gap-2">
              {hasSignature || approving ? (
                <button type="button" className="btn btn-warning" disabled={!canApprove} onClick={() => handleApprove(user.id)}>
                  {approving ? 'APROBANDO…' : 'APROBAR'}
                </button>
              ) : (
                <SignatureDropdown
                  key={JSON.stringify([user?.id, selectedPatientId, selectedExamId, pendingIds])}
                  disabled={!canApprove}
                  onVerified={handleApprove}
                />
              )}
              {showReject && (
                <button type="button" className="btn btn-danger" disabled={!canReject} onClick={handleReject}>
                  {rejecting ? 'RECHAZANDO…' : 'RECHAZAR'}
                </button>
              )}
            </div>
          </article>
        </PatientDetail>
      </div>
    </div>
  );
}
