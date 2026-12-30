import { useEffect, useRef } from 'react';
import { Tooltip } from 'bootstrap';

export default function EmailStatusIcon({ status, className = '', showTooltip = false }) {
  const sent = status === true || Number(status) === 1;
  const label = sent ? 'Ya enviado' : 'Sin enviar';
  const iconRef = useRef(null);

  useEffect(() => {
    if (!showTooltip) return;
    const tooltip = new Tooltip(iconRef.current, { title: label, container: 'body' });
    return () => tooltip.dispose();
  }, [showTooltip, label]);

  return (
    <span
      ref={iconRef}
      tabIndex={showTooltip ? 0 : undefined}
      className={`ico ${sent ? 'ico-check-star' : 'ico-check-star-o'} fs-5 ${className}`}
      style={{ color: sent ? 'var(--text-warning)' : 'var(--bs-gray-500)' }}
      role="img"
      aria-label={label}
    />
  );
}
