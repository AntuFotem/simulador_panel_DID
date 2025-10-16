// ==================extras-truckid.js=================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else { init(); }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    let ACTIVE = false;
    let buf = '';

    // --- Hook: interceptar la hoja "truckid"
    if (typeof window.renderLeaf === 'function') {
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function (id) {
        if (id === 'truckid') { renderEdit(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // --- Eventos globales (captura)
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey,  true);

    function onClick(e) {
      if (!ACTIVE) return;

      const btn = e.target.closest('button');
      const dk  = btn?.dataset?.key;

      // F5 = Cancel
      if (dk === 'F5') { e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; }

      // CLEAR = borrar último
      if (dk === 'CLEAR') { e.preventDefault(); e.stopImmediatePropagation(); backspace(); return; }

      // ENTER = guardar
      if (dk === 'ENTER') { e.preventDefault(); e.stopImmediatePropagation(); saveAndReturn(); return; }

      // Teclas numéricas del keypad (botones .numkey sin data-key)
      const d = digitFromNumKey(btn);
      if (d != null) { e.preventDefault(); e.stopImmediatePropagation(); append(d); return; }
    }

    function onKey(e) {
      if (!ACTIVE) return;

      if (/\d/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); append(e.key); return; }
      if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); backspace(); return; }
      if (e.key === 'Enter')     { e.preventDefault(); e.stopImmediatePropagation(); saveAndReturn(); return; }
      if (e.key === 'Escape' || e.key === 'F5') { e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; }
    }

    // --- Render
    function renderEdit() {
      stopSpinnerSafe();
      ACTIVE = true; buf = '';
      updateLine();
      menuRow.innerHTML = '';
      // Solo “Cancel” en la columna 5
      addCol(5, '', 'Cancel');
      window.currentScreen = 'truckid-edit';
    }

    // --- Lógica de edición
    function append(d) {
      if (buf.length < 16) { buf += d; updateLine(); }
    }
    function backspace() {
      buf = buf.slice(0, -1);
      updateLine();
    }
    function updateLine() {
      line1.textContent = 'Enter Truck ID : ' + buf;
    }

    function saveAndReturn() {
      if (!buf) { exitExtra(); goBackSafe(); return; }
      // Persistir en las hojas INFO/CFG existentes
      try {
        const en = window.I18N?.en?.leaves?.truckid?.lines;
        const es = window.I18N?.es?.leaves?.truckid?.lines;
        const i1 = Array.isArray(en) ? en.findIndex(t => /ID:/i.test(t)) : -1;
        const i2 = Array.isArray(es) ? es.findIndex(t => /ID:/i.test(t)) : -1;
        if (i1 >= 0) en[i1] = `• ID: ${buf}`;
        if (i2 >= 0) es[i2] = `• ID: ${buf}`;
      } catch (_) { /* no-op */ }
      exitExtra(); goBackSafe();
    }

    // --- Utils
    function addCol(idx, topTxt, botTxt) {
      const col = document.createElement('div');
      col.className = 'menu-col';
      col.style.gridColumn = `${idx}/${idx + 1}`;
      const t = document.createElement('div'); t.className = 'top';    t.textContent = topTxt || '';
      const b = document.createElement('div'); b.className = 'bottom'; b.textContent = botTxt || '';
      col.append(t, b); menuRow.appendChild(col);
    }
    function digitFromNumKey(btn) {
      if (!btn || !btn.classList || !btn.classList.contains('numkey')) return null;
      const m = btn.textContent.trim().match(/(\d)\s*$/);
      return m ? m[1] : null;
    }
    function goBackSafe(){
      // Un paso atrás: leaf - submenú TRUCK (evita saltar a menú principal)
      if (typeof window.goBack === 'function') { try { window.goBack(); } catch {} }
    }
    function stopSpinnerSafe(){ try { if (window.spinTimer) { clearInterval(window.spinTimer); window.spinTimer = null; } } catch {} }
    function exitExtra() { ACTIVE = false; if ((window.currentScreen||'').startsWith('truckid-')) window.currentScreen = null; }
  }
})();
// Simulator By Hernán Gonzélez - 2025