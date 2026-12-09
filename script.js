let ACC=[],USER=null,KEY=null,authMode='in',fails=0,lockUntil=0,authStep=1,authEmail='';
const blank=()=>({rooms:[],tenants:[],payments:[],seq:1,rcpt:1});
let S=blank();
try{ACC=JSON.parse(localStorage.getItem('bh_accts')||'[]')}catch(e){}
function save(){if(!KEY)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function saveAcc(){try{localStorage.setItem('bh_accts',JSON.stringify(ACC))}catch(e){}}
const b2a=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
async function hashPw(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);return b2a(await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:150000,hash:'SHA-256'},k,256))}
function enter(u,keep){USER=u;KEY='bh_v1_'+u;S=blank();try{const r=localStorage.getItem(KEY);if(r)S=Object.assign(S,JSON.parse(r));(keep?localStorage:sessionStorage).setItem('bh_sess',u)}catch(e){}tab='home';render()}
function signOut(){USER=null;KEY=null;S=blank();try{localStorage.removeItem('bh_sess');sessionStorage.removeItem('bh_sess')}catch(e){}authMode='in';authStep=1;render()}
async function doAuth(e){e.preventDefault();
  if(!(window.crypto&&crypto.subtle))return toast('This browser can’t secure passwords here.');
  const u=$('au').value.trim().toLowerCase(),p=$('ap').value;
  if(authMode==='up'){
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u))return toast('Enter a valid email address.');
    if(p.length<6)return toast('Password must be at least 6 characters.');
    if(p!==$('ap2').value)return toast('Passwords don’t match.');
    if(ACC.some(a=>a.u===u))return toast('That username is taken.');
    const sb=new Uint8Array(16);crypto.getRandomValues(sb);const salt=b2a(sb);
    if(!ACC.length){try{const old=localStorage.getItem('bh_v1');if(old&&!localStorage.getItem('bh_v1_'+u))localStorage.setItem('bh_v1_'+u,old)}catch(x){}}
    ACC.push({u,salt,h:await hashPw(p,salt)});saveAcc();enter(u,$('ak').checked);toast('Account created. Welcome!');
  }else{
    if(Date.now()<lockUntil)return toast('Too many attempts. Wait '+Math.ceil((lockUntil-Date.now())/1000)+'s.');
    const a=ACC.find(x=>x.u===u);
    if(a&&a.g)return toast('This email uses Google sign-in. Go back and tap Continue with Google.');
    if(a&&await hashPw(p,a.salt)===a.h){fails=0;enter(u,$('ak').checked)}
    else{if(++fails>=5){lockUntil=Date.now()+30000;fails=0}toast('Wrong username or password.')}
  }}
function vAuth(){const up=authMode==='up';
  return `<div class="card" style="max-width:380px;margin:30px auto"><h2>${up?'Create your account':'Sign in'}</h2>
  <form onsubmit="doAuth(event)"><div class="fg">
  <label>Username<input id="au" autocomplete="username" required></label>
  <label>Password<input id="ap" type="password" autocomplete="${up?'new-password':'current-password'}" required></label>
  ${up?'<label>Confirm password<input id="ap2" type="password" autocomplete="new-password" required></label>':''}
  <label style="flex-direction:row;align-items:center;gap:8px"><input id="ak" type="checkbox" style="width:auto"> Keep me signed in on this device</label>
  <button class="b">${up?'Create account':'Sign in'}</button></div></form>
  <p class="mute" style="margin:12px 0 0">${up?'Already have an account?':'New here?'} <button class="s" onclick="authMode='${up?'in':'up'}';render()">${up?'Sign in':'Create an account'}</button></p>
  ${up&&!ACC.length?'<p class="mute" style="font-size:12px">Any records already saved in this browser will move into this first account.</p>':''}</div>`}
function boot(){let u=null,k=false;try{k=!!localStorage.getItem('bh_sess');u=localStorage.getItem('bh_sess')||sessionStorage.getItem('bh_sess')}catch(e){}
  if(u&&ACC.some(a=>a.u===u))enter(u,k);else{authMode=ACC.length?'in':'up';render()}}
const GLOGO='<svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
function vAuth2(){
  if(authStep===2){const up=authMode==='up';
    return `<div class="gate"><h2>${up?'Create your password':'Welcome back'}</h2>
    <p class="gsub">${esc(authEmail)}<button type="button" class="lnk" onclick="authStep=1;render()">Change</button></p>
    <form onsubmit="doAuth(event)"><input type="hidden" id="au" value="${esc(authEmail)}">
    <label class="gl">Password<input id="ap" class="gi" type="password" autocomplete="${up?'new-password':'current-password'}" placeholder="${up?'At least 6 characters':'Enter your password'}" required></label>
    ${up?'<label class="gl">Confirm password<input id="ap2" class="gi" type="password" autocomplete="new-password" placeholder="Repeat your password" required></label>':''}
    <label class="gk"><input id="ak" type="checkbox"> Keep me signed in on this device</label>
    <button class="gb">${up?'Create account':'Sign in'} <i></i></button></form>
    ${up&&!ACC.length?'<p class="gsub" style="font-size:12px;margin:14px 0 0">Any records already saved in this browser will move into this first account.</p>':''}</div>`}
  return `<div class="gate"><h2>Continue to Haven House Manager</h2>
  <button type="button" class="gg" onclick="googleBtn()">${GLOGO}<span>Continue with Google</span></button>
  <div class="or"><span>or</span></div>
  <form onsubmit="nextStep(event)"><label class="gl">Email address<input id="em" class="gi" type="text" inputmode="email" autocomplete="email" placeholder="Enter your email address" required></label>
  <button class="gb">Continue <i></i></button></form></div>`}
function nextStep(e){e.preventDefault();const em=$('em').value.trim().toLowerCase(),known=ACC.some(a=>a.u===em);
  if(!known&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em))return toast('Enter a valid email address.');
  if(known&&ACC.find(a=>a.u===em).g)return toast('This email uses Google sign-in. Tap Continue with Google.');
  authEmail=em;authMode=known?'in':'up';authStep=2;render()}
/* ================= GOOGLE SIGN-IN =================
   1. Go to https://console.cloud.google.com -> APIs & Services -> Credentials
   2. Create credentials -> OAuth client ID -> Application type: Web application
   3. Under "Authorized JavaScript origins" add where you run the app,
      e.g. http://localhost:5500 (VS Code Live Server) or https://your-site.com
   4. Copy the Client ID and paste it between the quotes below.
   (It will NOT work by double-clicking index.html: use Live Server or a web host.) */
const GOOGLE_CLIENT_ID='';
let gTok=null;
function loadGsi(){return new Promise((res,rej)=>{
  if(window.google&&google.accounts&&google.accounts.oauth2)return res();
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
  s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
function initGoogle(){
  if(!GOOGLE_CLIENT_ID||location.protocol==='file:')return;
  loadGsi().then(()=>{gTok=google.accounts.oauth2.initTokenClient({
    client_id:GOOGLE_CLIENT_ID,scope:'openid email profile',callback:gDone,
    error_callback:()=>toast('Google sign-in was cancelled.')})}).catch(()=>{})}
function googleBtn(){
  if(!GOOGLE_CLIENT_ID)return toast('Paste your Google Client ID into script.js first (see GOOGLE_CLIENT_ID).');
  if(location.protocol==='file:')return toast('Google sign-in needs http(s). Use VS Code Live Server or a web host.');
  if(!gTok)return toast('Google is still loading. Try again in a moment.');
  gTok.requestAccessToken({prompt:'select_account'});
}
async function gDone(r){
  if(!r||r.error)return toast('Google sign-in failed.');
  try{
    const i=await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+r.access_token}})).json();
    if(!i.email||i.email_verified===false)throw 0;
    const u=i.email.toLowerCase();
    if(!ACC.some(a=>a.u===u)){
      if(!ACC.length){try{const old=localStorage.getItem('bh_v1');if(old&&!localStorage.getItem('bh_v1_'+u))localStorage.setItem('bh_v1_'+u,old)}catch(x){}}
      ACC.push({u,g:1,n:i.name||''});saveAcc();
    }
    enter(u,true);toast('Welcome, '+(i.given_name||u)+'!');
  }catch(e){toast('Couldn’t read your Google account. Try again.')}
}
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>'i'+(S.seq++);
const peso=n=>'₱'+Number(n).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const fd=s=>s?new Date(s+'T00:00').toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'}):'—';
const fdate=d=>d?d.toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'}):'—';
let tab='home',flt='all',q='',payT='',histT='';
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',3200)}
const room=id=>S.rooms.find(r=>r.id===id);
const ten=id=>S.tenants.find(t=>t.id===id);
const occ=id=>S.tenants.filter(t=>t.active&&t.roomId===id).length;
function acct(t){
  const td=today(),s=new Date(t.moveIn+'T00:00'),e=t.moveOut?new Date(t.moveOut+'T00:00'):null;
  let y=s.getFullYear(),m=s.getMonth(),n=0,next=null;
  for(let i=0;i<600;i++){
    if(e&&(y>e.getFullYear()||(y===e.getFullYear()&&m>e.getMonth())))break;
    const due=new Date(y,m,Math.min(t.dueDay,28));
    if(due<=td)n++;else{next=due;break}
    m++;if(m>11){m=0;y++}
  }
  const ps=S.payments.filter(p=>p.tenantId===t.id);
  const paid=ps.filter(p=>p.type==='rent').reduce((a,p)=>a+p.amount,0);
  const dep=ps.filter(p=>p.type==='deposit').reduce((a,p)=>a+p.amount,0);
  const bal=Math.round((n*t.rate-paid)*100)/100;
  let od=0;
  if(bal>0){const k=Math.floor(paid/t.rate);od=Math.max(0,Math.floor((td-new Date(s.getFullYear(),s.getMonth()+k,Math.min(t.dueDay,28)))/864e5))}
  return{n,paid,dep,bal,next,od};
}
function balTag(a){return a.bal>0.009?`<span class="tag t-bad">Owes ${peso(a.bal)}${a.od?' · '+a.od+'d late':''}</span>`:a.bal<-0.009?`<span class="tag t-ok">Credit ${peso(-a.bal)}</span>`:`<span class="tag t-ok">Paid up</span>`}
function go(t,p){tab=t;if(t==='pay'&&p)payT=p;render();scrollTo(0,0)}
function render(){
  $('who').innerHTML=KEY?`<span style="font-size:13px">👤 ${esc(USER)}</span> <button class="s" onclick="signOut()">Sign out</button>`:'';
  if(!KEY){$('nav').innerHTML='';$('app').innerHTML=vAuth2();return}
  $('nav').innerHTML=[['home','Dashboard'],['rooms','Rooms'],['tenants','Tenants'],['pay','Payments'],['rep','Reports']].map(x=>`<button class="${tab===x[0]?'on':''}" onclick="go('${x[0]}')">${x[1]}</button>`).join('');
  $('app').innerHTML={home:vHome,rooms:vRooms,tenants:vTenants,pay:vPay,rep:vRep}[tab]();
}
function vHome(){
  const act=S.tenants.filter(t=>t.active),A=act.map(t=>({t,a:acct(t)}));
  const out=A.filter(x=>x.a.bal>0.009),owed=out.reduce((s,x)=>s+x.a.bal,0);
  const cap=S.rooms.reduce((s,r)=>s+r.cap,0),beds=act.length;
  const mo=iso(new Date()).slice(0,7),col=S.payments.filter(p=>p.type==='rent'&&p.date.slice(0,7)===mo).reduce((s,p)=>s+p.amount,0);
  const exp=act.reduce((s,t)=>s+t.rate,0);
  return `<div class="grid">
  <div class="card stat"><b>${beds}/${cap}</b><span>Beds occupied</span></div>
  <div class="card stat"><b>${act.length}</b><span>Active tenants</span></div>
  <div class="card stat"><b>${peso(exp)}</b><span>Expected monthly rent</span></div>
  <div class="card stat"><b>${peso(col)}</b><span>Rent collected this month</span></div>
  <div class="card stat"><b style="color:var(--bad)">${peso(owed)}</b><span>Unpaid balances (${out.length})</span></div></div>
  <div class="card"><h2>Accounts with unpaid balances</h2>${out.length?`<div class="tw"><table><tr><th>Tenant</th><th>Room</th><th class="n">Balance</th><th>Late</th><th></th></tr>${out.sort((a,b)=>b.a.od-a.a.od).map(x=>`<tr><td>${esc(x.t.name)}</td><td>${esc(room(x.t.roomId)?.name)}</td><td class="n">${peso(x.a.bal)}</td><td>${x.a.od} days</td><td><button class="s" onclick="go('pay','${x.t.id}')">Record payment</button></td></tr>`).join('')}</table></div>`:'<p class="mute">No unpaid balances. 🎉</p>'}</div>
  <div class="card"><h2>How to use</h2><ol>
  <li><b>Rooms:</b> add each room with its monthly rate and number of beds. A room can’t take more tenants than its beds.</li>
  <li><b>Tenants:</b> add a tenant, pick an available room, move-in date, due day and required deposit. Full rooms are hidden, so double assignment is blocked.</li>
  <li><b>Payments:</b> record rent or deposit payments. A receipt is generated each time; copy it to send or paste into a document.</li>
  <li><b>Unpaid balances:</b> rent is charged each month on the due day. Use the “Outstanding” filter on Tenants to list who still owes.</li>
  <li><b>Reports:</b> view the occupancy report, the 6-month income forecast and make a backup. Records save automatically in this browser.</li></ol>
  ${S.rooms.length?'':'<p><button class="b" onclick="sample()">Load sample data</button></p>'}</div>`;
}
function vRooms(){
  return `<div class="card"><h2>Add a room</h2><form onsubmit="addRoom(event)"><div class="row">
  <label>Room name / no.<input id="rn" required></label><label>Monthly rate (₱)<input id="rr" type="number" min="1" step="0.01" required></label>
  <label>Beds (capacity)<input id="rc" type="number" min="1" value="1" required></label><button class="b">Add room</button></div></form></div>
  <div class="card"><h2>Rooms</h2>${S.rooms.length?`<div class="tw"><table><tr><th>Room</th><th class="n">Rate</th><th class="n">Beds</th><th>Occupied</th><th>Status</th><th></th></tr>${S.rooms.map(r=>{const o=occ(r.id);return `<tr><td>${esc(r.name)}</td><td class="n">${peso(r.rate)}</td><td class="n">${r.cap}</td><td>${o}/${r.cap}</td><td><span class="tag ${o>=r.cap?'t-warn':'t-ok'}">${o>=r.cap?'Full':'Available'}</span></td><td><button class="s d" onclick="delRoom('${r.id}')">Delete</button></td></tr>`}).join('')}</table></div>`:'<p class="mute">No rooms yet.</p>'}</div>`;
}
function addRoom(e){e.preventDefault();const n=$('rn').value.trim();
  if(S.rooms.some(r=>r.name.toLowerCase()===n.toLowerCase()))return toast('A room with that name already exists.');
  S.rooms.push({id:uid(),name:n,rate:+$('rr').value,cap:Math.max(1,parseInt($('rc').value)||1)});save();render();toast('Room added.')}
function delRoom(id){if(occ(id))return toast('Move out the tenants first.');S.rooms=S.rooms.filter(r=>r.id!==id);save();render()}
function vTenants(){
  const avail=S.rooms.filter(r=>occ(r.id)<r.cap);
  let L=S.tenants.map(t=>({t,a:acct(t)}));
  if(flt==='out')L=L.filter(x=>x.t.active&&x.a.bal>0.009);
  if(flt==='paid')L=L.filter(x=>x.t.active&&x.a.bal<=0.009);
  if(flt==='gone')L=L.filter(x=>!x.t.active);
  if(flt==='all')L=L.filter(x=>x.t.active);
  if(q)L=L.filter(x=>x.t.name.toLowerCase().includes(q.toLowerCase()));
  return `<div class="card"><h2>Add a tenant</h2>${avail.length?`<form onsubmit="addTen(event)"><div class="row">
  <label>Full name<input id="tn" required></label><label>Contact<input id="tc"></label>
  <label>Room<select id="tr">${avail.map(r=>`<option value="${r.id}">${esc(r.name)} — ${peso(r.rate)} (${occ(r.id)}/${r.cap})</option>`).join('')}</select></label>
  <label>Move-in date<input id="td" type="date" value="${iso(new Date())}" required></label>
  <label>Due day (1–28)<input id="tdd" type="number" min="1" max="28" placeholder="Same as move-in"></label>
  <label>Required deposit (₱)<input id="tdp" type="number" min="0" step="0.01" value="0"></label>
  <button class="b">Add tenant</button></div></form>`:'<p class="mute">No available rooms. Add a room, or move out a tenant, first.</p>'}</div>
  <div class="card"><h2>Tenants</h2><div class="row" style="margin-bottom:10px">
  <label>Filter<select onchange="flt=this.value;render()">${[['all','All active'],['out','Outstanding balance'],['paid','Paid up'],['gone','Moved out']].map(o=>`<option value="${o[0]}"${flt===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></label>
  <label>Search name<input value="${esc(q)}" onchange="q=this.value;render()"></label></div>
  ${L.length?`<div class="tw"><table><tr><th>Tenant</th><th>Room</th><th>Next due</th><th>Rent status</th><th>Deposit</th><th></th></tr>${L.map(({t,a})=>`<tr><td>${esc(t.name)}<div class="mute" style="font-size:12px">${esc(t.contact)} · since ${fd(t.moveIn)}</div></td><td>${esc(room(t.roomId)?.name)}</td><td>${t.active?fdate(a.next)+'<div class="mute" style="font-size:12px">'+peso(t.rate)+'</div>':'Out '+fd(t.moveOut)}</td><td>${t.active?balTag(a):'—'}${!t.active&&a.bal>0.009?balTag(a):''}</td><td><span class="tag ${a.dep>=t.deposit?'t-ok':'t-warn'}">${peso(a.dep)} / ${peso(t.deposit)}</span></td><td style="white-space:nowrap"><button class="s" onclick="go('pay','${t.id}')">Pay</button> ${t.active?`<button class="s d" onclick="moveOut('${t.id}')">Move out</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class="mute">No tenants match.</p>'}</div>`;
}
function addTen(e){e.preventDefault();const rid=$('tr').value,r=room(rid);
  if(!r||occ(rid)>=r.cap)return toast('That room is already full.');
  const mi=$('td').value,dd=Math.min(28,parseInt($('tdd').value)||new Date(mi+'T00:00').getDate());
  S.tenants.push({id:uid(),name:$('tn').value.trim(),contact:$('tc').value.trim(),roomId:rid,moveIn:mi,dueDay:dd,rate:r.rate,deposit:+$('tdp').value||0,active:true,moveOut:''});
  save();render();toast('Tenant added.')}
function moveOut(id){const t=ten(id),a=acct(t);
  if(a.bal>0.009&&!confirm2.on){confirm2.on=1;return toast('This tenant still owes '+peso(a.bal)+'. Tap Move out again to confirm.')}
  confirm2.on=0;t.active=false;t.moveOut=iso(new Date());save();render();toast('Tenant moved out. Room is free.')}
const confirm2={on:0};
function vPay(){
  const act=S.tenants.filter(t=>t.active);
  const sel=ten(payT)||act[0];
  let H=S.payments.filter(p=>!histT||p.tenantId===histT).slice().reverse();
  return `<div class="card"><h2>Record a payment</h2>${act.length?`<form onsubmit="addPay(event)"><div class="row">
  <label>Tenant<select id="pt" onchange="payT=this.value;render()">${act.map(t=>`<option value="${t.id}"${sel&&sel.id===t.id?' selected':''}>${esc(t.name)} (${esc(room(t.roomId)?.name)})</option>`).join('')}</select></label>
  <label>Type<select id="py"><option value="rent">Rent</option><option value="deposit">Deposit</option></select></label>
  <label>Amount (₱)<input id="pa" type="number" min="0.01" step="0.01" value="${sel?sel.rate:''}" required></label>
  <label>Date<input id="pd" type="date" value="${iso(new Date())}" required></label>
  <label>Note<input id="pn"></label><button class="b">Save &amp; receipt</button></div></form>
  ${sel?`<p class="mute">Rent balance: ${balTag(acct(sel))} · Deposit paid ${peso(acct(sel).dep)} of ${peso(sel.deposit)}</p>`:''}`:'<p class="mute">Add a tenant first.</p>'}</div>
  <div class="card"><h2>Payment history</h2><div class="row" style="margin-bottom:10px"><label>Tenant<select onchange="histT=this.value;render()"><option value="">All tenants</option>${S.tenants.map(t=>`<option value="${t.id}"${histT===t.id?' selected':''}>${esc(t.name)}</option>`).join('')}</select></label></div>
  ${H.length?`<div class="tw"><table><tr><th>Receipt</th><th>Date</th><th>Tenant</th><th>Type</th><th class="n">Amount</th><th></th></tr>${H.map(p=>`<tr><td>${esc(p.no)}</td><td>${fd(p.date)}</td><td>${esc(ten(p.tenantId)?.name)}</td><td>${p.type}${p.note?'<div class="mute" style="font-size:12px">'+esc(p.note)+'</div>':''}</td><td class="n">${peso(p.amount)}</td><td><button class="s" onclick="rcpt('${p.id}')">Receipt</button></td></tr>`).join('')}</table></div>`:'<p class="mute">No payments yet.</p>'}</div>`;
}
function addPay(e){e.preventDefault();const t=ten($('pt').value);if(!t)return;
  const p={id:uid(),tenantId:t.id,type:$('py').value,amount:+$('pa').value,date:$('pd').value,note:$('pn').value.trim(),no:'OR-'+String(S.rcpt++).padStart(4,'0')};
  S.payments.push(p);save();payT=t.id;render();rcpt(p.id)}
function rcpt(id){const p=S.payments.find(x=>x.id===id),t=ten(p.tenantId),a=acct(t);
  const L=['HAVEN HOUSE — OFFICIAL RECEIPT','------------------------------','Receipt no: '+p.no,'Date:       '+fd(p.date),'Received from: '+t.name,'Room:       '+(room(t.roomId)?.name||'—'),'Payment for: '+(p.type==='rent'?'Monthly rent':'Security deposit'),'Amount:     '+peso(p.amount)];
  if(p.note)L.push('Note:       '+p.note);
  L.push('------------------------------','Rent balance now: '+(a.bal>0?peso(a.bal)+' (unpaid)':'Paid up'),'Deposit paid: '+peso(a.dep)+' of '+peso(t.deposit),'','Thank you!');
  $('mt').textContent='Receipt '+p.no;$('mx').value=L.join('\n');$('modal').style.display='flex'}
function closeM(){$('modal').style.display='none'}
function copyTxt(){const x=$('mx');x.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}toast(ok?'Copied.':'Select the text and copy it manually.')}
function vRep(){
  const act=S.tenants.filter(t=>t.active),cap=S.rooms.reduce((s,r)=>s+r.cap,0);
  const A=act.map(t=>({t,a:acct(t)})),owed=A.reduce((s,x)=>s+Math.max(0,x.a.bal),0);
  const now=new Date(),fc=[];
  for(let i=0;i<6;i++){const d=new Date(now.getFullYear(),now.getMonth()+i,1),k=d.getFullYear()*12+d.getMonth();
    const e=S.tenants.filter(t=>{if(!t.active)return false;const s=new Date(t.moveIn+'T00:00');return s.getFullYear()*12+s.getMonth()<=k}).reduce((s,t)=>s+t.rate,0);
    fc.push({m:d.toLocaleDateString('en-PH',{month:'long',year:'numeric'}),e})}
  const maxI=S.rooms.reduce((s,r)=>s+r.rate*r.cap,0);
  return `<div class="card"><h2>Occupancy report</h2><p>Occupancy: <b>${act.length}/${cap} beds${cap?' ('+Math.round(act.length/cap*100)+'%)':''}</b> · Outstanding: <b>${peso(owed)}</b></p>
  ${S.rooms.length?`<div class="tw"><table><tr><th>Room</th><th>Tenants</th><th class="n">Rate</th><th>Status</th></tr>${S.rooms.map(r=>{const ts=act.filter(t=>t.roomId===r.id);return `<tr><td>${esc(r.name)}</td><td>${ts.length?ts.map(t=>esc(t.name)).join(', '):'<span class="mute">Vacant</span>'}</td><td class="n">${peso(r.rate)}</td><td><span class="tag ${ts.length>=r.cap?'t-warn':'t-ok'}">${ts.length}/${r.cap} ${ts.length>=r.cap?'Full':'Available'}</span></td></tr>`}).join('')}</table></div>`:'<p class="mute">No rooms yet.</p>'}</div>
  <div class="card"><h2>Expected rental income (next 6 months)</h2><div class="tw"><table><tr><th>Month</th><th class="n">Expected (current tenants)</th><th class="n">If all beds filled</th></tr>${fc.map(f=>`<tr><td>${f.m}</td><td class="n">${peso(f.e)}</td><td class="n">${peso(maxI)}</td></tr>`).join('')}</table></div>
  <p class="mute">Based on each active tenant’s monthly rate. ${peso(owed)} in unpaid balances is not included.</p></div>
  <div class="card"><h2>Save &amp; backup</h2><p class="mute">Records save automatically in this browser. For a backup (or to move to another device), press Export, copy the text and keep it safe. To restore, paste it and press Import.</p>
  <textarea id="bk" style="height:90px"></textarea><div class="row" style="margin-top:8px"><button class="b" onclick="$('bk').value=JSON.stringify(S);$('bk').select()">Export</button><button class="s" onclick="imp()">Import</button><button class="s d" onclick="wipe()">Erase all records</button></div></div>`;
}
function imp(){try{const d=JSON.parse($('bk').value);if(!d.rooms||!d.tenants||!d.payments)throw 0;S=Object.assign({rooms:[],tenants:[],payments:[],seq:1,rcpt:1},d);save();render();toast('Backup restored.')}catch(e){toast('That isn’t a valid backup.')}}
function wipe(){if(!wipe.c){wipe.c=1;return toast('Tap “Erase all records” again to confirm.')}wipe.c=0;S={rooms:[],tenants:[],payments:[],seq:1,rcpt:1};save();render()}
function sample(){const d=new Date(),m=n=>iso(new Date(d.getFullYear(),d.getMonth()-n,5));
  S.rooms=[{id:'r1',name:'Room 1',rate:3500,cap:1},{id:'r2',name:'Room 2',rate:2500,cap:2},{id:'r3',name:'Room 3',rate:4000,cap:1}];
  S.tenants=[{id:'t1',name:'Maria Santos',contact:'0917 000 0001',roomId:'r1',moveIn:m(3),dueDay:5,rate:3500,deposit:3500,active:true,moveOut:''},{id:'t2',name:'Juan Dela Cruz',contact:'0917 000 0002',roomId:'r2',moveIn:m(2),dueDay:5,rate:2500,deposit:2500,active:true,moveOut:''}];
  S.payments=[{id:'p1',tenantId:'t1',type:'deposit',amount:3500,date:m(3),note:'',no:'OR-0001'},{id:'p2',tenantId:'t1',type:'rent',amount:10500,date:m(1),note:'3 months',no:'OR-0002'},{id:'p3',tenantId:'t2',type:'deposit',amount:1000,date:m(2),note:'partial',no:'OR-0003'},{id:'p4',tenantId:'t2',type:'rent',amount:2500,date:m(2),note:'',no:'OR-0004'}];
  S.seq=50;S.rcpt=5;save();render()}
boot();
initGoogle();
