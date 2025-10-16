// ==================extras-gdtest.js==================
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
    let mode   = null;     // 'warn' | 'turn' | 'on'
    let timer  = null;

    // ---------- Utils ----------
    function addCol(idx, topTxt, botTxt){
      const col = document.createElement('div');
      col.className = 'menu-col'; col.style.gridColumn = `${idx}/${idx+1}`;
      const t = document.createElement('div'); t.className='top';    t.textContent = topTxt||'';
      const b = document.createElement('div'); b.className='bottom'; b.textContent = botTxt||'';
      col.append(t,b); menuRow.appendChild(col);
    }
    function clearTimer(){ if (timer){ clearTimeout(timer); timer = null; } }
    function stopSpinnerSafe(){ try{ if(window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){} }

    function exitExtra(){
      ACTIVE = false; clearTimer();
      if ((window.currentScreen||'').startsWith('gdtest-')) window.currentScreen = null;
    }

    // Retorno SUAVE al MENÚ (sin depender de la pila)
    function softReturnToMenu(){
      exitExtra();
      setTimeout(()=>{
        if (typeof window.renderByName === 'function') {
          try { window.renderByName('menu'); } catch(_) {}
        } else if (typeof window.goBack === 'function') {
          // fallback: intenta desandar (leaf→test→menu)
          try { window.goBack(); window.goBack(); } catch(_) {}
        }
      }, 0);
    }

    // Empuja el stack como go('leaf-gdtest')
    function pushForBack(){
      if (typeof window.go === 'function'){
        try { window.go('leaf-gdtest'); } catch(_) {}
      }
    }

    // ---------- Renders ----------
    function renderWarn(){
      stopSpinnerSafe(); clearTimer();
      ACTIVE = true; mode='warn';
      line1.textContent = 'WARNING: Enabling this test applies';
      menuRow.innerHTML = '';
      addCol(1,'','100V at the modules.');
      addCol(4,'','Proceed'); // F4
      addCol(5,'','Cancel');  // F5
      window.currentScreen = 'gdtest-warn';
    }
    function renderTurning(){
      stopSpinnerSafe(); clearTimer();
      ACTIVE = true; mode='turn';
      line1.textContent = 'Turning ON Gate Drive Power Supplies.';
      menuRow.innerHTML = ''; // sin opciones
      window.currentScreen = 'gdtest-turn';
      timer = setTimeout(renderOn, 3000); // 3 s fijos
    }
    function renderOn(){
      stopSpinnerSafe(); clearTimer();
      ACTIVE = true; mode='on';
      line1.textContent = 'Gate Drive Power Supplies ON';
      menuRow.innerHTML = '';
      addCol(5,'','Exit'); // F5
      window.currentScreen = 'gdtest-on';
    }

    // ---------- Entrada blindada ----------
    function enterGDTest(){ pushForBack(); renderWarn(); }

    // HOOK 1: intercepta click en TEST→F3 (captura)
    document.addEventListener('click', function(e){
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;
      if (window.currentScreen === 'test' && dk === 'F3'){
        e.preventDefault(); e.stopImmediatePropagation();
        enterGDTest();
      }
    }, true);

    // HOOK 2: renderByName('leaf-gdtest')
    if (typeof window.renderByName === 'function') {
      const _renderByName = window.renderByName;
      window.renderByName = function(name){
        if (name === 'leaf-gdtest'){ enterGDTest(); return; }
        return _renderByName.apply(this, arguments);
      };
    }

    // HOOK 3: renderLeaf('gdtest')
    if (typeof window.renderLeaf === 'function') {
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if (id === 'gdtest'){ enterGDTest(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // API opcional
    window.startGDTest = enterGDTest;

    // ---------- Handlers globales mientras activo ----------
    document.addEventListener('keydown', function(e){
      if (!ACTIVE) return;
      if (mode === 'warn'){
        if (e.key === 'F4' || e.key === 'Enter'){ e.preventDefault(); renderTurning(); return; } // Proceed
        if (e.key === 'F5' || e.key === 'Escape'){ e.preventDefault(); softReturnToMenu(); return; } // Cancel → MENÚ
      } else if (mode === 'turn'){
        e.preventDefault(); // bloqueado 3 s
      } else if (mode === 'on'){
        if (e.key === 'F5' || e.key === 'Enter' || e.key === 'Escape'){ e.preventDefault(); softReturnToMenu(); return; } // Exit → MENÚ
      }
    }, true);

    document.addEventListener('click', function(e){
      if (!ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;

      if (mode === 'warn'){
        if (dk === 'F4'){ e.preventDefault(); e.stopImmediatePropagation(); renderTurning(); return; } // Proceed
        if (dk === 'F5'){ e.preventDefault(); e.stopImmediatePropagation(); softReturnToMenu(); return; }  // Cancel → MENÚ
      } else if (mode === 'turn'){
        e.preventDefault(); e.stopImmediatePropagation(); // sin opciones 3 s
      } else if (mode === 'on'){
        if (dk === 'F5' || dk === 'ENTER'){ e.preventDefault(); e.stopImmediatePropagation(); softReturnToMenu(); return; } // Exit → MENÚ
      }
    }, true);
  }
})();
// Simulator By Hernán Gonzélez - 2025