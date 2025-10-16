// ==================extras-speedo.js==================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    const EXTRA_ID       = 'speedo';
    const TRIGGER_SCREEN = 'test';
    const TRIGGER_FKEY   = 'F4';     // En tu core: TEST → F4 abre Speedometer

    let ACTIVE = false;
    let value  = 20;                 
    const MINV = -999, MAXV = 999;   // límites razonables

    // -------- Utils --------
    const clamp = (v,min,max)=> Math.max(min, Math.min(max, v));
    function addCol(idx, topTxt, botTxt){
      const col = document.createElement('div');
      col.className = 'menu-col'; col.style.gridColumn = `${idx}/${idx+1}`;
      const t = document.createElement('div'); t.className='top';    t.textContent = topTxt||'';
      const b = document.createElement('div'); b.className='bottom'; b.textContent = botTxt||'';
      col.append(t,b); menuRow.appendChild(col);
    }
    function stopSpinnerSafe(){ try{ if (window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){} }
    function exitExtra(){
      ACTIVE = false;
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
    function pushForBack(){
      if (typeof window.go === 'function'){
        try { window.go('leaf-'+EXTRA_ID); } catch(_) {}
      }
    }

    // -------- Render --------
    function renderView(){
      stopSpinnerSafe();
      ACTIVE = true;

      line1.textContent = 'Speedomter Test Value =   ' + value.toString();

      menuRow.innerHTML = '';
      addCol(1,'','Dec 5'); // F1
      addCol(2,'','Dec');   // F2
      addCol(3,'','Inc');   // F3
      addCol(4,'','Inc 5'); // F4
      addCol(5,'','Exit');  // F5

      window.currentScreen = EXTRA_ID+'-view';
    }

    // -------- Entrada blindada --------
    function enterExtra(){ pushForBack(); renderView(); }

    // Hook 1: TEST → F4
    document.addEventListener('click', function(e){
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;
      if (window.currentScreen === TRIGGER_SCREEN && dk === TRIGGER_FKEY){
        e.preventDefault(); e.stopImmediatePropagation();
        enterExtra();
      }
    }, true);

    // Hook 2: renderByName('leaf-speedo')
    if (typeof window.renderByName === 'function') {
      const _renderByName = window.renderByName;
      window.renderByName = function(name){
        if (name === 'leaf-'+EXTRA_ID){ enterExtra(); return; }
        return _renderByName.apply(this, arguments);
      };
    }

    // Hook 3: renderLeaf('speedo')
    if (typeof window.renderLeaf === 'function') {
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if (id === EXTRA_ID){ enterExtra(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // API opcional
    window.startSpeedo = enterExtra;

    // -------- Handlers mientras activo --------
    function dec(n){ value = clamp(value - n, MINV, MAXV); renderView(); }
    function inc(n){ value = clamp(value + n, MINV, MAXV); renderView(); }

    document.addEventListener('keydown', function(e){
      if (!ACTIVE) return;
      if (e.key === 'F1'){ e.preventDefault(); dec(5);  return; }
      if (e.key === 'F2'){ e.preventDefault(); dec(1);  return; }
      if (e.key === 'F3'){ e.preventDefault(); inc(1);  return; }
      if (e.key === 'F4'){ e.preventDefault(); inc(5);  return; }
      if (e.key === 'F5' || e.key === 'Escape' || e.key === 'Enter'){ e.preventDefault(); returnToMenu(); return; }
      // Atajos opcionales con teclado numérico: + y -
      if (e.key === '+'){ e.preventDefault(); inc(1); return; }
      if (e.key === '-'){ e.preventDefault(); dec(1); return; }
    }, true);

    document.addEventListener('click', function(e){
      if (!ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;

      if (dk === 'F1'){ e.preventDefault(); e.stopImmediatePropagation(); dec(5); return; }
      if (dk === 'F2'){ e.preventDefault(); e.stopImmediatePropagation(); dec(1); return; }
      if (dk === 'F3'){ e.preventDefault(); e.stopImmediatePropagation(); inc(1); return; }
      if (dk === 'F4'){ e.preventDefault(); e.stopImmediatePropagation(); inc(5); return; }
      if (dk === 'F5'){ e.preventDefault(); e.stopImmediatePropagation(); returnToMenu(); return; }
    }, true);
  }
})();
// Simulator By Hernán Gonzélez - 2025