import { useEffect, useRef, useState } from 'react';
import { Dropdown } from 'bootstrap';
import { getVisibleUsersWithSignature, verifySignature } from '../../services/userService';

export default function SignatureDropdown({ disabled, onVerified }) {
  const buttonRef = useRef(null);
  const revision = useRef(0);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const button = buttonRef.current;
    const dropdown = new Dropdown(button, {
      autoClose: 'outside',
      popperConfig: { strategy: 'fixed' },
    });
    const open = async () => {
      const request = ++revision.current;
      setLoading(true);
      setUsers([]);
      setError('');
      try {
        const rows = await getVisibleUsersWithSignature();
        if (request !== revision.current) return;
        if (!Array.isArray(rows)) throw new Error();
        setUsers(rows);
        if (!rows.length) setError('No hay usuarios con firma disponible.');
      } catch {
        if (request === revision.current) setError('No se pudo cargar la lista de firmantes.');
      } finally {
        if (request === revision.current) setLoading(false);
      }
    };
    const invalidate = () => { revision.current++; };
    const close = () => {
      invalidate();
      button.nextElementSibling?.reset();
      setChecking(false);
    };
    button.addEventListener('show.bs.dropdown', open);
    button.addEventListener('hidden.bs.dropdown', close);
    return () => {
      invalidate();
      button.removeEventListener('show.bs.dropdown', open);
      button.removeEventListener('hidden.bs.dropdown', close);
      dropdown.dispose();
    };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (disabled || checking || loading) return;
    const { signer, signature } = event.currentTarget.elements;
    const selected = users.find((item) => String(item.id) === signer.value);
    if (!selected || !signature.value.trim()) {
      setError('Selecciona un usuario e ingresa su clave de firma.');
      return;
    }
    const request = ++revision.current;
    setChecking(true);
    setError('');
    try {
      const response = await verifySignature(selected.id, signature.value);
      if (request !== revision.current) return;
      if (response?.user?.id == null || String(response.user.id) !== String(selected.id)) {
        setError('La firma no es válida para el usuario seleccionado.');
        return;
      }
      Dropdown.getInstance(buttonRef.current)?.hide();
      onVerified(response.user.id);
    } catch {
      if (request === revision.current) setError('No se pudo verificar la firma. Revisa la clave e inténtalo de nuevo.');
    } finally {
      if (request === revision.current) {
        signature.value = '';
        setChecking(false);
      }
    }
  };

  return (
    <div className="dropup d-inline-block">
      <button type="button" ref={buttonRef} className="btn btn-warning"
        data-bs-toggle="dropdown" aria-expanded="false" disabled={disabled}>
        APROBAR
      </button>
      <form className="dropdown-menu dropdown-menu-end bg-warning text-dark p-3 text-start" onSubmit={submit}
        style={{ width: 'min(21rem, 90vw)' }}>
        <select name="signer" className="form-select mb-2" aria-label="Usuario firmante"
          required defaultValue="" disabled={loading || checking || !users.length}>
          <option value="" disabled>{loading ? 'Cargando usuarios…' : 'Selecciona un usuario'}</option>
          {users.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <div className="input-group">
          <input name="signature" type="password" autoComplete="off" className="form-control"
            placeholder="Contraseña de firma" aria-label="Contraseña de firma" required disabled={checking || !users.length} />
          <button type="submit" className="btn btn-primary" aria-label="Verificar firma y aprobar"
            disabled={checking || !users.length || disabled}>
            <span className="ico ico-check" aria-hidden="true" />
          </button>
        </div>
        {checking && <small role="status">Verificando firma…</small>}
        {error && <small className="fw-semibold" role="alert">{error}</small>}
      </form>
    </div>
  );
}
