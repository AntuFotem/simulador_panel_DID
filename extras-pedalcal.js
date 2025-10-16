// ==================extras-pedalcal.js==================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init(){
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if(!line1 || !menuRow) return;

    let ACTIVE = false;        // control local del extra
    let mode   = null;         // 'pcal' | 'ok'

    const TITLE = 'Pedal Calibration - Last Cal:12-27-00';
    const BEGIN = 'Begin';
    const EXIT  = 'Exit';
    const OKTXT = 'Pedal calibration successfully';

    // --- Hook: intercepta la hoja 'pedalcal'
    if (typeof window.renderLeaf === 'function'){
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if (id === 'pedalcal'){ renderHome(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // --- Eventos globales (captura)
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey,  true);

    function onClick(e){
      if(!ACTIVE) return;
      const btn = e.target.closest('button');
      const k   = btn?.dataset?.key;

      if(mode==='pcal'){
        if(k==='F1'){ e.preventDefault(); e.stopImmediatePropagation(); renderOK(); return; }  // Begin
        if(k==='F5'){ e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; } // Exit
      } else if(mode==='ok'){
        if(k==='F5' || k==='ENTER'){ e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; }
      }
    }

    function onKey(e){
      if(!ACTIVE) return;
      if(mode==='pcal'){
        if(e.key==='Enter' || e.key==='F1'){ e.preventDefault(); e.stopImmediatePropagation(); renderOK(); return; }
        if(e.key==='Escape' || e.key==='F5'){ e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; }
      } else if(mode==='ok'){
        if(e.key==='Enter' || e.key==='F5' || e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; }
      }
    }

    // --- Renders
    function renderHome(){
      stopSpinnerSafe();
      ACTIVE = true; mode='pcal';
      line1.textContent = TITLE;
      menuRow.innerHTML = '';
      addCol(1,'',BEGIN); // F1
      addCol(5,'',EXIT);  // F5
      window.currentScreen = 'pedalcal-home';
    }

    function renderOK(){
      stopSpinnerSafe();
      ACTIVE = true; mode='ok';
      line1.textContent = OKTXT;     
      menuRow.innerHTML = '';
      addCol(5,'','OK');              // F5 = OK
      window.currentScreen = 'pedalcal-ok';
    }

    // --- Utils
    function addCol(idx,topTxt,botTxt){
      const c = document.createElement('div');
      c.className='menu-col'; c.style.gridColumn = `${idx}/${idx+1}`;
      const t=document.createElement('div'); t.className='top'; t.textContent=topTxt||'';
      const b=document.createElement('div'); b.className='bottom'; b.textContent=botTxt||'';
      c.append(t,b); menuRow.appendChild(c);
    }
    function stopSpinnerSafe(){ try{ if(window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){ } }
    function goBackSafe(){ if(typeof window.goBack==='function'){ try{ window.goBack(); }catch(_){ } } }
    function exitExtra(){ ACTIVE=false; mode=null; if(/^pedalcal-/.test(window.currentScreen||'')) window.currentScreen=null; }
  }
})();
// Simulator By Hernán Gonzélez - 2025