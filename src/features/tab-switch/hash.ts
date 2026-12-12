export function readTab(hash: string, ids: readonly string[]): string | null {
  try {
    const value = decodeURIComponent(hash.replace(/^#/, ''));
    return ids.includes(value) ? value : null;
  } catch {
    return null;
  }
}

export function tabLocation(location: { pathname: string; search: string }, id: string | null): string {
  return `${location.pathname}${location.search}${id ? `#${id}` : ''}`;
}

export function initTabSwitch(doc: Document = document, win: Window = window): void {
  doc.querySelectorAll<HTMLElement>('[data-tab-switch]').forEach((group) => {
    const inputs = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    if (inputs.length === 0) return;

    const byId = new Map(inputs.map((input) => [input.id, input]));

    const apply = (): void => {
      const id = readTab(win.location.hash, inputs.map((input) => input.id));
      if (!id) return;
      const input = byId.get(id);
      if (input && !input.checked) input.checked = true;
    };

    const remember = (): void => {
      const checked = inputs.find((input) => input.checked);
      if (!checked || win.location.hash === `#${checked.id}`) return;
      win.history.replaceState(win.history.state, '', tabLocation(win.location, checked.id));
    };

    group.addEventListener('change', remember);
    win.addEventListener('hashchange', apply);
    apply();
  });
}
