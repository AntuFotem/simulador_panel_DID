// ================== extras-faultscreen.js==================
// Tecla "f" para mostrar pantalla de falla
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else { init(); }

  function init() {
    const line1 = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    let ACTIVE = false;
    let prevScreen = null;

    function stopSpinnerSafe() {
      try { if (window.spinTimer) { clearInterval(window.spinTimer); window.spinTimer = null; } } catch (_) {}
    }

    function renderFault() {
      stopSpinnerSafe();
      ACTIVE = true;
      prevScreen = (window.currentScreen || 'inicio');

      // Línea superior
      line1.textContent = '77  1-Inverter Failed VI Selftest';

      // Segunda “línea” usando el grid existente
      menuRow.innerHTML = '';

      // Columna izquierda ancha (1..3)
      const left = document.createElement('div');
      left.className = 'menu-item left';
      left.style.gridColumn = '1 / 4';
      left.style.justifySelf = 'start';
      left.textContent = 'Propulsion Mode = TEST';
      menuRow.appendChild(left);

      // Col 4: MENU
      const c4 = document.createElement('div');
      c4.className = 'menu-item';
      c4.style.gridColumn = '4 / 5';
      c4.textContent = 'MENU';
      menuRow.appendChild(c4);

      // Col 5: ESPAÑOL
      const c5 = document.createElement('div');
      c5.className = 'menu-item';
      c5.style.gridColumn = '5 / 6';
      c5.textContent = 'ESPANOL';
      menuRow.appendChild(c5);

      window.currentScreen = 'fault-photo-like';
    }

    function restorePrev() {
      ACTIVE = false;
      try {
        if (typeof window.renderByName === 'function') {
          // vuelve exactamente a donde estaba
          window.renderByName(prevScreen);
        } else if (typeof window.renderInicio === 'function') {
          window.renderInicio();
        }
      } catch (_) {}
      window.currentScreen = prevScreen || 'inicio';
      prevScreen = null;
    }

    // --- Teclado físico ---
    document.addEventListener('keydown', (e) => {
      if (!e.key) return;

      // toggle con "f"
      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        if (!ACTIVE) renderFault(); else restorePrev();
        return;
      }

      if (!ACTIVE) return;

      // estando activa: salir con F5 o Esc
      if (e.key === 'F5' || e.key === 'Escape') {
        e.preventDefault();
        restorePrev();
      }
    }, true);

    // --- Click en botón F5 de la UI mientras está activa ---
    document.addEventListener('click', (e) => {
      if (!ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const dk = btn && btn.dataset ? btn.dataset.key : undefined;
      if (dk === 'F5') {
        e.preventDefault();
        e.stopImmediatePropagation();
        restorePrev();
      }
    }, true);
  }
})();
// Simulator By Hernán Gonzélez - 2025