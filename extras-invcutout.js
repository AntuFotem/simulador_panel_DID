// ==================extras-invcutout.js==================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    const EXTRA_ID       = 'invcut';
    const TRIGGER_SCREEN = 'inv'; // submenu INV
    // persist per-inverter states across entries
    window.__invStates = window.__invStates || { 1:'ENABLED', 2:'ENABLED' };

    let ACTIVE = false;
    let invIdx = 1;     // 1 or 2
    let hintTimer = null;

    // ---------- utils ----------
    function addCol(idx, topTxt, botTxt){
      const col = document.createElement('div');
      col.className = 'menu-col'; col.style.gridColumn = `${idx}/${idx+1}`;
      const t = document.createElement('div'); t.className='top';    t.textContent = topTxt||'';
      const b = document.createElement('div'); b.className='bottom'; b.textContent = botTxt||'';
      col.append(t,b); menuRow.appendChild(col);
    }
    function stopSpinnerSafe(){ try{ if (window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){} }
    function clearHint(){ if (hintTimer){ clearTimeout(hintTimer); hintTimer=null; } }
    function exitExtra(){
      ACTIVE = false; clearHint();
      if ((window.currentScreen||'').startsWith(EXTRA_ID+'-')) window.currentScreen = null;
    }
    function returnToMenu(){
      exitExtra();
      setTimeout(()=>{
        if (typeof window.renderByName === 'function') {
          try { window.renderByName('menu'); } catch(_) {}
        } else if (typeof window.goBack === 'function') {
          try { window.goBack(); window.goBack(); } catch(_) {}
        }
      }, 0);
    }

    // ---------- render ----------
    function titleText(){
      const st = window.__invStates[invIdx];
      return `INV ${invIdx} — State: ${st}`;
    }
    function renderView(hint){
      stopSpinnerSafe();
      ACTIVE = true;

      line1.textContent = titleText();
      if (hint){
        const base = line1.textContent;
        line1.textContent = `${base}   (${hint})`;
        clearHint();
        hintTimer = setTimeout(()=>{ line1.textContent = base; }, 1200);
      }

      menuRow.innerHTML = '';
      addCol(1,'','State');   // F1
      addCol(2,'','Cutout');  // F2
      addCol(5,'','Return');  // F5
      window.currentScreen = `${EXTRA_ID}-inv${invIdx}`;
    }

    // ==================extras-invcutout.js==================
    function enterInv(n){
      invIdx = (n===2?2:1);
      if (typeof window.go === 'function'){
        try { window.go('leaf-'+EXTRA_ID+'-'+invIdx); } catch(_) {}
      }
      renderView();
    }

    // Hook clicks in submenu INV
    document.addEventListener('click', function(e){
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;
      if (window.currentScreen === TRIGGER_SCREEN){
        if (dk === 'F1'){ e.preventDefault(); e.stopImmediatePropagation(); enterInv(1); }
        if (dk === 'F2'){ e.preventDefault(); e.stopImmediatePropagation(); enterInv(2); }
      }
    }, true);

    // Gancho para hojas de reserva (si el núcleo las activa)
    if (typeof window.renderLeaf === 'function') {
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if (id === 'inv1'){ enterInv(1); return; }
        if (id === 'inv2'){ enterInv(2); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }
    if (typeof window.renderByName === 'function') {
      const _renderByName = window.renderByName;
      window.renderByName = function(name){
        // in case someone calls 'leaf-inv1'/'leaf-inv2'
        if (name === 'leaf-inv1'){ enterInv(1); return; }
        if (name === 'leaf-inv2'){ enterInv(2); return; }
        return _renderByName.apply(this, arguments);
      };
    }

    // ---------- handlers ----------
    function toggleState(){
      window.__invStates[invIdx] = (window.__invStates[invIdx] === 'ENABLED') ? 'DISABLED' : 'ENABLED';
      renderView('STATE CHANGED');
    }
    function cutout(){
      window.__invStates[invIdx] = 'DISABLED';
      renderView('CUTOUT OK');
    }

    document.addEventListener('keydown', function(e){
      if (!ACTIVE) return;
      if (e.key === 'F1'){ e.preventDefault(); toggleState(); return; }
      if (e.key === 'F2'){ e.preventDefault(); cutout();     return; }
      if (e.key === 'F5' || e.key === 'Escape' || e.key === 'Enter'){
        e.preventDefault(); returnToMenu(); return;
      }
    }, true);

    document.addEventListener('click', function(e){
      if (!ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;

      if (dk === 'F1'){ e.preventDefault(); e.stopImmediatePropagation(); toggleState(); return; }
      if (dk === 'F2'){ e.preventDefault(); e.stopImmediatePropagation(); cutout();     return; }
      if (dk === 'F5'){ e.preventDefault(); e.stopImmediatePropagation(); returnToMenu(); return; }
    }, true);
  }
})();
// Simulator By Hernán Gonzélez - 2025