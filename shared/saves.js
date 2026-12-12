/* The Colour Cartridge — save files, v2.
   One copy of this script is inlined into every page so each page still works when saved to disk
   on its own. Edit this file, then run: python3 tools/sync-saves.py

   A save file is the player's profile for the whole site. Each game keeps its own sections inside it.
   Storage: IndexedDB "colour-cartridge" (falls back to localStorage "colour-cartridge.saves").
   Shape:   {v:2, active:"1"|"2"|"3"|null, files:{"1":{name, created, updated, games:{ladx:{editor, tracker}}}}}
   Export:  .ccsave = {format:"The Colour Cartridge save file", v:2, name, created, updated, exported, games}

   Older data is converted on load and never deleted:
   - v1 store "ladx-toolkit" (IndexedDB or localStorage) -> games.ladx
   - v1 exports (.ladxsav, format "LADX Toolkit save file") -> games.ladx on import
   - pre-save-file keys "ladx-pal-autosave" / "koholint100.v1" -> games.ladx of the first file created

   Pages say which game they belong to with <html data-cc-game="ladx">, and where the site root is
   with data-cc-root="../../". get(section)/put(section) then read and write that game's section. */
window.CC=(()=>{
  const LS='colour-cartridge.saves',DBN='colour-cartridge',ST='kv',SLOTS=['1','2','3'],NAMEMAX=12;
  const FORMAT='The Colour Cartridge save file',EXT='.ccsave';
  const OLD={LS:'ladx-toolkit.saves',DBN:'ladx-toolkit',FORMAT:'LADX Toolkit save file'};
  const root=document.documentElement,GAME=root.dataset.ccGame||null,ROOT=root.dataset.ccRoot||'./';
  /* ---- per-game knowledge used for save-file cards ---- */
  const GAMES={
    ladx:{title:'Link’s Awakening DX',short:'LADX',
      summary(g){const d=(g&&g.tracker&&g.tracker.done)||{},e=(g&&g.editor)||{};const n=p=>Object.keys(d).filter(k=>k.startsWith(p)).length;
        const tiles=new Set();for(const [o,h] of (e.gfx||[]))for(let k=0;k<h.length/2;k++)tiles.add((o+k)>>4);
        return{hearts:3+n('hc')+Math.floor(n('hp')/4),pieces:n('hp')%4,instruments:Array.from({length:8},(_,i)=>!!d['in'+(i+1)]),shells:n('sh'),
          pct:g&&g.tracker&&typeof g.tracker.pct==='number'?g.tracker.pct:0,
          palettes:Object.keys(e.edits||{}).length,gfx:tiles.size,dialogs:Object.keys(e.text||{}).length}},
      started(g){const s=this.summary(g);return !!(s.pct||s.palettes||s.gfx||s.dialogs)}}
  };
  let st={v:2,active:null,files:{}},bound=null,idb=null,ch=null,chain=Promise.resolve();
  const subs=[],pend={},timers={};
  const blank=()=>({v:2,active:null,files:{}});
  const emit=t=>subs.forEach(f=>{try{f(t)}catch(e){console.error(e)}});
  const clone=o=>JSON.parse(JSON.stringify(o));
  function openDB(name){return new Promise(res=>{try{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}})}
  function idbGet(db){return new Promise(res=>{try{const q=db.transaction(ST).objectStore(ST).get('saves');q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)}catch(e){res(null)}})}
  function idbPut(v){return new Promise(res=>{try{const t=idb.transaction(ST,'readwrite');t.objectStore(ST).put(v,'saves');t.oncomplete=()=>res(true);t.onerror=()=>res(false);t.onabort=()=>res(false)}catch(e){res(false)}})}
  const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  async function read(){let v=null;if(idb)v=await idbGet(idb);if(!v)v=lsGet(LS);return v&&v.v===2&&v.files?v:null}
  async function write(v){let ok=false;if(idb)ok=await idbPut(v);if(!ok){try{localStorage.setItem(LS,JSON.stringify(v));ok=true}catch(e){}}try{ch&&ch.postMessage('changed')}catch(e){}return ok}
  /* every change re-reads storage first, so two open pages never overwrite each other's sections */
  function mutate(fn){chain=chain.then(async()=>{const v=(await read())||blank();const r=fn(v);const ok=await write(v);st=v;if(!ok)emit('error');return r});return chain}
  const fromV1File=f=>({name:f.name,created:f.created,updated:f.updated,games:{ladx:{editor:f.editor||null,tracker:f.tracker||null}}});
  async function migrateV1(){
    let old=null;const odb=await openDB(OLD.DBN);if(odb){old=await idbGet(odb);try{odb.close()}catch(e){}}
    if(!old)old=lsGet(OLD.LS);
    if(!old||old.v!==1||!old.files||!Object.keys(old.files).length)return null;
    const v=blank();v.active=old.active||null;for(const [id,f] of Object.entries(old.files))v.files[id]=fromV1File(f);return v}
  const legacy=()=>({editor:lsGet('ladx-pal-autosave'),tracker:lsGet('koholint100.v1')});
  const cleanName=x=>{const n=String(x||'').replace(/[\u0000-\u001f]/g,'').trim();return Array.from(n).slice(0,NAMEMAX).join('').trim()||'Link'};
  const ready=(async()=>{
    idb=await openDB(DBN);let v=await read();
    if(!v){const m=await migrateV1();if(m){await write(m);v=m}}
    st=v||blank();bound=st.active&&st.files[st.active]?st.active:null;
    try{ch=new BroadcastChannel('colour-cartridge-saves');ch.onmessage=async()=>{st=(await read())||blank();emit('external')}}catch(e){}
    return true})();
  function flush(key){const data=pend[key];delete pend[key];const id=bound;if(!id)return Promise.resolve();const [game,sec]=key.split('/');
    return mutate(v=>{const f=v.files[id];if(!f)return;f.games=f.games||{};f.games[game]=f.games[game]||{};f.games[game][sec]=data;f.updated=Date.now()}).then(()=>emit('saved'))}
  const api={
    SLOTS,NAMEMAX,EXT,GAMES,GAME,ROOT,ready,
    files:()=>st.files,
    file:id=>st.files[id]||null,
    activeId:()=>bound,
    active:()=>bound?st.files[bound]||null:null,
    /* this page's game section */
    get(sec,game=GAME){const k=game+'/'+sec;if(k in pend)return pend[k];const f=api.active();return f&&f.games&&f.games[game]?f.games[game][sec]??null:null},
    put(sec,data,game=GAME){if(!bound||!game)return false;const k=game+'/'+sec;pend[k]=data;clearTimeout(timers[k]);timers[k]=setTimeout(()=>flush(k),350);return true},
    flushAll(){return Promise.all(Object.keys(pend).map(k=>{clearTimeout(timers[k]);return flush(k)}))},
    async select(id){await api.flushAll();await mutate(v=>{if(v.files[id])v.active=id});bound=st.files[id]?id:null;emit('switch')},
    async create(id,name,useLegacy){const L=useLegacy?legacy():{};await mutate(v=>{const t=Date.now();v.files[id]={name:cleanName(name),created:t,updated:t,games:useLegacy?{ladx:{editor:L.editor||null,tracker:L.tracker||null}}:{}};v.active=id});bound=id;emit('switch')},
    async rename(id,name){await mutate(v=>{if(v.files[id]){v.files[id].name=cleanName(name);v.files[id].updated=Date.now()}});emit('saved')},
    async erase(id){await api.flushAll();await mutate(v=>{delete v.files[id];if(v.active===id)v.active=null});if(bound===id)bound=null;emit('switch')},
    async copy(from,to){await api.flushAll();await mutate(v=>{const f=v.files[from];if(f)v.files[to]=clone(Object.assign({},f,{updated:Date.now()}))});emit('saved')},
    hasLegacy(){const L=legacy();return !!(L.editor&&L.editor.edits&&(Object.keys(L.editor.edits).length||(L.editor.gfx||[]).length||Object.keys(L.editor.text||{}).length))||!!(L.tracker&&L.tracker.done&&Object.keys(L.tracker.done).length)},
    exportText(id){const f=st.files[id];if(!f)return null;return JSON.stringify({format:FORMAT,v:2,name:f.name,created:f.created,updated:f.updated,exported:Date.now(),games:f.games||{}})},
    async exportFile(id){await api.flushAll();const t=api.exportText(id);if(!t)return false;const f=st.files[id];
      const safe=Array.from(f.name||'File').map(c=>/[\p{L}\p{N} _-]/u.test(c)?c:'_').join('').trim()||'File';
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=`${safe} (file ${id})${EXT}`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);return true},
    /* accepts .ccsave and older .ladxsav files; returns a v2 file record or null */
    parse(text){let j;try{j=JSON.parse(text)}catch(e){return null}if(!j)return null;
      if(j.format===FORMAT&&j.v===2&&j.games&&typeof j.games==='object')return{name:j.name,created:j.created,updated:j.updated,games:j.games};
      if(j.format===OLD.FORMAT&&j.v===1)return fromV1File(j);
      return null},
    async importText(text,id){const f=api.parse(text);if(!f)return false;await api.flushAll();
      await mutate(v=>{v.files[id]={name:cleanName(f.name),created:f.created||Date.now(),updated:Date.now(),games:clone(f.games||{})};v.active=id});bound=id;emit('switch');return true},
    firstEmpty:()=>SLOTS.find(s=>!st.files[s])||null,
    on(f){subs.push(f)},
    summary(f,game){const G=GAMES[game];return G?G.summary(f&&f.games&&f.games[game]):null},
    /* compact picker for tool pages */
    mountChip(host){
      if(!document.getElementById('cc-css')){const s=document.createElement('style');s.id='cc-css';s.textContent=`
.cc-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 10px;border-radius:8px;border:2px solid #f6efd6;background:#1d3a6e;color:#f6efd6;font:600 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.cc-chip b{font-family:"Pixelify Sans",ui-monospace,monospace;font-weight:500;font-size:15px;max-width:12ch;overflow:hidden;text-overflow:ellipsis}
.cc-dlg{border:3px solid #1d3a6e;border-radius:12px;padding:18px;max-width:min(500px,94vw);width:100%;background:#fffaf0;color:#1d2433;font:15px/1.45 system-ui,sans-serif}
.cc-dlg::backdrop{background:#0009}
.cc-dlg h2{margin:0 0 4px;font:700 24px "Pixelify Sans",ui-monospace,monospace}
.cc-dlg p{margin:4px 0 10px;color:#5b6170;font-size:14px}
.cc-slot{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px;border:2px solid #d9cda8;border-radius:10px;margin:8px 0;background:#fff}
.cc-slot.on{border-color:#d8392b;box-shadow:0 0 0 2px #d8392b33}
.cc-n{font:700 22px "Pixelify Sans",ui-monospace,monospace;color:#1d3a6e}
.cc-nm{font:700 18px "Pixelify Sans",ui-monospace,monospace;overflow-wrap:anywhere}
.cc-s{font-size:13px;color:#5b6170}
.cc-dlg button,.cc-dlg label.cc-b{min-height:38px;padding:5px 12px;border-radius:7px;border:2px solid #1d2433;background:#fff;color:#1d2433;font:700 14px system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center}
.cc-dlg button.cc-go{background:#d8392b;border-color:#d8392b;color:#fff}
.cc-dlg input[type=text]{width:13ch;font:16px "Pixelify Sans",ui-monospace,monospace;padding:6px 8px;border:2px solid #1d2433;border-radius:7px}
.cc-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}
.cc-msg{min-height:1.3em;font-size:13px;color:#5b6170;margin-top:8px}`;document.head.appendChild(s)}
      const chip=document.createElement('button');chip.type='button';chip.className='cc-chip';host.appendChild(chip);
      const dlg=document.createElement('dialog');dlg.className='cc-dlg';document.body.appendChild(dlg);
      const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const G=GAMES[GAME];
      const line=f=>{if(!G)return '';const s=G.summary(f.games&&f.games[GAME]);return GAME==='ladx'?`${s.pct}% tracked · ${s.palettes} palettes, ${s.dialogs} dialogs edited`:''};
      const paint=()=>{const f=api.active();chip.innerHTML=f?`Save file ${bound} · <b>${esc(f.name)}</b>`:'Choose a save file';chip.title=f?'Switch, export or import save files':'Your progress is not being kept in a save file'};
      const body=msg=>{const fs=st.files;dlg.innerHTML=`<h2>Save files</h2><p>Your save file is your profile across The Colour Cartridge: every game’s editor work and tracker progress, kept in this browser. Export it to back it up or to use with pages saved on your computer.</p>`+
        SLOTS.map(id=>{const f=fs[id];if(!f)return `<div class="cc-slot"><span class="cc-n">${id}</span><span class="cc-s">Empty</span><span><input type="text" maxlength="${NAMEMAX}" placeholder="Your name" data-nm="${id}" aria-label="Name for save file ${id}"> <button class="cc-go" data-new="${id}">New</button></span></div>`;
          return `<div class="cc-slot${bound===id?' on':''}"><span class="cc-n">${id}</span><span><span class="cc-nm">${esc(f.name)}</span><br><span class="cc-s">${esc(line(f))}</span></span><span>${bound===id?'<span class="cc-s">In use</span>':`<button class="cc-go" data-use="${id}">Use</button>`} <button data-exp="${id}">Export</button></span></div>`}).join('')+
        `<div class="cc-row"><label class="cc-b">Import save file…<input type="file" accept="${EXT},.ladxsav,.json,application/json" hidden></label><a href="${esc(ROOT)}#files" style="color:inherit;font-size:14px">Rename, copy or erase</a><span style="flex:1"></span><button data-close>Close</button></div><div class="cc-msg" role="status">${esc(msg||'')}</div>`};
      chip.onclick=()=>{body();dlg.showModal()};
      dlg.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
        if(b.dataset.close!==undefined){dlg.close();return}
        if(b.dataset.use){await api.select(b.dataset.use);body('Switched to save file '+b.dataset.use+'.')}
        else if(b.dataset.new){const id=b.dataset.new,nm=dlg.querySelector(`[data-nm="${id}"]`).value;const useL=!Object.keys(st.files).length&&api.hasLegacy();await api.create(id,nm,useL);body(useL?'Created. Your progress from before save files was moved into it.':'Created save file '+id+'.')}
        else if(b.dataset.exp){await api.exportFile(b.dataset.exp);body('Exported save file '+b.dataset.exp+'.')}});
      dlg.addEventListener('change',async e=>{const inp=e.target;if(inp.type!=='file'||!inp.files[0])return;const t=await inp.files[0].text();inp.value='';
        const id=api.firstEmpty();if(!id){body('All three save files are in use. Erase one on the home page first.');return}
        const ok=await api.importText(t,id);body(ok?`Imported into save file ${id}.`:'That file isn’t a Colour Cartridge save file.')});
      api.on(()=>{paint();if(dlg.open)body()});ready.then(paint);paint();
      return{open(){body();dlg.showModal()}}}
  };
  addEventListener('pagehide',()=>{api.flushAll()});
  return api;
})();
