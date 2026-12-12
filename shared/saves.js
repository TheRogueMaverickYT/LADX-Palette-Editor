/* LADX Toolkit save files, v1.
   One copy of this script is inlined into each page (home, editor, tracker) so every page
   still works when saved to disk on its own. Edit this file, then run tools/sync-saves.py.
   Storage: IndexedDB "ladx-toolkit" (falls back to localStorage "ladx-toolkit.saves").
   Shape: {v:1, active:"1"|"2"|"3"|null, files:{ "1":{name,created,updated,editor,tracker} }}
   Exported file (.ladxsav): {format:"LADX Toolkit save file", v:1, name, created, updated, exported, editor, tracker} */
window.LXS=(()=>{
  const LS='ladx-toolkit.saves',DBN='ladx-toolkit',ST='kv',SLOTS=['1','2','3'],NAMEMAX=12,FORMAT='LADX Toolkit save file';
  let st={v:1,active:null,files:{}},bound=null,idb=null,ch=null,chain=Promise.resolve();
  const subs=[],pend={},timers={};
  const blank=()=>({v:1,active:null,files:{}});
  const emit=(type)=>subs.forEach(f=>{try{f(type)}catch(e){console.error(e)}});
  function openDB(){return new Promise(res=>{try{const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}})}
  function idbGet(){return new Promise(res=>{try{const q=idb.transaction(ST).objectStore(ST).get('saves');q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)}catch(e){res(null)}})}
  function idbPut(v){return new Promise(res=>{try{const t=idb.transaction(ST,'readwrite');t.objectStore(ST).put(v,'saves');t.oncomplete=()=>res(true);t.onerror=()=>res(false);t.onabort=()=>res(false)}catch(e){res(false)}})}
  async function read(){let v=null;if(idb)v=await idbGet();if(!v){try{v=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){}}return v&&v.v===1&&v.files?v:blank()}
  async function write(v){let ok=false;if(idb)ok=await idbPut(v);if(!ok){try{localStorage.setItem(LS,JSON.stringify(v));ok=true}catch(e){}}try{ch&&ch.postMessage('changed')}catch(e){}return ok}
  /* every change re-reads storage first so two open pages never overwrite each other's sections */
  function mutate(fn){chain=chain.then(async()=>{const v=await read();const r=fn(v);const ok=await write(v);st=v;if(!ok)emit('error');return r});return chain}
  const legacy=()=>{const g=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};return{editor:g('ladx-pal-autosave'),tracker:g('koholint100.v1')}};
  const cleanName=v=>{const n=String(v||'').replace(/[\u0000-\u001f]/g,'').trim();return Array.from(n).slice(0,NAMEMAX).join('').trim()||'Link'};
  const ready=(async()=>{
    idb=await openDB();st=await read();bound=st.active&&st.files[st.active]?st.active:null;
    try{ch=new BroadcastChannel('ladx-toolkit-saves');ch.onmessage=async()=>{const prev=bound&&st.files[bound]&&st.files[bound].updated;st=await read();emit('external');void prev}}catch(e){}
    return true})();
  function flush(sec){const data=pend[sec];delete pend[sec];const id=bound;if(!id)return Promise.resolve();
    return mutate(v=>{const f=v.files[id];if(!f)return;f[sec]=data;f.updated=Date.now()}).then(()=>emit('saved'))}
  const api={
    SLOTS,NAMEMAX,ready,
    files:()=>st.files,
    file:id=>st.files[id]||null,
    activeId:()=>bound,
    active:()=>bound?st.files[bound]||null:null,
    get:sec=>{if(sec in pend)return pend[sec];const f=api.active();return f?f[sec]??null:null},
    put(sec,data){if(!bound)return false;pend[sec]=data;clearTimeout(timers[sec]);timers[sec]=setTimeout(()=>flush(sec),350);return true},
    flushAll(){return Promise.all(Object.keys(pend).map(s=>{clearTimeout(timers[s]);return flush(s)}))},
    async select(id){await api.flushAll();await mutate(v=>{if(v.files[id])v.active=id});bound=st.files[id]?id:null;emit('switch')},
    async create(id,name,useLegacy){const L=useLegacy?legacy():{};await mutate(v=>{const t=Date.now();v.files[id]={name:cleanName(name),created:t,updated:t,editor:L.editor||null,tracker:L.tracker||null};v.active=id});bound=id;emit('switch')},
    async rename(id,name){await mutate(v=>{if(v.files[id]){v.files[id].name=cleanName(name);v.files[id].updated=Date.now()}});emit('saved')},
    async erase(id){await api.flushAll();await mutate(v=>{delete v.files[id];if(v.active===id)v.active=null});if(bound===id)bound=null;emit('switch')},
    async copy(from,to){await api.flushAll();await mutate(v=>{const f=v.files[from];if(f)v.files[to]=JSON.parse(JSON.stringify(Object.assign({},f,{updated:Date.now()})))});emit('saved')},
    hasLegacy(){const L=legacy();return !!(L.editor&&L.editor.edits&&(Object.keys(L.editor.edits).length||(L.editor.gfx||[]).length||Object.keys(L.editor.text||{}).length))||!!(L.tracker&&L.tracker.done&&Object.keys(L.tracker.done).length)},
    exportText(id){const f=st.files[id];if(!f)return null;return JSON.stringify({format:FORMAT,v:1,name:f.name,created:f.created,updated:f.updated,exported:Date.now(),editor:f.editor||null,tracker:f.tracker||null})},
    async exportFile(id){await api.flushAll();const t=api.exportText(id);if(!t)return false;const f=st.files[id];
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=`${(f.name||'FILE').replace(/[^A-Za-z0-9 _-]/g,'_')||'FILE'}-file${id}.ladxsav`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);return true},
    parse(text){let j;try{j=JSON.parse(text)}catch(e){return null}if(!j||j.format!==FORMAT||j.v!==1)return null;return j},
    async importText(text,id){const j=api.parse(text);if(!j)return false;await api.flushAll();
      await mutate(v=>{v.files[id]={name:cleanName(j.name),created:j.created||Date.now(),updated:Date.now(),editor:j.editor||null,tracker:j.tracker||null};v.active=id});bound=id;emit('switch');return true},
    firstEmpty:()=>SLOTS.find(s=>!st.files[s])||null,
    on(f){subs.push(f)},
    /* summaries for slot cards */
    stats(f){const d=(f&&f.tracker&&f.tracker.done)||{},e=(f&&f.editor)||{};const n=p=>Object.keys(d).filter(k=>k.startsWith(p)).length;
      return{hearts:3+n('hc')+Math.floor(n('hp')/4),pieces:n('hp')%4,instruments:Array.from({length:8},(_,i)=>!!d['in'+(i+1)]),shells:n('sh'),
        pct:f&&f.tracker&&typeof f.tracker.pct==='number'?f.tracker.pct:0,
        palettes:Object.keys(e.edits||{}).length,gfx:(()=>{const t=new Set();for(const [o,h] of (e.gfx||[]))for(let k=0;k<h.length/2;k++)t.add((o+k)>>4);return t.size})(),dialogs:Object.keys(e.text||{}).length}},
    /* compact picker used inside the editor and tracker */
    mountChip(host){
      if(!document.getElementById('lxs-css')){const s=document.createElement('style');s.id='lxs-css';s.textContent=`
.lxs-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 10px;border-radius:8px;border:2px solid #f6efd6;background:#1d3a6e;color:#f6efd6;font:600 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.lxs-chip b{font-family:"Pixelify Sans",ui-monospace,monospace;font-weight:500;font-size:15px;max-width:12ch;overflow:hidden;text-overflow:ellipsis}
.lxs-dlg{border:3px solid #1d3a6e;border-radius:12px;padding:18px;max-width:min(480px,94vw);width:100%;background:#fffaf0;color:#1d2433;font:15px/1.45 system-ui,sans-serif}
.lxs-dlg::backdrop{background:#0009}
.lxs-dlg h2{margin:0 0 4px;font:700 24px "Pixelify Sans",ui-monospace,monospace}
.lxs-dlg p{margin:4px 0 10px;color:#5b6170;font-size:14px}
.lxs-slot{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px;border:2px solid #d9cda8;border-radius:10px;margin:8px 0;background:#fff}
.lxs-slot.on{border-color:#d8392b;box-shadow:0 0 0 2px #d8392b33}
.lxs-n{font:700 22px "Pixelify Sans",ui-monospace,monospace;color:#1d3a6e}
.lxs-nm{font:700 18px "Pixelify Sans",ui-monospace,monospace}
.lxs-s{font-size:13px;color:#5b6170}
.lxs-dlg button,.lxs-dlg label.lxs-b{min-height:38px;padding:5px 12px;border-radius:7px;border:2px solid #1d2433;background:#fff;color:#1d2433;font:700 14px system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center}
.lxs-dlg button.lxs-go{background:#d8392b;border-color:#d8392b;color:#fff}
.lxs-dlg input[type=text]{width:13ch;font:16px "Pixelify Sans",ui-monospace,monospace;padding:6px 8px;border:2px solid #1d2433;border-radius:7px;}
.lxs-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}
.lxs-msg{min-height:1.3em;font-size:13px;color:#5b6170;margin-top:8px}`;document.head.appendChild(s)}
      const chip=document.createElement('button');chip.type='button';chip.className='lxs-chip';host.appendChild(chip);
      const dlg=document.createElement('dialog');dlg.className='lxs-dlg';document.body.appendChild(dlg);
      const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const paint=()=>{const f=api.active();chip.innerHTML=f?`Save file ${bound} · <b>${esc(f.name)}</b>`:'Choose a save file';chip.title=f?'Switch, export or import save files':'Your progress is not being kept in a save file'};
      const body=(msg)=>{const fs=st.files;dlg.innerHTML=`<h2>Save files</h2><p>Each save file keeps your editor changes and tracker progress together, in this browser. Export one to keep a copy or to use it with pages saved on your computer.</p>`+
        SLOTS.map(id=>{const f=fs[id];if(!f)return `<div class="lxs-slot"><span class="lxs-n">${id}</span><span class="lxs-s">Empty</span><span><input type="text" maxlength="${NAMEMAX}" placeholder="Your name" data-nm="${id}" aria-label="Name for save file ${id}"> <button class="lxs-go" data-new="${id}">New</button></span></div>`;
          const s=api.stats(f);return `<div class="lxs-slot${bound===id?' on':''}"><span class="lxs-n">${id}</span><span><span class="lxs-nm">${esc(f.name)}</span><br><span class="lxs-s">${s.pct}% complete · ${s.palettes} palettes, ${s.dialogs} dialogs edited</span></span><span>${bound===id?'<span class="lxs-s">In use</span>':`<button class="lxs-go" data-use="${id}">Use</button>`} <button data-exp="${id}">Export</button></span></div>`}).join('')+
        `<div class="lxs-row"><label class="lxs-b">Import save file…<input type="file" accept=".ladxsav,.json,application/json" hidden></label>${location.protocol.startsWith('http')?'<a href="../" style="color:inherit;font-size:14px">Copy or erase on the home page</a>':''}<span style="flex:1"></span><button data-close>Close</button></div><div class="lxs-msg" role="status">${esc(msg||'')}</div>`};
      chip.onclick=()=>{body();dlg.showModal()};
      dlg.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
        if(b.dataset.close!==undefined){dlg.close();return}
        if(b.dataset.use){await api.select(b.dataset.use);body('Switched to save file '+b.dataset.use+'.')}
        else if(b.dataset.new){const id=b.dataset.new,nm=dlg.querySelector(`[data-nm="${id}"]`).value;const useL=!Object.keys(st.files).length&&api.hasLegacy();await api.create(id,nm,useL);body(useL?'Created. Your progress from before save files was moved into it.':'Created save file '+id+'.')}
        else if(b.dataset.exp){await api.exportFile(b.dataset.exp);body('Exported save file '+b.dataset.exp+'.')}});
      dlg.addEventListener('change',async e=>{const inp=e.target;if(inp.type!=='file'||!inp.files[0])return;const t=await inp.files[0].text();inp.value='';
        const id=api.firstEmpty();if(!id){body('All three save files are in use. Erase one on the home page first.');return}
        const ok=await api.importText(t,id);body(ok?`Imported into save file ${id}.`:'That file isn’t an LADX Toolkit save file.')});
      api.on(()=>{paint();if(dlg.open)body()});ready.then(paint);paint();
      return{open(){body();dlg.showModal()}}}
  };
  addEventListener('pagehide',()=>{api.flushAll()});
  return api;
})();
