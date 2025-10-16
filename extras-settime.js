// ==================extras-settime.js==================
(function(){
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init(){
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if(!line1 || !menuRow) return;

    // ---- Estado local
    let ACTIVE = false;
    let mode   = null;          // 'home' | 'edit'
    let timeBuf = '';           // 12 dígitos MMDDYYHHMMSS
    let tci = new Date();       // hora TCI simulada

    // ---- Enrutado: desde submenú Truck, F4 -> Set Time
    document.addEventListener('click', (e)=>{
      const btn = e.target.closest('button');
      const k   = btn?.dataset?.key;
      if(window.currentScreen === 'truck' && k==='F4'){
        e.preventDefault(); e.stopImmediatePropagation();
        go('leaf-settime');
      }
    }, true);

    // ---- Hook: interceptar hoja 'settime'
    if(typeof window.renderLeaf === 'function'){
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if(id === 'settime'){ renderHome(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }

    // ---- Eventos de interacción (captura)
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);

    function onClick(e){
      if(!ACTIVE) return;
      const btn = e.target.closest('button');
      const dk  = btn?.dataset?.key;

      if(mode==='home'){
        if(dk==='F1'){ e.preventDefault(); e.stopImmediatePropagation(); startEdit(); return; }   // Change
        if(dk==='F5'){ e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; } // Exit → submenú TRUCK
      } else if(mode==='edit'){
        if(dk==='F1' || dk==='ENTER'){ e.preventDefault(); e.stopImmediatePropagation(); saveTime(); return; } // Save
        if(dk==='F5'){ e.preventDefault(); e.stopImmediatePropagation(); cancelEdit(); return; }                // Cancel → vuelve a HOME del extra
        if(dk==='CLEAR'){ e.preventDefault(); e.stopImmediatePropagation(); timeBackspace(); return; }          // borrar último
        // Teclas numéricas del keypad (botones .numkey sin data-key)
        const d = digitFromNumKey(btn);
        if(d!=null){ e.preventDefault(); e.stopImmediatePropagation(); timeAppend(d); return; }
      }
    }

    function onKey(e){
      if(!ACTIVE) return;
      if(mode==='home'){
        if(e.key==='F1' || e.key==='Enter'){ e.preventDefault(); e.stopImmediatePropagation(); startEdit(); return; }
        if(e.key==='F5' || e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); exitExtra(); goBackSafe(); return; }
      } else if(mode==='edit'){
        if(e.key==='F1' || e.key==='Enter'){ e.preventDefault(); e.stopImmediatePropagation(); saveTime(); return; }
        if(e.key==='F5' || e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); cancelEdit(); return; }
        if(e.key==='Backspace'){ e.preventDefault(); e.stopImmediatePropagation(); timeBackspace(); return; }
        // (Permitimos teclado numérico también)
        if(/\d/.test(e.key)){ e.preventDefault(); e.stopImmediatePropagation(); timeAppend(e.key); return; }
      }
    }

    // ---- Renderizadores
    function renderHome(){
      stopSpinnerSafe();
      ACTIVE = true; mode='home';
      line1.textContent = 'Current TCI Time =  ' + fmtNow(tci);
      menuRow.innerHTML = '';
      addCol(1,'','Change'); // F1
      addCol(5,'','Exit');   // F5
      window.currentScreen = 'settime-home';
    }

    function startEdit(){
      ACTIVE = true; mode='edit'; timeBuf='';
      paintEdit();
    }
    function paintEdit(){
      stopSpinnerSafe();
      line1.textContent = 'Enter New Time =  ' + maskTime(timeBuf); // __-__-__ __:__:__
      menuRow.innerHTML = '';
      addCol(1,'','Save');    // F1/ENTER
      addCol(5,'','Cancel');  // F5
      window.currentScreen = 'settime-edit';
    }

    // ---- Lógica de edición
    function timeAppend(d){ if(timeBuf.length<12){ timeBuf += d; paintEdit(); } }
    function timeBackspace(){ timeBuf = timeBuf.slice(0,-1); paintEdit(); }

    function saveTime(){
      if(timeBuf.length<12){ paintEdit(); return; } // aún incompleto
      const mm = clamp(+timeBuf.slice(0,2),1,12);
      const dd = clamp(+timeBuf.slice(2,4),1,31);
      const yy = +timeBuf.slice(4,6);              // 00..99
      const HH = clamp(+timeBuf.slice(6,8),0,23);
      const MM = clamp(+timeBuf.slice(8,10),0,59);
      const SS = clamp(+timeBuf.slice(10,12),0,59);
      const yyyy = 2000 + (yy%100);
      tci = new Date(yyyy, mm-1, dd, HH, MM, SS);
      // Tras guardar, permanecemos en el extra mostrando HOME (como un OK implícito)
      renderHome();
    }
    function cancelEdit(){ renderHome(); }

    // ---- Utilidades
    function addCol(idx, topTxt, botTxt){
      const c = document.createElement('div');
      c.className='menu-col'; c.style.gridColumn = `${idx}/${idx+1}`;
      const t = document.createElement('div'); t.className='top';    t.textContent = topTxt||'';
      const b = document.createElement('div'); b.className='bottom'; b.textContent = botTxt||'';
      c.append(t,b); menuRow.appendChild(c);
    }
    function digitFromNumKey(btn){
      if(!btn || !btn.classList || !btn.classList.contains('numkey')) return null;
      const m = btn.textContent.trim().match(/(\d)\s*$/);
      return m ? m[1] : null;
    }
    function fmt2(n){ return String(n).padStart(2,'0'); }
    function fmtNow(d){
      return `${fmt2(d.getMonth()+1)}-${fmt2(d.getDate())}-${fmt2(d.getFullYear()%100)} ${fmt2(d.getHours())}:${fmt2(d.getMinutes())}:${fmt2(d.getSeconds())}`;
    }
    function maskTime(digs){
      const mask='##-##-## ##:##:##';
      let out='', i=0;
      for(const ch of mask) out += (ch==='#') ? (digs[i++] ?? '_') : ch;
      return out;
    }
    function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }
    function go(name){ if(typeof window.go==='function') window.go(name); }
    function goBackSafe(){
      // Un paso atrás: leaf → submenú TRUCK (evita saltar a menú principal)
      if(typeof window.goBack==='function'){ try{ window.goBack(); }catch(_){} }
    }
    function stopSpinnerSafe(){ try{ if(window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){} }
    function exitExtra(){ ACTIVE=false; mode=null; if(/^settime-/.test(window.currentScreen||'')) window.currentScreen=null; }
  }
})();
// Simulator By Hernán Gonzélez - 2025