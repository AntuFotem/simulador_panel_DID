// ==================extras-swvers.js==================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    const EXTRA_ID       = 'swvers';
    const TRIGGER_SCREEN = 'info';
    const TRIGGER_FKEY   = 'F1'; // Info → F1 = Software Version

    let ACTIVE = false;
    let idx    = 0;

    // Orden solicitado
    const PAGES = [
      { text: 'PSC Software Ver =   24.00b' },
      { text: 'PSC GE Base Configuration =   2700.10' },
      { text: 'TCI Software Ver =   24.00c' },
      { text: 'INV1 Software Ver =  05.51.32.07' }
    ];

    // ---------- Utils ----------
    function addCol(i, top, bottom){
      const c = document.createElement('div');
      c.className = 'menu-col'; c.style.gridColumn = `${i}/${i+1}`;
      const t = document.createElement('div'); t.className='top'; t.textContent = top||'';
      const b = document.createElement('div'); b.className='bottom'; b.textContent = bottom||'';
      c.append(t,b); menuRow.appendChild(c);
    }
    function stopSpinnerSafe(){ try{ if (window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){} }
    function exitExtra(){
      ACTIVE = false;
      if ((window.currentScreen||'').startsWith(EXTRA_ID+'-')) window.currentScreen = null;
    }
    // Retorno FORZADO al SUBMENÚ INFO 
    function softReturnToInfo(){
      exitExtra();
      setTimeout(()=>{
        if (typeof window.renderByName === 'function') {
          try { window.renderByName('info'); } catch(_) {}
        } else if (typeof window.goBack === 'function') {
          // Fallback: intenta un back
          try { window.goBack(); } catch(_) {}
        }
      }, 0);
    }
    function pushForBack(){
      // Igual que en GD Test: empuja un marcador visual
      if (typeof window.go === 'function'){
        try { window.go('leaf-'+EXTRA_ID); } catch(_) {}
      }
    }

    // ---------- Render ----------
    function renderPage(){
      stopSpinnerSafe();
      ACTIVE = true;

      line1.textContent = PAGES[idx].text;
      menuRow.innerHTML = '';
      addCol(3,'','Next');    // F3
      addCol(5,'','Return');  // F5

      window.currentScreen = EXTRA_ID+'-view';
    }

    // ---------- Entrada blindada ----------
    function enterExtra(){ idx = 0; pushForBack(); renderPage(); }

    // HOOK 1: intercepta click en Info→F1 (captura)
    document.addEventListener('click', function(e){
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;
      if (window.currentScreen === TRIGGER_SCREEN && dk === TRIGGER_FKEY){
        e.preventDefault(); e.stopImmediatePropagation();
        enterExtra();
      }
    }, true);

    // HOOK 2: renderByName('leaf-swvers')
    if (typeof window.renderByName === 'function'){
      const _renderByName = window.renderByName;
      window.renderByName = function(name){
        if (name === 'leaf-'+EXTRA_ID){ enterExtra(); return; }
        return _renderByName.apply(this, arguments);
      };
    }

    // HOOK 3: renderLeaf('swvers')
    if (typeof window.renderLeaf === 'function'){
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if (id === EXTRA_ID){ enterExtra(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // API opcional
    window.startSwvers = enterExtra;

    // ---------- Controles ----------
    const nextPage = ()=>{ idx = (idx + 1) % PAGES.length; renderPage(); };

    document.addEventListener('keydown', function(e){
      if (!ACTIVE) return;
      if (e.key === 'F3' || e.key === 'Enter'){ e.preventDefault(); nextPage(); return; } // Next
      if (e.key === 'F5' || e.key === 'Escape'){ e.preventDefault(); softReturnToInfo(); return; } // Return → Info (forzado)
    }, true);

    document.addEventListener('click', function(e){
      if (!ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;

      if (dk === 'F3'){ e.preventDefault(); e.stopImmediatePropagation(); nextPage(); return; }
      if (dk === 'F5'){ e.preventDefault(); e.stopImmediatePropagation(); softReturnToInfo(); return; }
    }, true);
  }
})();
// Simulator By Hernán Gonzélez - 2025