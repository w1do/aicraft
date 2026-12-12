import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Analytics from '../src/features/analytics-goals/Analytics';
import DemoCanvas from '../src/features/demo-canvas/DemoCanvas';
import DemoCanvasLazy from '../src/features/demo-canvas/DemoCanvasLazy';
import LeadForm from '../src/features/lead-form/LeadForm';
import LeadPopup from '../src/features/lead-popup/LeadPopup';
import RegisterCta from '../src/features/register-cta/RegisterCta';

/** SSR-рендер островов: templates монтируют их в страницах, сервер отдаёт разметку до гидрации. */
describe('SSR островов', () => {
  it('RegisterCta отдаёт кнопку и не рендерит модалку до клика', () => {
    const html = renderToString(<RegisterCta locale="ru" source="hero" panelUrl="https://assist.w1do.ru" />);
    expect(html).toContain('Создать своего бота');
    expect(html).toContain('data-cta="register:hero"');
    expect(html).not.toContain('role="dialog"');
  });

  it('LeadForm отдаёт форму с honeypot, LeadPopup — кнопку-триггер', () => {
    const form = renderToString(<LeadForm locale="ru" variant="footer" source="footer" />);
    expect(form).toContain('data-form="lead:footer:footer"');
    expect(form).toContain('name="website"');
    expect(form).toContain('tabindex="-1"');

    const popup = renderToString(<LeadPopup locale="ru" source="channel:telegram" intent="waitlist" />);
    expect(popup).toContain('data-cta="lead:channel:telegram"');
  });

  it('DemoCanvasLazy и Analytics на сервере отдают заглушки', () => {
    const lazy = renderToString(<DemoCanvasLazy locale="en" />);
    expect(lazy).toContain('Loading the demo');
    expect(lazy).toContain('aria-busy="true"');

    const canvas = renderToString(<DemoCanvas locale="ru" />);
    expect(canvas).toContain('Загружаем демо');

    expect(renderToString(<Analytics locale="ru" />)).toBe('');
  });
});
