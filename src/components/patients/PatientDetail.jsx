import { useEffect, useRef, useState } from 'react';
import { updatePatient } from '../../services/patientsService';
import { getUserById } from '../../services/userService';

const OBSERVATION_MAX_LENGTH = 100;

const formatDeliveryDate = (value) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  const hours12 = String(hours % 12 || 12).padStart(2, '0');

  return `${day}-${month}-${year} ${hours12}:${minutes} ${period}`;
};

const formatAmount = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '';

  return new Intl.NumberFormat('es-CL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatCancellationDate = (value) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${day}-${month}-${year} ${hours}:${minutes}`;
};

export default function PatientDetail({ patients, selectedPatientId, onPatientUpdated, children, className = '' }) {
  const selectedPatient = selectedPatientId == null ? null : patients?.find((patient) => (
    String(patient.id ?? patient.patient_id ?? patient.patientId) === String(selectedPatientId)
  )) ?? null;
  const [isObservationOpen, setIsObservationOpen] = useState(false);
  const [observationEdits, setObservationEdits] = useState({});
  const [cancellationUserName, setCancellationUserName] = useState('');
  const observationDropdownRef = useRef(null);

  useEffect(() => {
    const cancellationUserId = selectedPatient?.user_id_canceled;
    const embeddedCancellationUser = selectedPatient?.canceledUser
      ?? selectedPatient?.cancellationUser
      ?? selectedPatient?.userCanceled;

    if (!cancellationUserId) {
      setCancellationUserName('');
      return undefined;
    }

    if (embeddedCancellationUser?.name) {
      setCancellationUserName(embeddedCancellationUser.name);
      return undefined;
    }

    let isActive = true;
    setCancellationUserName('');

    getUserById(cancellationUserId)
      .then((response) => {
        const user = response?.user ?? response?.data ?? response;
        if (isActive) setCancellationUserName(user?.name ?? 'Usuario desconocido');
      })
      .catch(() => {
        if (isActive) setCancellationUserName('Usuario desconocido');
      });

    return () => {
      isActive = false;
    };
  }, [selectedPatient?.user_id_canceled, selectedPatient?.canceledUser,
    selectedPatient?.cancellationUser, selectedPatient?.userCanceled]);

  useEffect(() => {
    setIsObservationOpen(false);
  }, [selectedPatientId]);

  useEffect(() => {
    if (!isObservationOpen) return undefined;

    const closeObservation = (event) => {
      if (!observationDropdownRef.current?.contains(event.target)) {
        setIsObservationOpen(false);
      }
    };

    document.addEventListener('click', closeObservation);
    return () => document.removeEventListener('click', closeObservation);
  }, [isObservationOpen]);

  const savedObservation = String(selectedPatient?.observation ?? '');
  const observationEdit = observationEdits[selectedPatientId];
  const observationValue = observationEdit?.value ?? savedObservation;
  const hasObservation = Boolean(savedObservation.trim());
  const isSelectedPatientCanceled = selectedPatient?.canceled === true
    || Number(selectedPatient?.canceled) === 1;

  const setObservationEdit = (patientId, edit) => {
    setObservationEdits((current) => ({ ...current, [patientId]: edit }));
  };

  const saveObservation = async (observation) => {
    const patientId = selectedPatientId;
    if (patientId == null || observationEdit?.saving || observation === savedObservation) return;

    setObservationEdit(patientId, { value: observation, saving: true });
    try {
      const response = await updatePatient(patientId, { observation });
      if (response?.success === false || response?.ok === false || response?.error) {
        throw new Error('El servicio rechazó la actualización de la observación.');
      }
      onPatientUpdated(patientId, { observation });
      setObservationEdit(patientId, undefined);
    } catch (error) {
      console.error('No fue posible guardar la observación:', error);
      setObservationEdit(patientId, { value: observation, error: 'No se pudo guardar la observación.' });
    }
  };

  return (
  <section className={`history-detail-column ${className}`} aria-label="Detalle del paciente">
    {selectedPatient && (
      <>
      <article className={`card patient-summary-card${isSelectedPatientCanceled ? ' patient-summary-card-canceled' : ''}`}>
        <div className="card-body patient-summary-body">
          <div className="patient-summary-column">
            <div className="patient-summary-name">
              <span className="patient-summary-id">#{selectedPatientId}</span>{' '}
              {selectedPatient.name}
            </div>
            <div className="patient-summary-row">
              <span><strong>Edad:</strong> {selectedPatient.age} {selectedPatient.month_year}</span>
              <span>{Number(selectedPatient.sex) === 1 ? 'Masculino' : 'Femenino'}</span>
            </div>
            <div className="patient-summary-row">
              <span><strong>Teléfono:</strong> {selectedPatient.phone}</span>
            </div>
            <div className="patient-summary-row">
              <span>
                <strong>C.I.:</strong> {selectedPatient.verification_code}{' '}
                {selectedPatient.document_number}
              </span>
            </div>
            <div className="patient-summary-row">
              <span><strong>Email:</strong> {selectedPatient.email}</span>
            </div>
          </div>
          <div className="patient-summary-column">
            <div className="patient-summary-row">
              <span><strong>Muestra:</strong> {selectedPatient.sample}</span>
            </div>
            <div className="patient-summary-row">
              <span><strong>Tipo de muestra:</strong> {selectedPatient.sample_type}</span>
            </div>
            <div className="patient-summary-row">
              <span><strong>Atendido:</strong> {selectedPatient.user?.name}</span>
            </div>
            {isSelectedPatientCanceled && (
              <>
                <div className="patient-summary-row text-warning">
                  <span>
                    <span className="ico ico-user-times me-2" aria-hidden="true" />
                    <strong>Cancelado por:</strong> {cancellationUserName || 'Cargando...'}
                  </span>
                </div>
                <div className="patient-summary-row text-warning">
                  <span>
                    <strong>Fecha de cancelación:</strong>{' '}
                    {formatCancellationDate(selectedPatient.cancellation_date)}
                  </span>
                </div>
              </>
            )}
            <div
              className="patient-summary-row patient-observation-dropdown"
              ref={observationDropdownRef}
            >
              <button
                type="button"
                className={`patient-observation-button ${hasObservation ? 'text-warning' : 'text-gray-500'}`}
                aria-expanded={isObservationOpen}
                aria-controls="patient-observation-card"
                onClick={() => setIsObservationOpen((isOpen) => !isOpen)}
              >
                <span
                  className={`ico ico-commenting-o patient-observation-icon${hasObservation ? '' : ' no-observation'}`}
                  aria-hidden="true"
                />
                <span>Observaciones</span>
              </button>
              {observationEdit?.error && (
                <small className="text-danger" role="alert">{observationEdit.error}</small>
              )}
              {isObservationOpen && (
                <article className="card patient-observation-card" id="patient-observation-card">
                  <div className="card-body patient-observation-body">
                    <h2 className="patient-observation-title" id="patient-observation-title">Observación</h2>
                    <textarea
                      className="form-control patient-observation-text"
                      rows={3}
                      maxLength={OBSERVATION_MAX_LENGTH}
                      aria-labelledby="patient-observation-title"
                      aria-describedby="patient-observation-counter"
                      value={observationValue}
                      readOnly={Boolean(observationEdit?.saving)}
                      onChange={(event) => setObservationEdit(selectedPatientId, { value: event.target.value })}
                      onBlur={(event) => saveObservation(event.target.value)}
                    />
                    <small id="patient-observation-counter" className="d-block mt-1 text-end text-secondary">
                      {observationValue.length} / {OBSERVATION_MAX_LENGTH}
                    </small>
                  </div>
                </article>
              )}
            </div>
            {selectedPatient.delivery_id != null && Number(selectedPatient.delivery_id) !== 0 && (
              <>
                <div className="patient-summary-row">
                  <span>
                    <strong>Entregado por:</strong> {selectedPatient.deliveryUser?.name}
                  </span>
                </div>
                <div className="patient-summary-row">
                  <span>
                    <strong>Fecha:</strong> {formatDeliveryDate(selectedPatient.deliver_date)}
                  </span>
                </div>
                <div className="patient-summary-row">
                  <span><strong>Recibido:</strong> {selectedPatient.receive}</span>
                </div>
              </>
            )}
          </div>
          <div className="patient-summary-column">
            <div className="patient-summary-row">
              <span>
                <strong>Referido:</strong>{' '}
                {Number(selectedPatient.client_id) === 1
                  ? 'Ambulatorio'
                  : selectedPatient.client?.business_name}
              </span>
            </div>
            <div className="patient-summary-row">
              {selectedPatient.invoice != null ? (
                <span><strong>Factura: #</strong> {selectedPatient.invoice}</span>
              ) : selectedPatient.voucher != null ? (
                <span><strong>Comprobante: #</strong> {selectedPatient.voucher}</span>
              ) : (
                <span className="text-danger">Sin facturar</span>
              )}
            </div>
            <div className="patient-summary-row">
              <span><strong>Total:</strong> {formatAmount(selectedPatient.total)}</span>
            </div>
            <div className="patient-summary-row">
              <span>
                <strong>Pagado:</strong> {formatAmount(selectedPatient.total_canceled)}
              </span>
            </div>
          </div>
        </div>
      </article>
      {children}
      </>
    )}
  </section>
  );
}
