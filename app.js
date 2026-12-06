/* Galeri Perkahwinan Haiqal & Farhanah
   TETAMU: hantar gambar + ucapan.  PEMILIK MAJLIS: log masuk, lihat, baca, muat turun, padam.
   Gambar disimpan dalam Cloud Firestore (tiada Firebase Storage, tiada tetapan CORS).
   Konfigurasi: firebase-config.js. Panduan: README.md */
(function(){
 const $=id=>document.getElementById(id);
 let db=null,auth=null,unsub=null,photos=[],pendingFile=null,current=null;
 const cache={};
 const status=(t,w)=>{const s=$('status');s.textContent=t;s.className='status'+(w?' warn':'')};
 const busy=b=>{$('bar').style.display=b?'block':'none';$('camBtn').disabled=$('galBtn').disabled=b};
 const fmt=t=>new Date(t).toLocaleString('ms-MY',{dateStyle:'medium',timeStyle:'short'});
 const safe=s=>(s||'tetamu').replace(/[^\w\-]+/g,'_').slice(0,30);
 const save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};

 // ---------- Hiasan botani (lukisan cat air, statik) ----------
 const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const P=(cx,cy,a,r)=>(cx+Math.cos(a)*r).toFixed(1)+' '+(cy+Math.sin(a)*r).toFixed(1);
 function bloom(cx,cy,R,seed,warm){
  const rd=rng(seed),pal=warm?['#f1d6c6','#e6b9ac','#cd8896','#a54862','#6b1e2e']:['#f4dde0','#e6b0ba','#c97489','#9a3350','#6b1e2e'];
  let o='<g filter="url(#wc)">';
  for(let l=0;l<5;l++){
   const r=R*(1-l*.17),n=8-l,off=rd()*6.28;
   for(let i=0;i<n;i++){
    const a=off+i*6.2832/n+(rd()-.5)*.28,s=Math.PI/n*1.18,rr=r*(.9+rd()*.18),ri=r*.12;
    o+=`<path d="M${P(cx,cy,a,ri)}C${P(cx,cy,a-s,rr*.5)} ${P(cx,cy,a-s*1.08,rr)} ${P(cx,cy,a,rr*1.06)}C${P(cx,cy,a+s*1.08,rr)} ${P(cx,cy,a+s,rr*.5)} ${P(cx,cy,a,ri)}Z" fill="${pal[l]}" fill-opacity="${(.58+l*.07).toFixed(2)}" stroke="#6b1e2e" stroke-opacity=".32" stroke-width=".5"/>`;
    o+=`<path d="M${P(cx,cy,a,ri*1.5)}L${P(cx,cy,a,rr*.82)}" stroke="#6b1e2e" stroke-opacity=".2" stroke-width=".4" fill="none"/>`;
   }
  }
  for(let k=0;k<16;k++){const a=rd()*6.28,d=rd()*R*.13;o+=`<circle cx="${(cx+Math.cos(a)*d).toFixed(1)}" cy="${(cy+Math.sin(a)*d).toFixed(1)}" r="${(.5+rd()*.7).toFixed(1)}" fill="${k%3?'#b8975a':'#3a0b16'}"/>`}
  return o+'</g>';
 }
 function sprig(x,y,len,ang,seed,n){
  const rd=rng(seed),cols=['#6f8f69','#8fae88','#4f6b4a','#a3bd9c'],ex=x+Math.cos(ang)*len,ey=y+Math.sin(ang)*len;
  let o=`<g filter="url(#wc)"><path d="M${x} ${y}Q${(x+ex)/2+Math.sin(ang)*len*.1} ${(y+ey)/2-Math.cos(ang)*len*.1} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#4f6b4a" stroke-opacity=".75" stroke-width=".9" fill="none"/>`;
  for(let k=0;k<n;k++){
   const t=(k+1)/(n+1),side=k%2?1:-1,px=x+Math.cos(ang)*len*t,py=y+Math.sin(ang)*len*t,la=ang+side*(.75+rd()*.3),sz=4+(1-t)*6+rd()*2;
   const lx=px+Math.cos(la)*sz,ly=py+Math.sin(la)*sz,deg=(la*180/Math.PI).toFixed(0);
   o+=`<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${sz.toFixed(1)}" ry="${(sz*.62).toFixed(1)}" transform="rotate(${deg} ${lx.toFixed(1)} ${ly.toFixed(1)})" fill="${cols[k%4]}" fill-opacity=".62" stroke="#3d5a39" stroke-opacity=".35" stroke-width=".4"/>`;
   o+=`<path d="M${px.toFixed(1)} ${py.toFixed(1)}L${(px+Math.cos(la)*sz*1.9).toFixed(1)} ${(py+Math.sin(la)*sz*1.9).toFixed(1)}" stroke="#3d5a39" stroke-opacity=".3" stroke-width=".4"/>`;
  }
  return o+'</g>';
 }
 function corner(seed){
  return `<svg class="cr" viewBox="0 0 220 220" aria-hidden="true">`+
   sprig(2,2,170,.38,seed+1,9)+sprig(2,2,150,1.15,seed+2,8)+sprig(2,2,190,.78,seed+3,10)+
   bloom(62,60,46,seed+4,seed%2)+bloom(128,36,27,seed+5,1)+bloom(34,128,29,seed+6,0)+
   bloom(150,98,13,seed+7,1)+bloom(92,152,13,seed+8,0)+`</svg>`;
 }
 $('decor').innerHTML=corner(11).replace('class="cr"','class="cr tl"')+corner(23).replace('class="cr"','class="cr tr"')+
  corner(37).replace('class="cr"','class="cr bl"')+corner(51).replace('class="cr"','class="cr br"');
 $('spray').innerHTML=sprig(150,48,128,Math.PI,7,8)+sprig(150,48,128,0,8,8)+bloom(150,44,24,9,1)+bloom(104,50,11,10,0)+bloom(196,50,11,12,0);

 // ---------- Skala gambar ----------
 const scaled=(file,max,q)=>new Promise((res,rej)=>{
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const r=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');
   c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);
   c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',q))};
  im.onerror=()=>rej(new Error('bad'));im.src=u});

 // ---------- Peranan 1: TETAMU ----------
 async function pick(file){
  if(!file)return;
  try{pendingFile=file;$('prevImg').src=await scaled(file,700,.7);$('wish').value='';$('prev').classList.add('open')}
  catch(e){status('Gambar tidak dapat dibuka. Cuba lagi.',1)}
 }
 $('camBtn').onclick=()=>$('camIn').click();
 $('galBtn').onclick=()=>$('galIn').click();
 $('camIn').onchange=e=>{pick(e.target.files[0]);e.target.value=''};
 $('galIn').onchange=e=>{pick(e.target.files[0]);e.target.value=''};
 $('prevNo').onclick=()=>{$('prev').classList.remove('open');pendingFile=null};
 $('prevOk').onclick=async()=>{
  const f=pendingFile;if(!f)return;$('prev').classList.remove('open');
  if(!db){status('Laman belum disambungkan ke Firebase. Isi firebase-config.js.',1);return}
  busy(true);status('Menghantar ke awan…');
  try{
   const thumb=await scaled(f,360,.6);
   let data,m=1600,q=.8;
   for(let n=0;n<8;n++){data=await scaled(f,m,q);if(data.length<850000)break;m*=.85;q=Math.max(.5,q-.04)}
   const ts=Date.now(),ref=db.collection('photos').doc(),b=db.batch();
   b.set(ref,{name:$('gname').value.trim(),cap:$('wish').value.trim(),ts,thumb});
   b.set(db.collection('images').doc(ref.id),{data,ts});
   await Promise.race([b.commit(),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),60000))]);
   pendingFile=null;status('');$('formCard').hidden=true;$('thanks').hidden=false;
  }catch(e){status('Penghantaran gagal ('+(e.code||e.message)+'). Semak internet dan cuba lagi.',1)}
  busy(false);
 };
 $('again').onclick=()=>{$('thanks').hidden=true;$('formCard').hidden=false};

 // ---------- Peranan 2: PEMILIK MAJLIS ----------
 const getImg=async p=>cache[p.id]||(cache[p.id]=(await db.collection('images').doc(p.id).get()).data().data);
 function renderOwner(){
  const g=$('ogrid');g.textContent='';
  $('ocount').textContent=photos.length+' gambar & ucapan diterima';
  $('oempty').style.display=photos.length?'none':'block';
  photos.forEach(p=>{
   const it=document.createElement('div');it.className='it';
   const im=document.createElement('img');im.src=p.thumb;im.alt='Gambar tetamu';it.appendChild(im);
   const n=document.createElement('b');n.textContent=p.name||'Tetamu';it.appendChild(n);
   const c=document.createElement('p');c.textContent=p.cap||'(tiada ucapan)';it.appendChild(c);
   const t=document.createElement('small');t.textContent=fmt(p.ts);it.appendChild(t);
   it.onclick=()=>openView(p);g.appendChild(it);
  });
 }
 async function openView(p){
  current=p;$('viewImg').src=p.thumb;$('vName').textContent=p.name||'Tetamu';
  $('vCap').textContent=p.cap||'(tiada ucapan)';$('vTime').textContent=fmt(p.ts);$('view').classList.add('open');
  try{$('viewImg').src=await getImg(p)}catch(e){}
 }
 $('viewNo').onclick=()=>$('view').classList.remove('open');
 $('view').onclick=e=>{if(e.target.id==='view')$('view').classList.remove('open')};
 const toBlob=async d=>(await fetch(d)).blob();
 $('dl').onclick=async()=>{try{save(await toBlob(await getImg(current)),'haiqal-farhanah-'+safe(current.name)+'-'+current.ts+'.jpg')}catch(e){alert('Gagal memuat turun.')}};
 $('del').onclick=async()=>{
  if(!confirm('Padam gambar dan ucapan ini secara kekal?'))return;
  try{const b=db.batch();b.delete(db.collection('photos').doc(current.id));b.delete(db.collection('images').doc(current.id));await b.commit();
   delete cache[current.id];$('view').classList.remove('open')}catch(e){alert('Gagal memadam.')}
 };
 const wishText=()=>photos.map((p,i)=>(i+1)+'. '+(p.name||'Tetamu')+' ('+fmt(p.ts)+')\n   '+(p.cap||'(tiada ucapan)')).join('\n\n');
 $('dlWish').onclick=()=>save(new Blob(['UCAPAN TETAMU - HAIQAL & FARHANAH\n\n'+wishText()],{type:'text/plain'}),'ucapan-tetamu.txt');
 $('dlAll').onclick=async()=>{
  if(!photos.length||!window.JSZip)return;
  const zip=new JSZip();zip.file('ucapan-tetamu.txt',wishText());$('dlAll').disabled=true;
  try{
   for(let i=0;i<photos.length;i++){
    $('ostatus').textContent='Menyediakan ZIP '+(i+1)+' / '+photos.length+'…';
    zip.file(String(i+1).padStart(3,'0')+'-'+safe(photos[i].name)+'.jpg',(await getImg(photos[i])).split(',')[1],{base64:true});
   }
   save(await zip.generateAsync({type:'blob'}),'galeri-haiqal-farhanah.zip');$('ostatus').textContent='ZIP siap dimuat turun.';
  }catch(e){$('ostatus').textContent='ZIP gagal ('+(e.code||e.message)+').'}
  $('dlAll').disabled=false;
 };

 // ---------- Log masuk pemilik ----------
 const openLogin=()=>{$('lerr').textContent='';$('pw').value='';$('login').classList.add('open');setTimeout(()=>$('pw').focus(),50)};
 const LERR={'auth/invalid-credential':'Kata laluan salah, atau akaun pemilik belum dicipta di Firebase Authentication.',
  'auth/wrong-password':'Kata laluan salah.','auth/user-not-found':'Akaun pemilik belum dicipta di Firebase Authentication.',
  'auth/operation-not-allowed':'Email/Password belum diaktifkan di Firebase Authentication.',
  'auth/unauthorized-domain':'Domain laman ini belum ditambah dalam Authentication > Settings > Authorized domains.',
  'auth/network-request-failed':'Tiada sambungan internet.','auth/too-many-requests':'Terlalu banyak cubaan. Cuba lagi sebentar.'};
 $('ownerLink').onclick=e=>{e.preventDefault();openLogin()};
 $('loginNo').onclick=()=>$('login').classList.remove('open');
 const doLogin=async()=>{
  if(!auth){$('lerr').textContent='Firebase belum disambungkan. Isi firebase-config.js.';return}
  try{await auth.signInWithEmailAndPassword(OWNER_EMAIL,$('pw').value);$('login').classList.remove('open')}
  catch(e){$('lerr').textContent=LERR[e.code]||('Log masuk gagal ('+e.code+').')}
 };
 $('loginOk').onclick=doLogin;$('pw').onkeydown=e=>{if(e.key==='Enter')doLogin()};
 $('logout').onclick=()=>auth&&auth.signOut();
 const mode=o=>{$('guest').hidden=o;$('owner').hidden=!o;$('ownerLink').style.display=o?'none':'';window.scrollTo(0,0)};

 // ---------- Sambungan Firebase ----------
 try{
  if(!window.firebase||FIREBASE_CONFIG.apiKey.startsWith('ISI')){status('Mod pratonton: isi firebase-config.js untuk mengaktifkan penghantaran.',1)}
  else{
   firebase.initializeApp(FIREBASE_CONFIG);db=firebase.firestore();auth=firebase.auth();
   auth.onAuthStateChanged(u=>{
    if(unsub){unsub();unsub=null}
    if(u&&u.email===OWNER_EMAIL){
     mode(true);$('ostatus').textContent='';
     unsub=db.collection('photos').orderBy('ts','desc').onSnapshot(s=>{photos=s.docs.map(d=>({...d.data(),id:d.id}));renderOwner()},
      e=>{$('ostatus').textContent=e.code==='permission-denied'?'Akses ditolak: terbitkan firestore.rules dan pastikan e-mel dalam rules sama dengan OWNER_EMAIL.':'Gagal memuatkan data ('+e.code+').'});
    }else{if(u)auth.signOut();photos=[];mode(false)}
   });
   if(location.hash==='#pemilik')openLogin();
  }
 }catch(e){status('Ralat sambungan Firebase: '+e.message,1)}
})();
