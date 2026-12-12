import { useEffect } from 'react';
import { initScrollDepth } from '../../shared/lib/analytics';

export default function ScrollDepth() {
  useEffect(() => initScrollDepth(), []);
  return null;
}
