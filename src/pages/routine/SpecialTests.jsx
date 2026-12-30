import { useEffect, useState } from 'react';
import { Dropdown } from 'bootstrap';
import { getSpecialTestLabList } from '../../services/specialTestsService';
import './SpecialTests.css';
import SpecialPatients from './SpecialPatients';
import { toast } from 'react-toastify';
import { getLaboratory } from '../../services/laboratoryService';
import printDocument from '../../utils/printAdmissionInvoices';
import { buildSpecialTestDocument } from './buildSpecialTestDocument';

function currentMonth() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;
  return { from: prefix + '01', to: prefix + new Date(year, month, 0).getDate() };
}

export default function SpecialTests() {
  const [dates, setDates] = useState(currentMonth);
  const [draft, setDraft] = useState(dates);
  const [labs, setLabs] = useState(null);
  const [labId, setLabId] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadLabs() {
      try {
        const response = await getSpecialTestLabList();
        const rows = Array.isArray(response) ? response : response?.specialTestLab ?? response?.specialTestLabs ?? response?.data;
        if (!Array.isArray(rows) || response?.success === false || response?.ok === false || response?.error) {
          throw new Error('Respuesta inválida');
        }
        if (active) setLabs(rows);
      } catch {
        if (active) setError(true);
      }
    }
    loadLabs();
    return () => { active = false; };
  }, []);

  const period = `${dates.from} ~ ${dates.to}`;
  const selectedLab = labs?.find(lab => String(lab.id) === labId);

  async function handlePrint() {
    if (printing || !selectedLab || !selected.size) return;
    setPrinting(true);
    try {
      const response = await getLaboratory();
      const lab = response?.laboratory ?? response?.data ?? response;
      if (!lab?.business_name || response?.error || response?.success === false || response?.ok === false) {
        throw new Error('Datos del laboratorio no disponibles');
      }
      const html = buildSpecialTestDocument(lab, selectedLab, dates, selected);
      await printDocument(html, 'Pruebas especiales');
    } catch {
      toast.error('No se pudo preparar la impresión de pruebas especiales.');
    } finally {
      setPrinting(false);
    }
  }

  return (
    <div className="dashboard-content routine-special-tests">
      <div className="d-flex flex-wrap align-items-end gap-3">
        <h1 className="mb-0">Pruebas especiales</h1>
        <div className="dropdown special-period d-print-none">
          <label className="form-label" htmlFor="special-period">Período</label>
          <button type="button" id="special-period" className="form-control text-start text-nowrap"
            data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-expanded="false"
            onClick={() => setDraft(dates)}>
            <span className="ico ico-calendar-o me-2" aria-hidden="true" />
            {period}
          </button>
          <form className="dropdown-menu w-100 p-3 shadow" onSubmit={event => {
            event.preventDefault();
            const form = event.currentTarget;
            if (draft.from !== dates.from || draft.to !== dates.to) setSelected(new Set());
            setDates(draft);
            const trigger = form.previousElementSibling;
            Dropdown.getInstance(trigger)?.hide();
            trigger.focus();
          }}>
            <label className="form-label" htmlFor="special-from">Desde</label>
            <input id="special-from" name="from" className="form-control mb-2" type="date" required
              value={draft.from} onChange={event => setDraft({ ...draft, from: event.target.value })} />
            <label className="form-label" htmlFor="special-to">Hasta</label>
            <input id="special-to" name="to" className="form-control mb-3" type="date" required
              value={draft.to} min={draft.from} onChange={event => setDraft({ ...draft, to: event.target.value })} />
            <button className="btn btn-primary w-100" type="submit">Aplicar</button>
          </form>
        </div>
        <div className="special-lab d-print-none">
          <label className="form-label" htmlFor="special-lab">Laboratorio</label>
          <select id="special-lab" className="form-select" value={labId} disabled={!labs?.length}
            onChange={event => {
              setSelected(new Set());
              setLabId(event.target.value);
            }}>
            <option value="">{error ? 'Error al cargar laboratorios' : !labs ? 'Cargando…' : labs.length ? 'Seleccione laboratorio' : 'Sin laboratorios'}</option>
            {labs?.map(lab => <option key={lab.id} value={lab.id}>{lab.description}</option>)}
          </select>
        </div>
        <button type="button" className="btn btn-primary ms-auto d-print-none"
          disabled={printing || selected.size === 0} onClick={handlePrint}>
          <span className="ico ico-printer2 me-2" aria-hidden="true" />
          {printing ? 'Preparando…' : 'Imprimir'}
        </button>
      </div>
      <div className="d-none d-print-block">
        <p>Período {period}</p>
        {selectedLab && <p>Laboratorio {selectedLab.description}</p>}
      </div>
      {selectedLab && (
        <SpecialPatients key={labId + period} lab={selectedLab} from={dates.from} to={dates.to}
          selected={selected} setSelected={setSelected} />
      )}
    </div>
  );
}
