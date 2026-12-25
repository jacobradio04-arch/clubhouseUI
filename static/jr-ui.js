/* JACOBRADIO UI v2 — toasts, modals, loading, safe actions.
   Replaces native alert/confirm/prompt. No deps, no network.
   API: JR.ui.toast(msg, opts) JR.ui.confirm(opts) JR.ui.prompt(opts)
        JR.ui.action(btn, fn, {ok, errText}) JR.ui.loading(on) JR.ui.ok/err/warn */
(function(){
'use strict';
var JR = window.JRFeatures = window.JRFeatures || {};
var ui = JR.ui = {};
var ICONS = {ok:'✅', err:'⛔', warn:'⚠️', info:'ℹ️', gold:'📻'};

ui.applyTheme = function(){
  document.documentElement.classList.add('jr-theme');
  document.body.classList.add('jr-theme');
};

/* ---------- toasts ---------- */
function toastBox(){
  var b = document.getElementById('jr-toasts');
  if(!b){ b=document.createElement('div'); b.id='jr-toasts'; b.setAttribute('aria-live','polite');
    document.body.appendChild(b); }
  return b;
}
ui.toast = function(message, opts){
  opts = opts || {};
  var type = opts.type || 'info';
  var el = document.createElement('div');
  el.className = 'jr-toast jr-toast--' + type; el.setAttribute('role', type==='err'?'alert':'status');
  var icon = document.createElement('span'); icon.textContent = opts.icon || ICONS[type] || ICONS.info;
  var body = document.createElement('div');
  if(opts.title){ var t=document.createElement('b'); t.textContent=opts.title; body.appendChild(t); }
  var s=document.createElement('span'); s.textContent=message; body.appendChild(s);
  var x=document.createElement('button'); x.type='button'; x.className='jr-x'; x.textContent='✕';
  x.setAttribute('aria-label','بستن اعلان');
  el.append(icon, body, x);
  var box = toastBox();
  while(box.children.length >= 4) box.firstChild.remove();
  box.appendChild(el);
  var dead=false;
  var kill = function(){ if(dead||!el.isConnected) return; dead=true;
    el.classList.add('out'); setTimeout(function(){ el.remove(); },200); };
  x.onclick = kill; el.onclick = kill;
  setTimeout(kill, opts.ms || (type==='err' ? 7000 : 4200));
  return kill;
};
ui.ok   = function(m,o){ return ui.toast(m, Object.assign({type:'ok'}, o||{})); };
ui.err  = function(m,o){ return ui.toast(m, Object.assign({type:'err'}, o||{})); };
ui.warn = function(m,o){ return ui.toast(m, Object.assign({type:'warn'}, o||{})); };

/* ---------- top loading bar ---------- */
var loadEl=null, loadTimer=null;
ui.loading = function(on, pct){
  if(!loadEl){ loadEl=document.createElement('div'); loadEl.className='jr-loadbar'; document.body.appendChild(loadEl); }
  if(on){
    clearTimeout(loadTimer);
    loadEl.style.opacity='1'; loadEl.style.width=(pct!=null?pct:70)+'%';
  } else {
    loadEl.style.width='100%';
    loadTimer=setTimeout(function(){ loadEl.style.opacity='0'; loadEl.style.width='0'; }, 260);
  }
};

/* ---------- modal (Promise-based, Esc/backdrop = cancel value) ---------- */
function modalPromise(setup, cancelVal){
  return new Promise(function(resolve){
    var back=document.createElement('div'); back.className='jr-backdrop';
    var box=document.createElement('div'); box.className='jr-modal';
    box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true');
    back.appendChild(box); document.body.appendChild(back);
    var prevFocus=document.activeElement, done=false;
    function finish(v){
      if(done) return; done=true;
      document.removeEventListener('keydown', onKey, true);
      back.remove();
      if(prevFocus && prevFocus.focus) prevFocus.focus();
      resolve(v);
    }
    function onKey(e){
      if(e.key==='Escape'){ e.stopPropagation(); finish(cancelVal); }
      if(e.key==='Tab'){
        var f=box.querySelectorAll('button,input,select,textarea,[tabindex]');
        if(!f.length) return;
        var first=f[0], last=f[f.length-1];
        if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('mousedown', function(e){ if(e.target===back) finish(cancelVal); });
    setup(box, finish);
    var first=box.querySelector('input,textarea') || box.querySelector('.jr-btn--gold') || box.querySelector('button');
    if(first) first.focus();
  });
}
function shell(box, o){
  if(o.icon){ var i=document.createElement('div');
    i.className='jr-icon jr-icon--'+(o.iconType||'warn'); i.textContent=o.icon; box.appendChild(i); }
  if(o.title){ var h=document.createElement('h3'); h.textContent=o.title; box.appendChild(h); }
  if(o.text){ var p=document.createElement('p'); p.textContent=o.text; box.appendChild(p); }
}
function btn(label, cls){
  var b=document.createElement('button'); b.type='button'; b.className='jr-btn '+cls; b.textContent=label; return b;
}

/* confirm → true/false. opts {title,text,okText,cancelText,danger,icon} */
ui.confirm = function(opts){
  opts = Object.assign({okText:'تأیید', cancelText:'انصراف'}, opts||{});
  return modalPromise(function(box, finish){
    shell(box,{title:opts.title||'مطمئنی؟', text:opts.text||'',
      icon:opts.icon||(opts.danger?'⛔':'❓'), iconType:opts.danger?'danger':'warn'});
    var row=document.createElement('div'); row.className='jr-actions';
    var cancel=btn(opts.cancelText,'jr-btn--ghost');
    var ok=btn(opts.okText, opts.danger?'jr-btn--danger':'jr-btn--gold');
    cancel.onclick=function(){ finish(false); };
    ok.onclick=function(){ finish(true); };
    row.append(cancel, ok); box.appendChild(row);
  }, false);
};

/* prompt → string|null. opts {title,text,label,placeholder,value,required,okText} */
ui.prompt = function(opts){
  opts = opts||{};
  return modalPromise(function(box, finish){
    shell(box,{title:opts.title||'', text:opts.text||'', icon:opts.icon||'✏️', iconType:'ok'});
    if(opts.label){ var l=document.createElement('label'); l.className='jr-label'; l.textContent=opts.label; box.appendChild(l); }
    var inp=document.createElement('input'); inp.type='text'; inp.className='jr-field';
    inp.placeholder=opts.placeholder||''; inp.value=opts.value||'';
    inp.setAttribute('inputmode', opts.inputmode||'text'); box.appendChild(inp);
    var row=document.createElement('div'); row.className='jr-actions';
    var cancel=btn('انصراف','jr-btn--ghost');
    var ok=btn(opts.okText||'ثبت','jr-btn--gold');
    var submit=function(){ var v=inp.value.trim();
      if(opts.required && !v){ inp.focus(); inp.style.borderColor='var(--jr-red)'; return; }
      finish(v||null); };
    cancel.onclick=function(){ finish(null); };
    ok.onclick=submit;
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); submit(); } });
    row.append(cancel, ok); box.appendChild(row);
  }, null);
};

/* ---------- safe action on a button ---------- */
ui.action = async function(el, fn, opts){
  opts = opts||{};
  if(el && el.disabled) return;
  var old=null;
  if(el){ old=el.innerHTML; el.disabled=true; el.innerHTML='';
    var sp=document.createElement('span'); sp.className='jr-spin'; el.appendChild(sp);
    if(opts.busyText){ var tx=document.createElement('span'); tx.textContent=opts.busyText; el.appendChild(tx); } }
  ui.loading(true);
  try{
    var r = await fn();
    if(opts.ok) ui.ok(opts.ok);
    return r;
  }catch(e){
    var msg = opts.errText || (e && e.message) || 'خطایی رخ داد';
    if(/throttle_wave/.test(msg)) msg = JR.busyMessage || 'سرور شلوغ است؛ چند لحظه دیگر تلاش کن.';
    ui.err(msg, {title: opts.errTitle||'انجام نشد'});
    throw e;
  }finally{
    ui.loading(false);
    if(el){ el.disabled=false; el.innerHTML=old; }
  }
};
ui.skeleton = function(w,h){ var d=document.createElement('div'); d.className='jr-skel';
  if(w) d.style.width=w; if(h) d.style.height=h; return d; };

ui.applyTheme();
})();
