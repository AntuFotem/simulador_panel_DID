// ==================extras-captest.js==================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    const EXTRA_ID       = 'captest';
    const TRIGGER_SCREEN = 'test';
    const TRIGGER_FKEY   = 'F2';   // TEST→F2 abre CAP TEST

    let ACTIVE   = false;
    let measured = false;

    // ---------- Utils ----------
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
    // 🔙 Retorno consistente al MENÚ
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
    // Empuja el stack para conservar “volver” si no usamos retorno duro
    function pushForBack(){
      if (typeof window.go === 'function'){
        try { window.go('leaf-'+EXTRA_ID); } catch(_) {}
      }
    }

    // ---------- Render ----------
    function renderView(){
      stopSpinnerSafe();
      ACTIVE = true;

      // Texto superior: con o sin valor según estado
      line1.textContent = 'Link Capacitance (uf) = ' + (measured ? '27276' : '');

      // F-keys visibles
      menuRow.innerHTML = '';
      addCol(3,'','Start');   // F3
      addCol(5,'','Return');  // F5

      window.currentScreen = EXTRA_ID+'-view';
    }

    // ---------- Entrada blindada ----------
    function enterExtra(){
      measured = false;     // al entrar, aún sin medir
      pushForBack();
      renderView();
    }

    // HOOK 1: intercepta click en TEST→F2
    document.addEventListener('click', function(e){
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;
      if (window.currentScreen === TRIGGER_SCREEN && dk === TRIGGER_FKEY){
        e.preventDefault(); e.stopImmediatePropagation();
        enterExtra();
      }
    }, true);

    // HOOK 2: renderByName('leaf-captest')
    if (typeof window.renderByName === 'function') {
      const _renderByName = window.renderByName;
      window.renderByName = function(name){
        if (name === 'leaf-'+EXTRA_ID){ enterExtra(); return; }
        return _renderByName.apply(this, arguments);
      };
    }

    // HOOK 3: renderLeaf('captest')
    if (typeof window.renderLeaf === 'function') {
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if (id === EXTRA_ID){ enterExtra(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // API opcional
    window.startCaptest = enterExtra;

    // ---------- Handlers mientras activo ----------
    document.addEventListener('keydown', function(e){
      if (!ACTIVE) return;

      // F3 "Start": muestra el valor si aún no se mostró
      if (e.key === 'F3') {
        e.preventDefault();
        if (!measured) { measured = true; renderView(); }
        return;
      }

      // F5 "Return": vuelve al MENÚ
      if (e.key === 'F5' || e.key === 'Escape' || e.key === 'Enter'){
        e.preventDefault(); returnToMenu(); return;
      }
    }, true);

    document.addEventListener('click', function(e){
      if (!ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;

      if (dk === 'F3'){ // Start
        e.preventDefault(); e.stopImmediatePropagation();
        if (!measured) { measured = true; renderView(); }
        return;
      }
      if (dk === 'F5'){ // Return → MENÚ
        e.preventDefault(); e.stopImmediatePropagation(); returnToMenu(); return;
      }
    }, true);
  }
})();
// Simulator By Hernán Gonzélez - 2025