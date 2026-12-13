import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DemoCanvas from '../src/features/demo-canvas/DemoCanvas';
import DemoCanvasLazy from '../src/features/demo-canvas/DemoCanvasLazy';
import LeadForm from '../src/features/lead-form/LeadForm';
import LeadDialog from '../src/features/lead-popup/LeadDialog';
import RegisterDialog from '../src/features/register-cta/RegisterDialog';

describe('SSR островов', () => {
  it('диалоги не отдают разметку на сервере', () => {
    expect(renderToString(<RegisterDialog locale="ru" source="hero" open onClose={() => {}} />)).toBe('');
    expect(renderToString(<LeadDialog locale="ru" source="overlay" open onClose={() => {}} />)).toBe('');
  });

  it('LeadForm отдаёт форму с honeypot', () => {
    const form = renderToString(<LeadForm locale="ru" variant="footer" source="footer" />);
    expect(form).toContain('data-form="lead:footer:footer"');
    expect(form).toContain('name="website"');
    expect(form).toContain('tabindex="-1"');
  });

  it('DemoCanvasLazy на сервере отдаёт заглушку', () => {
    const lazy = renderToString(<DemoCanvasLazy locale="en" />);
    expect(lazy).toContain('Loading the demo');
    expect(lazy).toContain('aria-busy="true"');

    const canvas = renderToString(<DemoCanvas locale="ru" />);
    expect(canvas).toContain('Загружаем демо');
  });
});
