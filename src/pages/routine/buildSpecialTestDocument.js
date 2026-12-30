import { applyTestFomat, patientTestFormat, IMAGES_BASE_URL } from '../../config/appConfig.js';
import { escapeHtml } from '../../utils/printAdmissionInvoices.js';

function fill(template, fields, blocks) {
  return template.replace(/\[([\w-]+)\]/g, (_, key) =>
    Object.hasOwn(blocks, key) ? blocks[key] : escapeHtml(fields[key]));
}

function patientBlock(patient) {
  const exams = (patient.exams ?? []).map(exam =>
    `<div>- ${escapeHtml(exam.description)}</div>`).join('');
  return fill(patientTestFormat(), {
    'patient-date': patient.admission_date?.slice(0, 10),
    patient_position: patient.patient_position,
    'patient-name': patient.name,
    'patient-ci': patient.document_number,
    'patient-age': [patient.age, patient.month_year].filter(value => value != null).join(' '),
    'patient-sex': ({ 1: 'Masculino', 0: 'Femenino' })[patient.sex] ?? patient.sex,
    sample_type: patient.sample_type,
    'patient-observation': patient.observation,
  }, { 'patient-exams': exams });
}

export function buildSpecialTestDocument(lab, reference, dates, selected) {
  const logo = lab.logo ?? '';
  const src = !logo || /^(?:https?:\/\/|data:image\/|\/\/)/i.test(logo)
    ? logo : `${IMAGES_BASE_URL}/${logo.replace(/^\/+/, '')}`;
  let patientsHtml = '';
  for (const patient of selected) {
    patientsHtml += `<section style="break-inside: avoid">${patientBlock(patient)}</section>`;
  }

  return fill(applyTestFomat(), {
    src_image: src,
    business_name: lab.business_name,
    rif_lab: lab.rif,
    address_lab: lab.address,
    phone_1: lab.phone_1,
    phone_2: lab.phone_2,
    email: lab.email,
    'laboratory-name': reference.description,
    address: reference.address,
    'special-phone-1': reference.phone_1,
    'special-phone-2': reference.phone_2,
    'special-email': reference.email,
    firstDate: dates.from,
    lastDate: dates.to,
  }, { 'place-patients': patientsHtml });
}
