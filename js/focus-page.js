// The gentle page a blocked site is redirected to during a focus session.
import { getFocus, stopFocus } from './focus.js';

const left = document.getElementById('focusLeft');
const end = document.getElementById('focusEnd');

async function paint() {
  const f = await getFocus().catch(() => null);
  if (!f) {
    left.textContent = 'Your session has finished. You can close this tab.';
    end.hidden = true;
    return;
  }
  const s = Math.max(0, Math.round((f.until - Date.now()) / 1000));
  left.textContent = `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s left`;
}
paint();
setInterval(paint, 1000);
end.addEventListener('click', async () => { await stopFocus(); paint(); });
