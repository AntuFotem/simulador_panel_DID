// ==================extras-viewparams.js==================
(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else { init(); }

  function init() {
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if (!line1 || !menuRow) return;

    const EXTRA_ID       = 'viewparams';
    const TRIGGER_SCREEN = 'info';
    const TRIGGER_FKEY   = 'F3'; // Info → F3 = VIEW PARAMS

    let ACTIVE = false;
    let mode   = 'input'; // 'input' | 'show'
    let buf    = '';
    let currentNum = null;

    // ---- 50 parámetros no reales ----
    const PARAMS = {
      1:{n:'Engine RPM',               v:650,   u:'RPM'},
      2:{n:'Engine Coolant Temp',      v:86,    u:'°C'},
      3:{n:'Engine Oil Pressure',      v:3.8,   u:'bar'},
      4:{n:'Fuel Level',               v:62,    u:'%'},
      5:{n:'Ambient Temp',             v:21,    u:'°C'},
      6:{n:'Hydraulic Oil Temp',       v:54,    u:'°C'},
      7:{n:'Hydraulic Pressure',       v:175,   u:'bar'},
      8:{n:'VCM Supply',               v:5.02,  u:'V'},
      9:{n:'Sensor 5V Ref',            v:4.99,  u:'V'},
      10:{n:'TCI Temperature',         v:43,    u:'°C'},
      11:{n:'Inverter 1 Temp',         v:45,    u:'°C'},
      12:{n:'Inverter 2 Temp',         v:44,    u:'°C'},
      13:{n:'DC Link Voltage',         v:580,   u:'V'},
      14:{n:'Traction Current',        v:120,   u:'A'},
      15:{n:'Retarder Current',        v:0,     u:'A'},
      16:{n:'Left Motor Speed',        v:0,     u:'RPM'},
      17:{n:'Right Motor Speed',       v:0,     u:'RPM'},
      18:{n:'Vehicle Speed',           v:0,     u:'km/h'},
      19:{n:'Brake Pressure Front',    v:8.1,   u:'bar'},
      20:{n:'Brake Pressure Rear',     v:7.9,   u:'bar'},
      21:{n:'Air Tank Pressure',       v:9.8,   u:'bar'},
      22:{n:'Steering Pressure',       v:160,   u:'bar'},
      23:{n:'Service Hours',           v:12345, u:'h'},
      24:{n:'Battery Voltage',         v:24,    u:'Volts'}, // pedido
      25:{n:'Alternator Voltage',      v:27.6,  u:'V'},
      26:{n:'Throttle Position',       v:0,     u:'%'},
      27:{n:'Pedal Raw Min',           v:0.98,  u:'V'},
      28:{n:'Pedal Raw Max',           v:3.98,  u:'V'},
      29:{n:'Cab Temp',                v:24,    u:'°C'},
      30:{n:'Payload',                 v:0,     u:'t'},
      31:{n:'Suspension LF',           v:55,    u:'%'},
      32:{n:'Suspension RF',           v:56,    u:'%'},
      33:{n:'Suspension LR',           v:54,    u:'%'},
      34:{n:'Suspension RR',           v:55,    u:'%'},
      35:{n:'AUX Pump Pressure',       v:30,    u:'bar'},
      36:{n:'Grid Box Temp',           v:47,    u:'°C'},
      37:{n:'IGBT Temp Max',           v:62,    u:'°C'},
      38:{n:'High Voltage Contactor',  v:'Closed', u:''},
      39:{n:'Park Brake State',        v:'Applied', u:''},
      40:{n:'Direction Command',       v:'Neutral', u:''},
      41:{n:'Retarder Command',        v:0,     u:'%'},
      42:{n:'Traction Command',        v:0,     u:'%'},
      43:{n:'State of Charge',         v:98,    u:'%'},
      44:{n:'GPS Latitude',            v:'-22.905', u:'°'},
      45:{n:'GPS Longitude',           v:'-68.201', u:'°'},
      46:{n:'Yaw Rate',                v:0.0,   u:'°/s'},
      47:{n:'Pitch',                   v:0.0,   u:'°'},
      48:{n:'Roll',                    v:0.0,   u:'°'},
      49:{n:'CAN Bus Errors',          v:0,     u:''},
      50:{n:'System Warnings',         v:0,     u:''}
    };

    const MIN_P = 1, MAX_P = 50;

    // ---- Utils ----
    function addCol(i, top, bottom){
      const c = document.createElement('div');
      c.className='menu-col'; c.style.gridColumn = `${i}/${i+1}`;
      const t = document.createElement('div'); t.className='top'; t.textContent = top||'';
      const b = document.createElement('div'); b.className='bottom'; b.textContent = bottom||'';
      c.append(t,b); menuRow.appendChild(c);
    }
    function stopSpinnerSafe(){ try{ if(window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){} }
    function exitExtra(){ ACTIVE=false; if((window.currentScreen||'').startsWith('params-')) window.currentScreen=null; }
    function softReturnToInfo(){ exitExtra(); setTimeout(()=>{ try{ window.renderByName('info'); }catch(_){} },0); }

    function numberFromButton(btn){
      if (!btn) return null;
      if (btn.dataset && btn.dataset.key) return null;
      const m = btn.textContent.trim().match(/([0-9])$/);
      return m ? m[1] : null;
    }

    function clamp(n, min, max){ return Math.max(min, Math.min(max, n)); }
    function hasParam(n){ return Object.prototype.hasOwnProperty.call(PARAMS, n); }
    function stepToExisting(n, dir){
      // dir: -1 prev, +1 next. Busca el siguiente existente dentro de [MIN_P,MAX_P]
      n = clamp(n, MIN_P, MAX_P);
      while (n >= MIN_P && n <= MAX_P && !hasParam(n)) n += dir;
      return (n < MIN_P || n > MAX_P) ? null : n;
    }

    // ---- Render ----
    function renderInput(){
      stopSpinnerSafe(); ACTIVE=true; mode='input'; buf=''; currentNum=null;
      line1.textContent = 'Enter Parameter # :';
      menuRow.innerHTML = ''; addCol(5,'','Exit');
      window.currentScreen = 'params-input';
    }

    function renderShow(num){
      stopSpinnerSafe(); ACTIVE=true; mode='show'; currentNum = num;
      const p = PARAMS[num];
      line1.textContent = p ? `P${num} ${p.n} = ${p.v}${p.u?(' '+p.u):''}` : `P${num} Not Found`;
      menuRow.innerHTML = '';
      addCol(1,'','Prev');  // F1
      addCol(4,'','Next');  // F4
      addCol(5,'','Exit');  // F5
      window.currentScreen = 'params-show';
    }

    function showNext(){ if (mode!=='show') return;
      let n = stepToExisting((currentNum ?? MIN_P) + 1, +1);
      if (n == null) n = stepToExisting(MIN_P, +1); // loop al inicio si quieres; si no, elimina esta línea
      if (n != null) renderShow(n);
    }
    function showPrev(){ if (mode!=='show') return;
      let n = stepToExisting((currentNum ?? MAX_P) - 1, -1);
      if (n == null) n = stepToExisting(MAX_P, -1); // loop al final; elimina si no quieres loop
      if (n != null) renderShow(n);
    }

    // ---- Entrada ----
    function enterExtra(){ renderInput(); }

    // Info → F3
    document.addEventListener('click', (e)=>{
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;
      if (window.currentScreen === TRIGGER_SCREEN && dk === TRIGGER_FKEY){
        e.preventDefault(); e.stopImmediatePropagation(); enterExtra();
      }
    }, true);

    // También por rutas 'leaf-viewparams'
    if (typeof window.renderByName === 'function'){
      const _rbn = window.renderByName;
      window.renderByName = function(name){
        if (name === 'leaf-viewparams'){ enterExtra(); return; }
        return _rbn.apply(this, arguments);
      };
    }
    if (typeof window.renderLeaf === 'function'){
      const _rl = window.renderLeaf;
      window.renderLeaf = function(id){
        if (id === EXTRA_ID){ enterExtra(); return; }
        return _rl.apply(this, arguments);
      };
    }

    // ---- Controles ----
    document.addEventListener('keydown', (e)=>{
      if(!ACTIVE) return;

      // Salida global
      if (e.key === 'F5' || e.key === 'Escape'){ e.preventDefault(); softReturnToInfo(); return; }

      if (mode==='input'){
        if (e.key>='0' && e.key<='9'){ e.preventDefault(); if(buf.length<3) buf+=e.key; line1.textContent='Enter Parameter # : '+buf; return; }
        if (e.key==='Backspace'){ e.preventDefault(); buf=buf.slice(0,-1); line1.textContent='Enter Parameter # : '+buf; return; }
        if (e.key==='Enter'){ e.preventDefault(); const n=parseInt(buf||'0',10); if(n>0){ renderShow(n); } return; }
      } else if (mode==='show'){
        if (e.key==='Enter'){ e.preventDefault(); renderInput(); return; }  // volver a escribir otro número
        if (e.key==='F1' || e.key==='ArrowLeft'){ e.preventDefault(); showPrev(); return; }
        if (e.key==='F4' || e.key==='ArrowRight'){ e.preventDefault(); showNext(); return; }
      }
    }, true);

    document.addEventListener('click', (e)=>{
      if(!ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const dk  = btn && btn.dataset ? btn.dataset.key : undefined;

      if (dk === 'F5'){ e.preventDefault(); e.stopImmediatePropagation(); softReturnToInfo(); return; }

      if (mode==='input'){
        if (dk === 'CLEAR'){ e.preventDefault(); e.stopImmediatePropagation(); if(buf.length){ buf=buf.slice(0,-1); line1.textContent='Enter Parameter # : '+buf; } return; }
        if (dk === 'ENTER'){ e.preventDefault(); e.stopImmediatePropagation(); const n=parseInt(buf||'0',10); if(n>0){ renderShow(n); } return; }
        const d = numberFromButton(btn);
        if (d != null){ if(buf.length<3) buf+=d; line1.textContent='Enter Parameter # : '+buf; e.preventDefault(); e.stopImmediatePropagation(); }
      } else if (mode==='show'){
        if (dk === 'F1'){ e.preventDefault(); e.stopImmediatePropagation(); showPrev(); return; }
        if (dk === 'F4'){ e.preventDefault(); e.stopImmediatePropagation(); showNext(); return; }
        if (dk === 'ENTER'){ e.preventDefault(); e.stopImmediatePropagation(); renderInput(); return; }
      }
    }, true);
  }
})();
// Simulator By Hernán Gonzélez - 2025