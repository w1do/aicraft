import { useEffect } from 'react';
import { initUtmCapture } from '../../shared/lib/utm';

export default function UtmCapture() {
  useEffect(() => initUtmCapture(), []);
  return null;
}
