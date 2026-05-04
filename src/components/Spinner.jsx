export default function Spinner({ size = 'md', label = 'Loading…' }) {
  return (
    <span className={`spinner-wrap spinner-${size}`} role="status" aria-label={label}>
      <span className="spinner-ring" />
      {size !== 'sm' && label && <span className="spinner-label">{label}</span>}
    </span>
  );
}
