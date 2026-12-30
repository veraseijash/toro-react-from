import api from './api';

// page comienza en 1. Devuelve { items, total, page, itemsPerPage, totalPages }.
export const getPatientsPaginated = async (itemsPerPage, page, filters = {}, options = {}) => {
  const activeFilters = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value != null),
  );
  const response = await api.get('/patients/paginated', {
    params: { ...activeFilters, itemsPerPage, page },
    signal: options.signal,
  });
  return response.data;
};

export const getPatientsDateOrder = async (admission) => {
  const response = await api.get(`/patients/dateorder/${admission}/`);
  return response.data;
};

export const getPatient = async (id) => {
  const response = await api.get(`/patients/${id}/`);
  return response.data;
};

export const getExam = async (id) => {
  const response = await api.get(`/exams/${id}/`);
  return response.data;
};

export const getPatientsDateResult = async (admission) => {
  const response = await api.get(`/patients/dateresult/${admission}/`);
  return response.data;
};

export const getPatientResultsDatesApproved = async (admission) => {
  const response = await api.get(`/patients/approved/${admission}/`);
  return response.data;
};

export const enviarCorreo = async (id) => {
  const response = await api.get(`/patients/mailer/${id}/`);
  return response.data;
};

export const updateExam = async (id, data) => {
  const response = await api.patch(`/exams/${id}/`, data);
  return response.data;
};

export const getPatientIdValidatedResult = async (id) => {
  const response = await api.get(`/patients/validresult/${id}`);
  return response.data;
};

export const updatePatient = async (id, modify) => {
  const response = await api.patch(`/patients/${id}/`, modify);
  return response.data;
}

export const getPatientsSpecial = async (query) => {
  const response = await api.post('/patients/speciallist/', query);
  return response.data;
}

export const getClients = async () => {
  const response = await api.get('/client/');
  return response.data;
}

export const getPaitentVoucher = async (patientId) => {
  const response = await api.get(`/patients/voucher/${patientId}`);
  return response.data;
}
