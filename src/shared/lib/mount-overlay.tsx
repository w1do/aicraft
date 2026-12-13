import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

export interface OverlayHandle {
  open(): void;
}

export function mountOverlay(render: (open: boolean, close: () => void) => ReactNode): OverlayHandle {
  let toggle: ((open: boolean) => void) | null = null;

  function Host() {
    const [open, setOpen] = useState(false);
    const close = useCallback(() => setOpen(false), []);

    useEffect(() => {
      toggle = setOpen;
      setOpen(true);
    }, []);

    return render(open, close);
  }

  const container = document.createElement('div');
  document.body.append(container);
  createRoot(container).render(<Host />);

  return {
    open: () => toggle?.(true),
  };
}
