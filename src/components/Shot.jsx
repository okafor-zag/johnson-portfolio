import { useZoom } from '../ZoomContext';
import Pic from './Pic';

/** A screenshot that opens full size when clicked (or Enter / Space). */
export default function Shot({ src, alt, caption, className = '', eager = false }) {
  const zoom = useZoom();
  const open = () => zoom(src, alt);
  return (
    <div className={`shot ${className}`} onClick={open} role="button" tabIndex={0}
      aria-label={`Open full size: ${alt}`}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      <Pic src={src} alt={alt} eager={eager} />
      {caption && <span className="cap">{caption}</span>}
    </div>
  );
}
