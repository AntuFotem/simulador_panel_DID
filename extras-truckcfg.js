// ==================extras-truckcfg.js=================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow || !window.I18N) return;

    // ===== Textos mínimos (ES/EN)
    const L = {
      en: {
        truck_menu: { c1:['PEDAL','CAL'], c2:['TRUCK','ID'], c3:['ENGINE','IDLE'], c4:['SET','TIME'] },
        truck_id_enter: 'Enter Truck ID : ',
        cancel: 'Cancel', save: 'Save', exit: 'Exit', change: 'Change', ok:'OK',
        tci_now: 'Current TCI Time = ',
        tci_enter: 'Enter New Time = ',
        pcal_title: 'Pedal Calibration - Last Cal: 12-27-00',
        pcal_begin: 'Begin',
        pcal_success: 'Pedal calibration successfully',
        engidle_l1: 'Min Eng Speed through DID NOT Enabled!',
        engidle_l2: 'Turn on Option in Cfg File.'
      },
      es: {
        truck_menu: { c1:['CAL.','PEDAL'], c2:['ID','CAMIÓN'], c3:['MARCHA','MÍNIMA'], c4:['AJUSTAR','HORA'] },
        truck_id_enter: 'Ingresar ID Camión : ',
        cancel: 'Cancelar', save: 'Guardar', exit: 'Salir', change: 'Cambiar', ok:'OK',
        tci_now: 'Hora TCI actual = ',
        tci_enter: 'Ingresar nueva hora = ',
        pcal_title: 'Calibración de Pedal - Última: 12-27-00',
        pcal_begin: 'Comenzar',
        pcal_success: 'Pedal calibration successfully', // solicitado en inglés
        engidle_l1: '¡Veloc. mín. motor por DID NO habilitada!',
        engidle_l2: 'Active la opción en el archivo Cfg.'
      }
    };
    const tr = (k) => (window.currentLang === 'es' ? L.es[k] : L.en[k]);

    // ===== Estado (persistente dentro del extra)
    let ACTIVE = false;         // cuando alguna pantalla de este extra está activa
    let mode   = null;          // 'tid','timeHome','timeEdit','pcal','pcalOK','engMsg'
    let idBuf  = '';            // buffer de Truck ID durante edición
    let timeBuf= '';            // dígitos MMDDYYHHMMSS durante edición
    let tci    = new Date();    // hora TCI simulada
    let truckId= defaultTruckId();

    // --- Helpers
    function stopSpinnerSafe(){ try{ if(window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){ } }
    function setText(id, txt){ const el=document.getElementById(id); if(el) el.textContent=txt; }
    function go(name){ if (typeof window.go === 'function') window.go(name); }
    function goBack(){ if (typeof window.goBack === 'function') window.goBack(); }
    function fmt2(n){ return String(n).padStart(2,'0'); }
    function fmtNow(d){
      return `${fmt2(d.getMonth()+1)}-${fmt2(d.getDate())}-${fmt2(d.getFullYear()%100)} ${fmt2(d.getHours())}:${fmt2(d.getMinutes())}:${fmt2(d.getSeconds())}`;
    }
    function maskTime(digs){
      // aplica máscara "##-##-## ##:##:##" sobre la cadena de dígitos
      const mask = '##-##-## ##:##:##';
      let out='', i=0;
      for (const ch of mask) out += (ch === '#') ? (digs[i++] ?? '_') : ch;
      return out;
    }
    function digitsFromButton(btn){
      // para botones numéricos .numkey del keypad
      if (!btn || !btn.classList || !btn.classList.contains('numkey')) return null;
      const m = btn.textContent.trim().match(/(\d)\s*$/);
      return m ? m[1] : null;
    }
    function defaultTruckId(){
      // intenta leer el ID por defecto desde I18N
      try {
        const es = I18N.es?.leaves?.truckid?.lines?.find(l=>/ID:/i.test(l));
        const en = I18N.en?.leaves?.truckid?.lines?.find(l=>/ID:/i.test(l));
        const raw = (es||en)||'• ID: CAEX-103';
        const m = raw.match(/ID:\s*(.+)\s*$/i);
        return m ? m[1].trim() : 'CAEX-103';
      } catch { return 'CAEX-103'; }
    }

    // ====== Parchar etiquetas del submenú Truck
    const _renderSubmenu = window.renderSubmenu;
    window.renderSubmenu = function(kind){
      if (kind === 'truck') {
        try {
          I18N.en.submenus.truck[0] = L.en.truck_menu.c1;
          I18N.en.submenus.truck[1] = L.en.truck_menu.c2;
          I18N.en.submenus.truck[2] = L.en.truck_menu.c3;
          I18N.en.submenus.truck[3] = L.en.truck_menu.c4;
          I18N.es.submenus.truck[0] = L.es.truck_menu.c1;
          I18N.es.submenus.truck[1] = L.es.truck_menu.c2;
          I18N.es.submenus.truck[2] = L.es.truck_menu.c3;
          I18N.es.submenus.truck[3] = L.es.truck_menu.c4;
        } catch(_){}
      }
      return _renderSubmenu.apply(this, arguments);
    };

    // Permitir que F4 en Truck abra "Set Time" aunque el core no lo tenga mapeado
    const _renderByName = window.renderByName;
    window.renderByName = function(name){
      _renderByName.apply(this, arguments);
      if (name === 'truck') ensureF4RoutesToSetTime();
    };
    function ensureF4RoutesToSetTime(){
      // nada que pintar aquí; el enrutado se hace en los manejadores globales de click/keydown
    }

    // ====== Interceptar hojas personalizadas
    const _renderLeaf = window.renderLeaf;
    window.renderLeaf = function(id){
      if (id === 'truckid')   { renderTruckId(); return; }
      if (id === 'engineidle'){ renderEngineIdleMsg(); return; }
      if (id === 'settime')   { renderTimeHome(); return; }
      if (id === 'pedalcal')  { renderPedalCalHome(); return; }
      return _renderLeaf.apply(this, arguments);
    };

    // ====== EVENTOS GLOBALES (captura)
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);

    function onClick(e){
      const btn = e.target.closest('button');
      const dk  = btn?.dataset?.key;

      // Mapear F4 en el submenú Truck → Set Time
      if (window.currentScreen === 'truck' && dk === 'F4') {
        e.preventDefault(); e.stopImmediatePropagation();
        go('leaf-settime'); return;
      }

      if (!ACTIVE) return;

      if (mode === 'tid'){
        if (dk === 'F5'){ e.preventDefault(); cancelTruckId(); return; }
        if (dk === 'CLEAR'){ e.preventDefault(); idBackspace(); return; }
        if (dk === 'ENTER'){ e.preventDefault(); saveTruckId(); return; }
        const d = digitsFromButton(btn);
        if (d != null){ e.preventDefault(); idAppend(d); return; }
      }
      if (mode === 'timeHome'){
        if (dk === 'F1'){ e.preventDefault(); startTimeEdit(); return; } // Change
        if (dk === 'F5'){ e.preventDefault(); exitExtra(); goBack(); return; } // Exit
      }
      if (mode === 'timeEdit'){
        if (dk === 'F1' || dk === 'ENTER'){ e.preventDefault(); saveTime(); return; } // Save
        if (dk === 'F5'){ e.preventDefault(); cancelTimeEdit(); return; } // Cancel
        if (dk === 'CLEAR'){ e.preventDefault(); timeBackspace(); return; }
        const d = digitsFromButton(btn);
        if (d != null){ e.preventDefault(); timeAppend(d); return; }
      }
      if (mode === 'pcal'){
        if (dk === 'F1'){ e.preventDefault(); renderPedalCalOK(); return; } // Begin
        if (dk === 'F5'){ e.preventDefault(); exitExtra(); goBack(); return; } // Exit
      }
      if (mode === 'pcalOK'){
        if (dk === 'F5' || dk === 'ENTER'){ e.preventDefault(); exitExtra(); goBack(); return; } // OK
      }
      if (mode === 'engMsg'){
        if (dk === 'F5' || dk === 'ENTER'){ e.preventDefault(); exitExtra(); goBack(); return; } // OK
      }
    }

    function onKey(e){
      // F4 por teclado estando en submenú Truck
      if (window.currentScreen === 'truck' && e.key === 'F4'){
        e.preventDefault(); go('leaf-settime'); return;
      }

      if (!ACTIVE) return;

      if (mode === 'tid'){
        if (/\d/.test(e.key)){ e.preventDefault(); idAppend(e.key); return; }
        if (e.key === 'Backspace'){ e.preventDefault(); idBackspace(); return; }
        if (e.key === 'Enter'){ e.preventDefault(); saveTruckId(); return; }
        if (e.key === 'Escape'){ e.preventDefault(); cancelTruckId(); return; }
      }
      if (mode === 'timeHome'){
        if (e.key === 'F1' || e.key === 'Enter'){ e.preventDefault(); startTimeEdit(); return; }
        if (e.key === 'Escape' || e.key === 'F5'){ e.preventDefault(); exitExtra(); goBack(); return; }
      }
      if (mode === 'timeEdit'){
        if (/\d/.test(e.key)){ e.preventDefault(); timeAppend(e.key); return; }
        if (e.key === 'Backspace'){ e.preventDefault(); timeBackspace(); return; }
        if (e.key === 'Enter' || e.key === 'F1'){ e.preventDefault(); saveTime(); return; }
        if (e.key === 'Escape' || e.key === 'F5'){ e.preventDefault(); cancelTimeEdit(); return; }
        if (e.key.toLowerCase() === 'c' && e.ctrlKey){ e.preventDefault(); timeBuf=''; paintTimeEdit(); return; }
      }
      if (mode === 'pcal'){
        if (e.key === 'Enter' || e.key === 'F1'){ e.preventDefault(); renderPedalCalOK(); return; }
        if (e.key === 'Escape' || e.key === 'F5'){ e.preventDefault(); exitExtra(); goBack(); return; }
      }
      if (mode === 'pcalOK' || mode === 'engMsg'){
        if (e.key === 'Enter' || e.key === 'F5' || e.key === 'Escape'){ e.preventDefault(); exitExtra(); goBack(); return; }
      }
    }

    // ====== Renderizadores
    function renderTruckId(){
      stopSpinnerSafe(); ACTIVE = true; mode = 'tid';
      line1.textContent = tr('truck_id_enter') + '';
      menuRow.innerHTML = '';
      // Sólo mostramos "Cancel" en la col 5
      addCol(5,'',tr('cancel'));
      window.currentScreen = 'truck-id';
      idBuf = '';
    }

    function renderEngineIdleMsg(){
      stopSpinnerSafe(); ACTIVE = true; mode = 'engMsg';
      line1.textContent = tr('engidle_l1');
      menuRow.innerHTML = '';
      addCol(1,'', tr('engidle_l2')); // segunda línea bajo col 1
      addCol(5,'', tr('ok'));          // OK en col 5
      window.currentScreen = 'engineidle-msg';
    }

    function renderTimeHome(){
      stopSpinnerSafe(); ACTIVE = true; mode = 'timeHome';
      line1.textContent = tr('tci_now') + fmtNow(tci);
      menuRow.innerHTML = '';
      addCol(1,'', tr('change'));  // Change
      addCol(5,'', tr('exit'));    // Exit
      window.currentScreen = 'settime-home';
    }

    function startTimeEdit(){
      mode = 'timeEdit'; timeBuf = '';
      paintTimeEdit();
    }
    function paintTimeEdit(){
      stopSpinnerSafe(); ACTIVE = true;
      line1.textContent = tr('tci_enter') + maskTime(timeBuf);
      menuRow.innerHTML = '';
      addCol(1,'', tr('save'));     // Save
      addCol(5,'', tr('cancel'));   // Cancel
      window.currentScreen = 'settime-edit';
    }

    function renderPedalCalHome(){
      stopSpinnerSafe(); ACTIVE = true; mode = 'pcal';
      line1.textContent = tr('pcal_title');
      menuRow.innerHTML = '';
      addCol(1,'', tr('pcal_begin')); // Begin
      addCol(5,'', tr('exit'));       // Exit
      window.currentScreen = 'pedalcal-home';
    }
    function renderPedalCalOK(){
      stopSpinnerSafe(); ACTIVE = true; mode = 'pcalOK';
      line1.textContent = tr('pcal_success');
      menuRow.innerHTML = '';
      addCol(5,'', tr('ok'));
      window.currentScreen = 'pedalcal-ok';
    }

    // ====== Lógica de edición Truck ID
    function idAppend(d){ if (idBuf.length < 16){ idBuf += d; updateIdLine(); } }
    function idBackspace(){ idBuf = idBuf.slice(0,-1); updateIdLine(); }
    function updateIdLine(){ line1.textContent = tr('truck_id_enter') + idBuf; }
    function saveTruckId(){
      if (idBuf.length === 0) { cancelTruckId(); return; }
      truckId = idBuf;
      // actualizar hojas info de ID para que quede reflejado cuando vuelvas a verla
      try {
        const l = window.I18N.en.leaves.truckid.lines;
        const idx = l.findIndex(t=>/ID:/i.test(t));
        if (idx >= 0) l[idx] = `• ID: ${truckId}`;
        const l2 = window.I18N.es.leaves.truckid.lines;
        const idx2 = l2.findIndex(t=>/ID:/i.test(t));
        if (idx2 >= 0) l2[idx2] = `• ID: ${truckId}`;
      } catch(_){}
      exitExtra(); goBack();
    }
    function cancelTruckId(){ exitExtra(); goBack(); }

    // ====== Lógica de edición TIME (MM-DD-YY HH:MM:SS)
    function timeAppend(d){ if (timeBuf.length < 12){ timeBuf += d; paintTimeEdit(); } }
    function timeBackspace(){ timeBuf = timeBuf.slice(0,-1); paintTimeEdit(); }
    function saveTime(){
      // Si faltan dígitos, no guardamos: mantenemos editing
      if (timeBuf.length < 12){ paintTimeEdit(); return; }
      const mm   = Number(timeBuf.slice(0,2)) || 1;
      const dd   = Number(timeBuf.slice(2,4)) || 1;
      const yy   = Number(timeBuf.slice(4,6)) || 0;
      const HH   = Number(timeBuf.slice(6,8)) || 0;
      const MM   = Number(timeBuf.slice(8,10))|| 0; // minutes
      const SS   = Number(timeBuf.slice(10,12))|| 0;
      const year = 2000 + (yy % 100);
      tci = new Date(year, Math.max(0,Math.min(11,mm-1)), Math.max(1,Math.min(31,dd)), Math.max(0,Math.min(23,HH)), Math.max(0,Math.min(59,MM)), Math.max(0,Math.min(59,SS)));
      renderTimeHome();
    }
    function cancelTimeEdit(){ renderTimeHome(); }

    // ====== Utilidades de UI
    function addCol(idx, topTxt, botTxt){
      const col = document.createElement('div');
      col.className = 'menu-col'; col.style.gridColumn = `${idx}/${idx+1}`;
      const top = document.createElement('div'); top.className='top'; top.textContent = topTxt||'';
      const bot = document.createElement('div'); bot.className='bottom'; bot.textContent = botTxt||'';
      col.append(top, bot); menuRow.appendChild(col);
    }
    function exitExtra(){
      ACTIVE = false; mode = null;
      // devolver el control completo a la app principal
      if (window.currentScreen && /^settime-|truck-id|engineidle-msg|pedalcal-/.test(window.currentScreen)) {
        window.currentScreen = null;
      }
    }
  }
})();
// Simulator By Hernán Gonzélez - 2025