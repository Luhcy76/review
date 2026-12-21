'use strict';
(async()=>{
 const gate=document.getElementById('gate'),book=document.body.dataset.course||'',secret=location.hash.slice(1).split('~')[0],valid=s=>/^[\w-]{43}$/.test(s);
 function fail(t,s){
  gate.querySelector('strong').textContent=t;gate.querySelector('p').textContent=s;
  const redo=gate.querySelector('a');redo.href=location.href;redo.hidden=false;redo.onclick=e=>{e.preventDefault();location.reload()}
 }
 addEventListener('hashchange',()=>{if(location.hash.slice(1).split('~')[0]!==secret)location.reload()});
 if(!valid(secret))return fail('需要完整的个人链接','请从聊天中点开原链接，或重新扫描二维码。链接末尾的 # 和后面的字符需要保留。');
 try{
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(secret.replace(/-/g,'+').replace(/_/g,'/')+'='),x=>x.charCodeAt(0)),{name:'AES-GCM'},false,['decrypt']);
 async function read(file){
  const control=new AbortController(),t=setTimeout(()=>control.abort(),45000);
  try{
   const res=await fetch(file,{signal:control.signal,referrerPolicy:'no-referrer'});
   if(!res.ok)throw Error('Network');
   const b=new Uint8Array(await res.arrayBuffer()),name=book?book+'/'+file:file;
   return await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:new TextEncoder().encode(name)},key,b.subarray(12));
  } finally{clearTimeout(t)}
 }
 const data=JSON.parse(new TextDecoder().decode(await read(book?'book.bin':'directory.bin')));
 if('serviceWorker' in navigator)navigator.serviceWorker.register((book?'../':'')+'sw.js').catch(()=>{});
 if(!book){
  function update(){
   for(const [k,v] of Object.entries(data)){
    const el=document.getElementById(k),eng=k==='english';
    el.href=(eng?'../tingjian/':k+'/')+'#'+v.key;
    let d={};try{d=JSON.parse(localStorage.getItem(v.ls))||{}}catch{}
    let n=eng?Object.keys(d).filter(x=>{
     if(!/^practice\d\d$/.test(x))return false;
     const count=['11','14','25','27','31','35','41','42','53','57'].includes(x.slice(-2))?15:10;
     return Array.from({length:count},(_,i)=>!!(String(d[x].values?.[i]||'').trim()||d[x].inks?.[i]?.length)).every(Boolean)
    }).length:d.done?.length||0;

    let total=v.qs
    if(k==='cpp'&&v.held){
     const hidden=v.held.filter(id=>!d.unlocked?.includes(id.split('-')[0]))
     total-=hidden.length
     n=(d.done||[]).filter(id=>!hidden.includes(id)).length
    }
    el.querySelector('small').textContent=eng?'5 个单元　·　20 篇原声':v.chapters+' 章　·　'+v.topics+' 个知识点　·　'+total+' 题';
    el.querySelector('.count').textContent=(eng?'已完成 ':'已掌握 ')+n+' / '+total;
    el.querySelector('progress').max=total;el.querySelector('progress').value=n;
    el.querySelector('em').textContent=(eng?d.last:d.last||n)?'继续复习':'开始复习';
   }
  }
  update();addEventListener('pageshow',update);addEventListener('storage',update);
  try{sessionStorage.setItem('shelf.directory',secret)}catch{}
  gate.remove();return;
 }
 window.shelfRoute=()=>location.hash.slice(1).split('~')[1]||'';
 window.shelfJump=id=>location.hash=secret+'~'+id;
 window.shelfBack=()=>{
  try{let s=sessionStorage.getItem('shelf.directory');if(valid(s))return '<a class="homeLink" href="../#'+s+'">‹　复习总目录</a>'}catch{}
  return ''
 };
 window.shelfPicture=id=>data.map[id]||'';
 const pending=new Map(),known=new WeakSet();
 async function picture(img){
  if(!img.isConnected||!img.dataset.paper)return;
  let path=img.dataset.paper;
  if(!pending.has(path))pending.set(path,read(path).then(x=>new Blob([x],{type:'image/webp'})).finally(()=>pending.delete(path)));
  try{
   const blob=await pending.get(path);
   if(!img.isConnected)return;
   const url=URL.createObjectURL(blob);
   img.addEventListener('load',()=>{URL.revokeObjectURL(url);img.classList.remove('paperWait')},{once:true});
   img.src=url;
  }catch{
   if(img.isConnected){
    const retry=document.createElement('button');retry.textContent='原页未载入，点此重试';retry.className='retryLoad';
    retry.onclick=e=>{e.preventDefault();e.stopPropagation();retry.remove();picture(img)};
    img.before(retry)
   }
  }
 }
 const near=new IntersectionObserver(entries=>{for(const {isIntersecting,target} of entries)if(isIntersecting){near.unobserve(target);picture(target)}},{rootMargin:'350px'});
 function scan(root){
  if(root.nodeType!==1)return;
  for(const img of root.matches('img[data-paper]')?[root]:root.querySelectorAll('img[data-paper]')){
   if(known.has(img))continue;
   known.add(img);img.classList.add('paperWait');
   if(img.closest('.pic'))picture(img);else near.observe(img)
  }
 }
 new MutationObserver(changes=>{for(const c of changes)for(const node of c.addedNodes)scan(node)}).observe(document.body,{childList:true,subtree:true});
 const script=document.createElement('script'),url=URL.createObjectURL(new Blob([data.prog],{type:'text/javascript'}));
 script.src=url;
 script.onload=()=>{URL.revokeObjectURL(url);if(!document.getElementById('main').children.length)return fail('复习册没有打开','请在 Safari 中重新载入。');gate.remove();window.dispatchEvent(new Event('resize'))};
 script.onerror=()=>fail('复习册加载失败','请在 Safari 中重新载入。');document.body.appendChild(script)
 }catch(e){if(e.name==='OperationError')fail('链接不完整','请重新打开带有 # 和完整后缀的个人链接。');else fail('暂时无法载入复习册','请检查网络后重试。')}
})();

