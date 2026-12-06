export const checkAdmissionResponse = (response) => {
  if (response?.success === false || response?.ok === false || response?.error) {
    throw new Error(response?.message || 'El servicio rechazó el registro.');
  }
  return response;
};

// Keep progress between retries so confirmed writes are not repeated.
export default async function saveAdmission(progress, services) {
  if (progress.patientId == null) {
    const response = checkAdmissionResponse(await services.createPatient(progress.patient));
    const data = response?.patient ?? response?.data ?? response;
    const patientId = Number(data?.patientId ?? data?.id ?? response?.patientId);
    if (!Number.isInteger(patientId) || patientId <= 0) {
      throw new Error('El servicio no devolvió un patientId válido. Verifica el registro antes de reintentar.');
    }
    progress.patientId = patientId;
  }
  if (!progress.positioned) {
    const response = checkAdmissionResponse(await services.getPatientsTotalByDate(progress.date));
    const data = response?.data ?? response;
    const rawTotal = data?.total ?? data?.count ?? data;
    const total = rawTotal == null || rawTotal === '' ? NaN : Number(rawTotal);
    if (!Number.isInteger(total) || total < 1) throw new Error('El servicio no devolvió un total diario válido.');
    checkAdmissionResponse(await services.updatePatient(progress.patientId, { patient_position: total }));
    progress.patientPosition = total;
    progress.positioned = true;
  }
  while (progress.nextExam < progress.exams.length) {
    const response = checkAdmissionResponse(await services.createExam({ ...progress.exams[progress.nextExam], patientsId: progress.patientId }));
    if (progress.invoices?.length || progress.vouchers?.length) {
      const data = response?.exam ?? response?.data ?? response;
      const id = Number(data?.id ?? data?.examId);
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error('El servicio no devolvió el ID del examen creado.');
      progress.examIds ??= [];
      progress.examIds[progress.nextExam] = id;
    }
    progress.nextExam += 1;
  }
  const paymentClientId = Number(progress.patient?.client_id ?? progress.wayPay?.id_client);
  if (paymentClientId === 1) {
    if (!progress.wayPay) throw new Error('El paciente tiene cliente 1, pero faltan los datos de way_pay.');
    if (progress.wayPayId == null) {
      const response = checkAdmissionResponse(await services.createWaypay({
        ...progress.wayPay, id_client: paymentClientId, id_patients: progress.patientId,
      }));
      const data = response?.waypay ?? response?.wayPay ?? response?.data ?? response;
      const wayPayId = Number(data?.id ?? data?.wayPayId ?? response?.wayPayId);
      if (!Number.isInteger(wayPayId) || wayPayId <= 0) {
        throw new Error('El servicio no devolvió un wayPayId válido. Verifica el registro antes de reintentar.');
      }
      progress.wayPayId = wayPayId;
    }
    while (progress.nextPayment < progress.paymentItems.length) {
      checkAdmissionResponse(await services.createWaypayitems({
        ...progress.paymentItems[progress.nextPayment], id_way_pay: progress.wayPayId,
      }));
      progress.nextPayment += 1;
    }
  }
  for (const invoice of progress.invoices ?? []) {
    if (invoice.id == null) {
      const response = checkAdmissionResponse(await services.createInvoice({ ...invoice.data, id_patients: progress.patientId }));
      const data = response?.invoice ?? response?.data ?? response;
      const id = Number(data?.id ?? data?.invoiceId);
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error('El servicio no devolvió el ID de la factura creada.');
      invoice.id = id;
    }
    if (!invoice.counterUpdated) {
      checkAdmissionResponse(await services.updateLaboratory(1, { invoice_number: invoice.data.no_invoice }));
      invoice.counterUpdated = true;
    }
    while (invoice.nextItem < invoice.items.length) {
      const { examIndex, ...item } = invoice.items[invoice.nextItem];
      checkAdmissionResponse(await services.createInvoiceitems({
        ...item, id_invoice: invoice.id, id_exams: progress.examIds[examIndex],
      }));
      invoice.nextItem += 1;
    }
  }
  if (progress.invoices?.length && !progress.patientInvoicesUpdated) {
    checkAdmissionResponse(await services.updatePatient(progress.patientId, {
      invoice: progress.invoices.map((invoice) => invoice.data.no_invoice).join(', '),
      invoice_date: progress.documentDate,
    }));
    progress.patientInvoicesUpdated = true;
  }
  for (const voucher of progress.vouchers ?? []) {
    if (voucher.id == null) {
      const response = checkAdmissionResponse(await services.createVoucher({ ...voucher.data, id_patients: progress.patientId }));
      const data = response?.voucher ?? response?.data ?? response;
      const id = Number(data?.id ?? data?.voucherId ?? response?.voucherId);
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error('El servicio no devolvió el ID del comprobante creado.');
      voucher.id = id;
    }
    if (!voucher.counterUpdated) {
      checkAdmissionResponse(await services.updateLaboratory(1, { voucher_number: voucher.data.no_voucher }));
      voucher.counterUpdated = true;
    }
    while (voucher.nextItem < voucher.items.length) {
      const { examIndex, ...item } = voucher.items[voucher.nextItem];
      checkAdmissionResponse(await services.createVoucherItems({
        ...item, id_voucher: voucher.id, id_exams: progress.examIds[examIndex],
      }));
      voucher.nextItem += 1;
    }
  }
  if (progress.vouchers?.length && !progress.patientVouchersUpdated) {
    checkAdmissionResponse(await services.updatePatient(progress.patientId, {
      voucher: progress.vouchers.map((voucher) => voucher.data.no_voucher).join(', '),
      voucher_date: progress.documentDate,
    }));
    progress.patientVouchersUpdated = true;
  }
  return progress.patientId;
}
