// ==================extras-loadbox.js=================
(function(){
  'use strict';

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else {
    init();
  }

  function init(){
    const line1   = document.getElementById('line1');
    const menuRow = document.getElementById('menuRow');
    if(!line1 || !menuRow) return;

    // Traducciones mínimas
    const L = {
      en: { confirm:'Ready to Enter Loadbox mode?', enter:'Enter', exit:'EXIT', f2:'F2=GY19Cal', hpadj:'HPADJ', ldxblabel:'LDXB' },
      es: { confirm:'¿Listo para entrar al modo Loadbox?', enter:'Entrar', exit:'SALIR', f2:'F2=GY19Cal', hpadj:'HPADJ', ldxblabel:'LDXB' }
    };
    const tr = (k)=> (window.currentLang === 'es' ? L.es[k] : L.en[k]);

    // Estado
    const S = { nhp:0, eng:0, hpadj:0, gfault:-10 };
    let LB_ACTIVE = false; // sólo interceptamos F4/F5 cuando estamos en LOAD BOX

    // Hooks: al abrir LOAD BOX, ir directo a modo
    if(typeof window.renderLeaf === 'function'){
      const _renderLeaf = window.renderLeaf;
      window.renderLeaf = function(id){
        if(id === 'loadbox'){ renderMode(); return; }
        return _renderLeaf.apply(this, arguments);
      };
    }
    if(typeof window.renderByName === 'function'){
      const _renderByName = window.renderByName;
      window.renderByName = function(name){
        _renderByName.apply(this, arguments);
        if(name === 'leaf-loadbox'){ renderMode(); }
      };
    }

    // Eventos globales (captura) — sólo actuamos si LB_ACTIVE
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);

    function onClick(e){
      if(!LB_ACTIVE) return;
      const btn = e.target.closest && e.target.closest('button');
      const key = btn && btn.dataset ? btn.dataset.key : undefined;

      if(window.currentScreen === 'lb-mode'){
        if(key === 'F4' || key === 'F5'){
          e.preventDefault(); e.stopImmediatePropagation();
          exitAndBackOne();   // ← un solo paso atrás
          return;
        }
      }

      if(window.currentScreen === 'lb-confirm'){
        if(key === 'F2'){ e.preventDefault(); e.stopImmediatePropagation(); renderMode(); return; }
        if(key === 'F5'){ e.preventDefault(); e.stopImmediatePropagation(); softGoBack(); exitMode(); return; }
      }
    }

    function onKey(e){
      if(!LB_ACTIVE) return;

      if(window.currentScreen === 'lb-mode'){
        if(e.key==='+' || e.key==='='){ e.preventDefault(); step(+1); return; }
        if(e.key==='-' || e.key==='_'){ e.preventDefault(); step(-1); return; }
        if(e.key==='F4' || e.key==='F5'){
          e.preventDefault();
          exitAndBackOne();   // ← un solo paso atrás
          return;
        }
      } else if(window.currentScreen === 'lb-confirm'){
        if(e.key==='Enter' || e.key==='F2'){ e.preventDefault(); renderMode(); return; }
        if(e.key==='Escape' || e.key==='F5'){ e.preventDefault(); softGoBack(); exitMode(); return; }
      }
    }

    // Avance conjunto; GFAULT en [-10,30]
    function step(sign){
      S.nhp   = clamp(S.nhp   + 24      * sign, 0, 2400);
      S.eng   = clamp(S.eng   + 19.306  * sign, 0, 1930.6);
      S.hpadj = clamp(S.hpadj + 1       * sign, 0, 100);
      S.gfault = clamp(S.gfault + (sign>0?1:-1), -10, 30);

      updateUI();
      const gf = document.getElementById('lb_gfault');
      if(gf) gf.textContent = S.gfault.toFixed(0);
    }

    // ---------- Render opcional de confirmación ----------
    function renderConfirm(){
      stopSpinnerSafe();
      LB_ACTIVE = true;
      line1.textContent = tr('confirm');
      menuRow.innerHTML = '';
      for(let i=1;i<=5;i++){
        const col = div('menu-col'); col.style.gridColumn = `${i}/${i+1}`;
        const top = div('top','');
        const bottom = div('bottom', i===2 ? tr('enter') : (i===5 ? tr('exit') : ''));
        col.append(top, bottom); menuRow.appendChild(col);
      }
      window.currentScreen = 'lb-confirm';
    }

    // ---------- Render: Modo LOAD BOX ----------
    function renderMode(){
      stopSpinnerSafe();
      LB_ACTIVE = true;

      const row = menuRow;
      line1.innerHTML = '';
      row.innerHTML  = '';

      // Fila 1 (1-4): F1 / NHP / ENG
      const r1 = document.createElement('div');
      r1.className = 'row';
      r1.style.gridColumn = '1 / 5';
      r1.style.display = 'grid';
      r1.style.gridTemplateColumns = '1fr auto 1fr';
      r1.style.alignItems = 'baseline';
      r1.style.columnGap = '2ch';

      const r1Left = document.createElement('span');
      r1Left.textContent = 'F1=ManHP On';
      r1Left.style.justifySelf = 'start';

      const r1Center = document.createElement('span');
      r1Center.innerHTML = 'NHP = <span id="lb_nhp" style="display:inline-block;min-width:5ch;text-align:right">0</span>';
      r1Center.style.justifySelf = 'center';

      const r1Right = document.createElement('span');
      r1Right.innerHTML = 'ENG = <span id="lb_eng" style="display:inline-block;min-width:6ch;text-align:right">0.0</span>';
      r1Right.style.justifySelf = 'end';

      r1.append(r1Left, r1Center, r1Right);
      row.appendChild(r1);

      // Col 5 (arriba): LDXB
      const c5Top = document.createElement('div');
      c5Top.className = 'row';
      c5Top.style.gridColumn = '5 / 6';
      c5Top.style.justifySelf = 'center';
      c5Top.textContent = tr('ldxblabel');
      row.appendChild(c5Top);

      // Fila 2 (1-4): F2 / HPADJ / GFAULT
      const r2 = document.createElement('div');
      r2.className = 'row';
      r2.style.gridColumn = '1 / 5';
      r2.style.display = 'grid';
      r2.style.gridTemplateColumns = '1fr auto 1fr';
      r2.style.alignItems = 'baseline';
      r2.style.columnGap = '2ch';

      const r2Left = document.createElement('span');
      r2Left.textContent = `${tr('f2')}`;
      r2Left.style.justifySelf = 'start';

      const r2Center = document.createElement('span');
      r2Center.innerHTML = `${tr('hpadj')}= <span id="lb_hpadj" style="display:inline-block;min-width:3ch;text-align:right">0</span>`;
      r2Center.style.justifySelf = 'center';

      const r2Right = document.createElement('span');
      r2Right.innerHTML = 'GFAULT = <span id="lb_gfault" style="display:inline-block;min-width:3ch;text-align:right">0</span>';
      r2Right.style.justifySelf = 'end';

      r2.append(r2Left, r2Center, r2Right);
      row.appendChild(r2);

      // Col 5 (abajo): EXIT/SALIR (sobre F5)
      const c5Bot = document.createElement('div');
      c5Bot.className = 'row';
      c5Bot.style.gridColumn = '5 / 6';
      c5Bot.style.justifySelf = 'center';
      c5Bot.textContent = tr('exit');
      c5Bot.addEventListener('click', ()=>{ exitAndBackOne(); });
      row.appendChild(c5Bot);

      window.currentScreen = 'lb-mode';
      updateUI();

      // GFAULT arranca en -10
      S.gfault = -10;
      const gf0 = document.getElementById('lb_gfault');
      if(gf0) gf0.textContent = S.gfault.toFixed(0);
    }

    // ----- Salir de LOAD BOX y volver UN paso atrás -----
    function exitAndBackOne(){
      // Dejar de interceptar eventos antes de soltar el "back"
      const wasActive = LB_ACTIVE;
      exitMode();
      // Volver exactamente una pantalla
      if(typeof window.goBack === 'function'){
        try{ window.goBack(); }catch(_){}
      }
      // Importante: no reactivar LB_ACTIVE aquí; dejamos que la app tome control
      // para que en INICIO funcionen F4 y F5 normalmente.
      if(wasActive){
        // Nada más: permitir que los controladores originales manejen F4/F5.
      }
    }

    function softGoBack(){
      if(typeof window.goBack === 'function'){
        try{ window.goBack(); }catch(_){}
      }
    }

    function exitMode(){
      LB_ACTIVE = false;
      stopSpinnerSafe();
      // Neutralizamos el marcador de pantalla LB para evitar manejos residuales
      if(window.currentScreen === 'lb-mode' || window.currentScreen === 'lb-confirm'){
        window.currentScreen = null;
      }
    }

    // ---------- Utils ----------
    function setText(id, txt){ const el = document.getElementById(id); if(el) el.textContent = txt; }
    function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }
    function div(cls, text){ const e = document.createElement('div'); e.className = cls; if(text!=null) e.textContent = text; return e; }
    function stopSpinnerSafe(){ try{ if(window.spinTimer){ clearInterval(window.spinTimer); window.spinTimer=null; } }catch(_){} }
    function updateUI(){
      setText('lb_nhp',   clamp(S.nhp, 0, 2400).toFixed(0));
      setText('lb_eng',   clamp(S.eng, 0, 1930.6).toFixed(1));
      setText('lb_hpadj', clamp(S.hpadj, 0, 100).toFixed(0));
    }
  }
})();
// Simulator By Hernán Gonzélez - 2025