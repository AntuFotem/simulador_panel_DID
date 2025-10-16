// ==================extras-engineidle.js==================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    let ACTIVE = false;

    const L1 = 'Min Eng Speed through DID NOT Enabled!';
    const L2 = 'Turn on Option in Cfg File.';

    // --- Hook: intercepta la hoja 'engineidle'
    if (typeof window.renderLeaf === 'function') {
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function (id) {
        if (id === 'engineidle') { renderMsg(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // --- Eventos globales (captura)
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey,  true);

    function onClick(e){
      if (!ACTIVE) return;
      const btn = e.target.closest('button');
      const k   = btn?.dataset?.key;
      if (k === 'F5' || k === 'ENTER'){
        e.preventDefault(); e.stopImmediatePropagation();
        exitExtra(); goBackSafe();
      }
    }

    function onKey(e){
      if (!ACTIVE) return;
      if (e.key === 'Enter' || e.key === 'F5' || e.key === 'Escape'){
        e.preventDefault(); e.stopImmediatePropagation();
        exitExtra(); goBackSafe();
      }
    }

    // --- Render
    function renderMsg(){
      stopSpinnerSafe();
      ACTIVE = true;
      // Mostramos ambas líneas en la fila superior separadas por espacios (como el resto de hojas simples)
      line1.textContent = `${L1}   ${L2}`;
      menuRow.innerHTML = '';
      addCol(5, '', 'OK'); // F5 / ENTER
      window.currentScreen = 'engineidle-msg';
    }

    // --- Utils
    function addCol(idx, topTxt, botTxt){
      const col = document.createElement('div');
      col.className = 'menu-col';
      col.style.gridColumn = `${idx}/${idx+1}`;
      const t = document.createElement('div'); t.className = 'top';    t.textContent = topTxt || '';
      const b = document.createElement('div'); b.className = 'bottom'; b.textContent = botTxt || '';
      col.append(t,b); menuRow.appendChild(col);
    }

    function goBackSafe(){
      // Un paso atrás: leaf → submenú TRUCK (evita saltar a menú principal)
      if (typeof window.goBack === 'function') { try { window.goBack(); } catch {} }
    }

    function stopSpinnerSafe(){
      try { if (window.spinTimer) { clearInterval(window.spinTimer); window.spinTimer = null; } } catch {}
    }

    function exitExtra(){
      ACTIVE = false;
      if ((window.currentScreen || '').startsWith('engineidle-')) window.currentScreen = null;
    }
  }
})();
// Simulator By Hernán Gonzélez - 2025