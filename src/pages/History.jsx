import { useCallback, useEffect, useRef, useState } from 'react';
import List from '../components/patients/List';
import Examen from '../components/patients/Examen';
import ReportPatient from '../components/patients/ReportPatient';
import PatientDetail from '../components/patients/PatientDetail';
import { getPatientsDateOrder } from '../services/patientsService';

function History() {
  const now = new Date();
  const currentDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  const [selectedDate, setSelectedDate] = useState(currentDate);
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reportPatientId, setReportPatientId] = useState(null);
  const requestId = useRef(0);
  const closePatientReport = useCallback(() => setReportPatientId(null), []);

  const handleSelectPatient = (id) => {
    if (String(selectedPatientId) === String(id)) return;

    setSelectedPatientId(id ?? null);
  };

  const handleSelectExam = (patient, exam) => {
    if (exam?.id == null) return;

    setSelectedExam({ id: exam.id, processedId: exam.processed_id });

    handleSelectPatient(patient?.id ?? patient?.patient_id ?? patient?.patientId);
  };

  useEffect(() => {
    const currentRequestId = requestId.current + 1;
    requestId.current = currentRequestId;

    if (!selectedDate) {
      setIsRefreshing(false);
      return undefined;
    }

    const loadPatients = async () => {
      setIsRefreshing(true);

      try {
        const patients = await getPatientsDateOrder(selectedDate);
        const patientList = Array.isArray(patients)
          ? patients
          : patients?.patients ?? patients?.data ?? [];

        if (requestId.current === currentRequestId) {
          setPatients(Array.isArray(patientList) ? patientList : []);
        }
      } catch (error) {
        console.error('No fue posible obtener los pacientes por fecha:', error);
        if (requestId.current === currentRequestId) setPatients([]);
      } finally {
        if (requestId.current === currentRequestId) {
          setIsRefreshing(false);
        }
      }
    };

    loadPatients();
    return undefined;
  }, [selectedDate]);

  useEffect(() => {
    setSelectedPatientId(null);
    setSelectedExam(null);
  }, [selectedDate]);

  const handleExamRegistered = async (examId, data) => {
    try {
      const response = await getPatientsDateOrder(selectedDate);
      const patientList = Array.isArray(response)
        ? response
        : response?.patients ?? response?.data ?? [];

      if (Array.isArray(patientList)) setPatients(patientList);
      setSelectedExam({ id: examId, processedId: data.processed_id });
    } catch (error) {
      console.error('No fue posible actualizar la lista de exámenes:', error);
    }
  };

  const handlePatientUpdated = (patientId, updatedPatient) => {
    setPatients((currentPatients) => currentPatients.map((patient) => {
      const currentPatientId = patient.id ?? patient.patient_id ?? patient.patientId;
      return String(currentPatientId) === String(patientId)
        ? { ...patient, ...updatedPatient }
        : patient;
    }));

  };

  return (
    <div className="dashboard-content">
      <span
        className={`ico ico-refresh-cw home-refresh-icon${isRefreshing ? ' refreshing' : ''}`}
        aria-hidden="true"
      />
      <div className="history-columns">
        <section className="history-list-column" aria-label="Lista de pacientes">        
          <div className="d-flex align-items-center gap-4">
            <h1>Historia</h1>
            <input
              type="date"
              className="form-control"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </div>
          {!isRefreshing && (
            <List
              patients={patients}
              onSelectPatient={handleSelectPatient}
              onSelectExam={handleSelectExam}
              onClearExam={() => setSelectedExam(null)}
              onPrintResults={setReportPatientId}
              onPatientAnnulled={handlePatientUpdated}
              selectedPatientId={selectedPatientId}
            />
          )}
        </section>
        <PatientDetail
          patients={patients}
          selectedPatientId={selectedPatientId}
          onPatientUpdated={handlePatientUpdated}
        >
          <Examen
            examId={selectedExam?.id}
            processedId={selectedExam?.processedId}
            onRegistered={handleExamRegistered}
          />
        </PatientDetail>
      </div>
      <ReportPatient
        patientId={reportPatientId}
        onClose={closePatientReport}
      />
    </div>
  );
}

export default History;
