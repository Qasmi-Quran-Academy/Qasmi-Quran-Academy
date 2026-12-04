/* Qasmi Quran Academy – admin modules: Home, Students(+profile/tracker/skills), Attendance, Teachers, Teacher Att/Salary, Exams, Setup */
const SKILLS={Urdu:['Huroof pehchan','Huroof likhna','Joday huroof','Alfaaz padhna','Jumle padhna','Imla (dictation)','Grammar basics','Khushkhat'],Arabic:['Noorani Qaida','Harakaat','Madd & Tajweed','Quran Nazra','Arabic alfaaz','Nahw (grammar)','Sarf','Quran tarjuma']};
let batches=[],families=[];
const q1=async(t,f)=>{const r=await f(sb.from(t));return r.error?[]:(r.data||[])};
async function loadRef(){classes=await q1('classes',t=>t.select('*').order('sort'));batches=await q1('batches',t=>t.select('*').order('sort'));families=await q1('families',t=>t.select('*').order('name'))}
const hasFees=()=>me.fees_access!=='none'||admin();
async function boot(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return;
 const {data,error}=await sb.from('staff').select('*').eq('user_id',session.user.id).maybeSingle();
 if(!data){await sb.auth.signOut();return $('lerr').textContent=error?('Database error: '+error.message+' — pehle setup.sql run karein'):'Login sahi hai, par aap Owner list me nahi hain. Supabase SQL Editor me Owner wali SQL chalayein.'}
 me=data;$('login').hidden=true;$('app').hidden=false;$('who').textContent=(me.name||me.email)+' · '+me.access;await loadRef();
 const A=admin(),tabs=[['home','Home'],['students','Students'],['att','Attendance'],...(hasFees()?[['fees','Fees'],['rem','Reminders']]:[]),['exams','Exams'],['notices','Notices'],...(A?[['teachers','Teachers'],['tatt','Teacher Att.'],['setup','Setup'],['gallery','Gallery'],['site','Website']]:[])];
 $('tabs').innerHTML=tabs.map(t=>`<button data-t="${t[0]}">${t[1]}</button>`).join('');
 $('tabs').onclick=e=>{if(e.target.dataset.t)go(e.target.dataset.t)};go('home');
}
function go(t){tab=t;document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$('main').onclick=null;({home,students,att,fees,rem,exams,notices,teachers,tatt,setup,gallery,site})[t]()}
const opts=(arr,sel,val='name',lab='name')=>arr.map(x=>`<option value="${esc(x[val])}" ${x[val]===sel?'selected':''}>${esc(x[lab])}</option>`).join('');
const tm=t=>t?t.slice(0,5):'';
const star=n=>'★'.repeat(n||0)+'☆'.repeat(5-(n||0));

/* ---------- Home ---------- */
async function home(){
 const [st,at,hol]=await Promise.all([q1('students',t=>t.select('id,status')),q1('student_attendance',t=>t.select('status').eq('date',today())),q1('holidays',t=>t.select('*').eq('day',today()))]);
 const act=st.filter(s=>s.status==='active').length,c=k=>at.filter(x=>x.status===k).length;let due=null;
 if(hasFees()){try{await sb.rpc('run_accrual');const b=chk(await sb.rpc('balances'));due=b.reduce((a,x)=>a+Math.max(x.charged-x.paid-x.discounted,0),0)}catch(e){}}
 $('main').innerHTML=`${hol.length?`<div class="card" style="background:#FEF3C7">🌙 Aaj chhutti hai: <b>${esc(hol[0].reason||'Holiday')}</b></div>`:''}
 <div class="r2"><div class="card"><div class="mut">Active students</div><div class="due" style="font-size:30px">${act}</div></div><div class="card"><div class="mut">Aaj hazri</div><div style="font-size:18px"><b class="ok">${c('P')}</b> P · <b class="bad">${c('A')}</b> A · <b>${c('L')}</b> L</div></div></div>
 ${due!==null?`<div class="card"><div class="mut">Kul baki fee</div><div class="due bad" style="font-size:28px">${inr(due)}</div></div>`:''}
 <div class="card"><b>Jaldi kaam</b><div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="b" onclick="go('att')">Hazri lagayein</button><button class="b o" onclick="go('students')">Students</button>${hasFees()?`<button class="b o" onclick="go('fees')">Fees</button>`:''}<button class="b o" onclick="go('exams')">Exam marks</button></div></div>`;
}

/* ---------- Students ---------- */
async function students(q='',sf='active'){
 const st=chk(await sb.from('students').select('*').order('roll',{nullsFirst:false}).order('name'));window._st=st;
 const list=st.filter(s=>(sf==='all'||s.status===sf)&&(!q||(s.name+' '+(s.roll||'')+' '+(s.phone||'')).toLowerCase().includes(q.toLowerCase())));
 $('main').innerHTML=`${admin()?`<button class="b" id="nst">+ Naya Student</button>`:''}<div class="r2" style="margin-top:10px"><input id="sq" placeholder="Search naam / roll / phone" value="${esc(q)}"><select id="ssf">${['active','left','passout','all'].map(x=>`<option ${x===sf?'selected':''}>${x}</option>`).join('')}</select></div>
 <div class="card">${list.map(s=>`<div class="li"><div style="display:flex;gap:10px;align-items:center;cursor:pointer" data-v="${s.id}">${s.photo_url?`<img class="av" src="${esc(s.photo_url)}">`:'<div class="av"></div>'}<div><b>${esc(s.name)}</b> ${s.status!=='active'?`<small class="bad">(${s.status})</small>`:''}<div class="mut">#${s.roll??'-'} · ${esc(s.class)} · ${esc(s.phone||'')}</div></div></div>${admin()?`<button class="b sm o" data-e="${s.id}">Edit</button>`:''}</div>`).join('')||'<p class="mut">Koi student nahi.</p>'}</div><p class="mut">${list.length} students</p>`;
 if($('nst'))$('nst').onclick=()=>stForm();
 $('sq').oninput=e=>{clearTimeout(window._t);window._t=setTimeout(()=>students(e.target.value,$('ssf').value),300)};$('ssf').onchange=()=>students($('sq').value,$('ssf').value);
 $('main').onclick=e=>{const v=e.target.closest('[data-v]'),d=e.target.closest('[data-e]');if(d)stForm(d.dataset.e);else if(v)stView(v.dataset.v)};
}
async function stForm(id){
 const st=window._st||[],s=id?st.find(x=>x.id===id):{status:'active',roll:Math.max(0,...st.map(x=>x.roll||0))+1};let mon='',note='';
 if(id){note=(await q1('student_private',t=>t.select('note').eq('student_id',id)))[0]?.note||'';if(hasFees()){const a=(await q1('accounts',t=>t.select('monthly_amount').eq('student_id',id)))[0];mon=a?a.monthly_amount:''}}
 $('main').innerHTML=`<div class="card"><h3>${id?'Student edit':'Naya student'}</h3>
 <label>Naam</label><input id="f_n" value="${esc(s.name)}"><div class="r2"><div><label>Class / Level</label><select id="f_c">${opts(classes,s.class)}</select></div><div><label>Roll no.</label><input id="f_r" type="number" value="${s.roll??''}"></div></div>
 <div class="r2"><div><label>Subject</label><select id="f_s">${['Urdu','Arabic','Urdu + Arabic'].map(x=>`<option ${x===s.subject?'selected':''}>${x}</option>`).join('')}</select></div><div><label>Batch (time)</label><select id="f_b"><option value="">—</option>${batches.map(b=>`<option value="${b.id}" ${b.id===s.batch_id?'selected':''}>${esc(b.name)} ${tm(b.start_time)}</option>`).join('')}</select></div></div>
 <div class="r2"><div><label>Father / Guardian</label><input id="f_f" value="${esc(s.father_name)}"></div><div><label>Mother</label><input id="f_mo" value="${esc(s.mother_name)}"></div></div>
 <div class="r2"><div><label>Phone (parents isi se fee/result dekhte hain)</label><input id="f_p" type="tel" value="${esc(s.phone)}"></div><div><label>Date of birth</label><input id="f_d" type="date" value="${s.dob||''}"></div></div>
 <label>Address</label><input id="f_a" value="${esc(s.address)}">
 <div class="r2"><div><label>Family (bhai-behen ek phone)</label><select id="f_fa"><option value="">—</option>${families.map(f=>`<option value="${f.id}" ${f.id===s.family_id?'selected':''}>${esc(f.name||f.phone)}</option>`).join('')}</select></div><div><label>Status</label><select id="f_st">${['active','left','passout'].map(x=>`<option ${x===s.status?'selected':''}>${x}</option>`).join('')}</select></div></div>
 ${hasFees()?`<label>Monthly fee (₹)</label><input id="f_m" type="number" value="${mon}">`:''}
 <label>Private note (sirf admin)</label><textarea id="f_no" rows="2">${esc(note)}</textarea>
 <label>Photo</label><input id="f_ph" type="file" accept="image/*">
 <div><button class="b" id="sv">Save</button> <button class="b o" id="cx">Cancel</button> ${id?'<button class="b r" id="del" style="float:right">Delete</button>':''}</div></div>`;
 $('cx').onclick=()=>go('students');
 $('sv').onclick=async()=>{
  const row={name:$('f_n').value.trim(),class:$('f_c').value,roll:$('f_r').value?+$('f_r').value:null,subject:$('f_s').value,batch_id:$('f_b').value||null,family_id:$('f_fa').value||null,status:$('f_st').value,father_name:$('f_f').value,mother_name:$('f_mo').value,phone:$('f_p').value.trim(),dob:$('f_d').value||null,address:$('f_a').value};
  if(!row.name)return toast('Naam likhein');
  row.left_on=row.status==='active'?null:(s.left_on||today());
  const f=$('f_ph').files[0];if(f)row.photo_url=await upload(f);
  const d=chk(id?await sb.from('students').update(row).eq('id',id).select().single():await sb.from('students').insert(row).select().single());
  if($('f_m')&&$('f_m').value!=='')chk(await sb.from('accounts').upsert({student_id:d.id,monthly_amount:+$('f_m').value,start_month:(d.created_at||new Date().toISOString()).slice(0,7)+'-01'}));
  if($('f_no').value.trim()||note)chk(await sb.from('student_private').upsert({student_id:d.id,note:$('f_no').value}));
  toast('Save ho gaya');go('students')};
 if(id)$('del').onclick=async()=>{if(confirm('Is student ka sab record delete hoga. Pakka?')){chk(await sb.from('students').delete().eq('id',id));go('students')}};
}
async function stView(id){
 const s=window._st.find(x=>x.id===id);
 const [sk,tr,co]=await Promise.all([q1('student_skills',t=>t.select('*').eq('student_id',id)),q1('student_tracker',t=>t.select('*').eq('student_id',id).order('date',{ascending:false}).limit(10)),q1('student_contacts',t=>t.select('*').eq('student_id',id))]);
 const SK={};sk.forEach(x=>SK[x.skill]=x.status);const subj=s.subject==='Arabic'?['Arabic']:s.subject==='Urdu'?['Urdu']:['Urdu','Arabic'];
 const link=s.share_token?`${location.origin}/profile.html?t=${s.share_token}`:'';
 $('main').innerHTML=`<div class="card"><button class="b sm o" id="bk">← Wapas</button><div style="display:flex;gap:12px;align-items:center;margin-top:10px">${s.photo_url?`<img class="av" style="width:64px;height:64px" src="${esc(s.photo_url)}">`:'<div class="av" style="width:64px;height:64px"></div>'}<div><h3 style="margin:0">${esc(s.name)}</h3><div class="mut">#${s.roll??'-'} · ${esc(s.class)} · ${esc(s.subject||'')}</div><div class="mut">${esc(s.father_name||'')} ${s.phone?`· <a href="tel:${esc(s.phone)}">${esc(s.phone)}</a>`:''}</div></div></div></div>
 <div class="card"><b>Parents ke liye progress link</b>${link?`<p class="mut" style="word-break:break-all">${link}</p><a href="https://wa.me/${s.phone?'91'+s.phone.replace(/\D/g,'').slice(-10):''}?text=${encodeURIComponent('Assalamu alaikum. '+s.name+' ki progress yahan dekhein: '+link)}" target="_blank">📲 WhatsApp par bhejein</a> `:'<p class="mut">Link abhi nahi bana.</p>'}${admin()?`<button class="b sm o" id="mk">${link?'Naya link (purana band)':'Link banayein'}</button>`:''}</div>
 <div class="card"><b>Skills</b> <small class="mut">(tap: seekh raha → seekh liya → hatao)</small>${subj.map(sj=>`<p class="mut" style="margin:10px 0 4px">${sj}</p><div style="display:flex;flex-wrap:wrap;gap:6px">${SKILLS[sj].map(k=>`<button data-k="${esc(k)}" style="border-radius:16px;padding:6px 12px;border:1px solid var(--line);cursor:pointer;background:${SK[k]==='done'?'#059669':SK[k]==='doing'?'#FCD34D':'#fff'};color:${SK[k]==='done'?'#fff':'#111'}">${SK[k]==='done'?'✓ ':''}${k}</button>`).join('')}</div>`).join('')}</div>
 <div class="card"><b>Progress note</b><div class="r2"><div><label>Subject</label><select id="t_s">${subj.map(x=>`<option>${x}</option>`).join('')}</select></div><div><label>Rating</label><select id="t_r">${[5,4,3,2,1].map(n=>`<option value="${n}">${star(n)}</option>`).join('')}</select></div></div>
 <label>Achha kya raha</label><input id="t_g"><label>Kamzori</label><input id="t_w"><label>Agla plan</label><input id="t_p"><button class="b" id="t_a">Note save</button>
 ${tr.map(x=>`<div class="li"><div><span style="color:#D97706">${star(x.rating)}</span> <small class="mut">${x.date} ${esc(x.subject||'')}</small><div>${x.good?'👍 '+esc(x.good):''} ${x.weak?'⚠ '+esc(x.weak):''}</div><div class="mut">${x.plan?'➡ '+esc(x.plan):''}</div></div><button class="b sm r" data-td="${x.id}">✕</button></div>`).join('')}</div>
 <div class="card"><b>Extra phone numbers</b> <small class="mut">(inse bhi parents fee dekh sakte hain)</small>${co.map(c=>`<div class="li"><span>${c.reminder?'🔔 ':''}${esc(c.label||'')} ${esc(c.phone)}</span>${admin()?`<button class="b sm r" data-cd="${c.id}">✕</button>`:''}</div>`).join('')}${admin()?`<div class="r2"><input id="c_l" placeholder="Kiska (Mama, Chacha)"><input id="c_p" type="tel" placeholder="Phone"></div><label><input type="checkbox" id="c_r" style="width:auto"> WhatsApp fee reminder bhi bhejein</label><br><button class="b sm" id="c_a">Add</button>`:''}</div>`;
 const again=()=>stView(id);$('bk').onclick=()=>go('students');
 if($('mk'))$('mk').onclick=async()=>{const t=crypto.randomUUID().replace(/-/g,'');chk(await sb.from('students').update({share_token:t}).eq('id',id));window._st=chk(await sb.from('students').select('*').order('roll'));again()};
 $('t_a').onclick=async()=>{chk(await sb.from('student_tracker').insert({student_id:id,subject:$('t_s').value,rating:+$('t_r').value,good:$('t_g').value,weak:$('t_w').value,plan:$('t_p').value}));toast('Note save');again()};
 if($('c_a'))$('c_a').onclick=async()=>{if(!$('c_p').value.trim())return;chk(await sb.from('student_contacts').insert({student_id:id,label:$('c_l').value,phone:$('c_p').value.trim(),reminder:$('c_r').checked}));again()};
 $('main').onclick=async e=>{
  const k=e.target.closest('[data-k]'),td=e.target.closest('[data-td]'),cd=e.target.closest('[data-cd]');
  if(k){const n=k.dataset.k,cur=SK[n],nx=!cur?'doing':cur==='doing'?'done':null;chk(nx?await sb.from('student_skills').upsert({student_id:id,skill:n,status:nx,updated_at:new Date().toISOString()}):await sb.from('student_skills').delete().eq('student_id',id).eq('skill',n));again()}
  else if(td&&confirm('Note hataein?')){chk(await sb.from('student_tracker').delete().eq('id',td.dataset.td));again()}
  else if(cd){chk(await sb.from('student_contacts').delete().eq('id',cd.dataset.cd));again()}};
}

/* ---------- Attendance (student) ---------- */
async function att(date=today(),cls='',bat=''){
 const [st,ex,hol]=await Promise.all([sb.from('students').select('id,name,roll,class,batch_id').eq('status','active').order('roll'),sb.from('student_attendance').select('student_id,status').eq('date',date),q1('holidays',t=>t.select('*').eq('day',date))]);
 const rows=chk(st).filter(s=>(!cls||s.class===cls)&&(!bat||s.batch_id===bat)),m={};chk(ex).forEach(x=>m[x.student_id]=x.status);const H=hol[0];
 $('main').innerHTML=`<div class="r2"><div><label>Date</label><input type="date" id="ad" value="${date}"></div><div><label>Class</label><select id="ac"><option value="">All</option>${opts(classes,cls)}</select></div></div>
 ${batches.length?`<label>Batch</label><select id="ab"><option value="">All</option>${batches.map(b=>`<option value="${b.id}" ${b.id===bat?'selected':''}>${esc(b.name)} ${tm(b.start_time)}</option>`).join('')}</select>`:''}
 ${H?`<div class="card" style="background:#FEF3C7">🌙 Chhutti: <b>${esc(H.reason||'Holiday')}</b> — hazri band</div>`:''}
 <div class="card">${rows.map(s=>`<div class="li"><div><b>${esc(s.name)}</b><div class="mut">#${s.roll??'-'} · ${esc(s.class)}</div></div><div class="pa" data-id="${s.id}">${['P','A','L'].map(k=>`<button class="${k} ${m[s.id]===k?'on':''}" data-k="${k}">${k}</button>`).join('')}</div></div>`).join('')||'<p class="mut">Koi student nahi.</p>'}</div>
 ${H?'':'<button class="b o" id="allp">Sab Present</button>'}`;
 const rl=()=>att($('ad').value,$('ac').value,$('ab')?$('ab').value:'');$('ad').onchange=$('ac').onchange=rl;if($('ab'))$('ab').onchange=rl;
 $('main').onclick=async e=>{const b=e.target.closest('.pa button');if(!b||H)return;chk(await sb.from('student_attendance').upsert({student_id:b.parentNode.dataset.id,date,status:b.dataset.k},{onConflict:'student_id,date'}));b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
 if($('allp'))$('allp').onclick=async()=>{chk(await sb.from('student_attendance').upsert(rows.map(s=>({student_id:s.id,date,status:'P'})),{onConflict:'student_id,date'}));toast('Sab Present');rl()};
}

/* ---------- Teachers ---------- */
async function teachers(){
 const t=chk(await sb.from('teachers').select('*').order('created_at'));
 $('main').innerHTML=`<div class="card"><label>Naam</label><input id="tn"><div class="r2"><div><label>Subject</label><input id="ts" placeholder="Urdu / Arabic"></div><div><label>Qualification</label><input id="tq"></div></div><div class="r2"><div><label>Phone (private)</label><input id="tp"></div><div><label>Monthly salary ₹</label><input id="tsal" type="number"></div></div><label>Photo</label><input id="tf" type="file" accept="image/*"><button class="b" id="ta">Add teacher</button></div>
 <div class="card">${t.map(x=>`<div class="li"><div style="display:flex;gap:10px;align-items:center">${x.photo_url?`<img class="av" src="${esc(x.photo_url)}">`:'<div class="av"></div>'}<div><b>${esc(x.name)}</b><div class="mut">${esc(x.subject||'')} · ${esc(x.qualification||'')} · ${inr(x.monthly_salary)}</div></div></div><div><button class="b sm o" data-s="${x.id}">Salary</button> <button class="b sm r" data-d="${x.id}">✕</button></div></div>`).join('')||'<p class="mut">Koi teacher nahi.</p>'}</div>`;
 $('ta').onclick=async()=>{if(!$('tn').value.trim())return;const f=$('tf').files[0];chk(await sb.from('teachers').insert({name:$('tn').value.trim(),subject:$('ts').value,qualification:$('tq').value,phone:$('tp').value,monthly_salary:+$('tsal').value||0,photo_url:f?await upload(f):null}));teachers()};
 $('main').onclick=async e=>{const b=e.target.closest('[data-d]'),s=e.target.closest('[data-s]');
  if(b&&confirm('Hataein?')){chk(await sb.from('teachers').delete().eq('id',b.dataset.d));teachers()}
  if(s){const x=t.find(y=>y.id===s.dataset.s),v=prompt('Monthly salary ₹',x.monthly_salary);if(v!==null){chk(await sb.from('teachers').update({monthly_salary:+v||0}).eq('id',x.id));teachers()}}};
}
async function tatt(date=today(),mon=today().slice(0,7)){
 const [t,ex]=await Promise.all([sb.from('teachers').select('*').order('created_at'),sb.from('teacher_attendance').select('teacher_id,status').eq('date',date)]);
 const T=chk(t),m={};chk(ex).forEach(x=>m[x.teacher_id]=x.status);let pay=[];
 if(hasFees())pay=await q1('teacher_pay',t=>t.select('*').eq('month',mon+'-01').order('created_at',{ascending:false}));
 const paid=id=>pay.filter(p=>p.teacher_id===id).reduce((a,p)=>a+Number(p.amount),0);
 $('main').innerHTML=`<div class="card"><h3>Teacher hazri</h3><label>Date</label><input type="date" id="td" value="${date}">${T.map(s=>`<div class="li"><b>${esc(s.name)}</b><div class="pa" data-id="${s.id}">${['P','A','L'].map(k=>`<button class="${k} ${m[s.id]===k?'on':''}" data-k="${k}">${k}</button>`).join('')}</div></div>`).join('')||'<p class="mut">Pehle Teachers tab me teacher add karein.</p>'}</div>
 ${hasFees()?`<div class="card"><h3>Salary</h3><label>Mahina</label><input type="month" id="tmn" value="${mon}">${T.map(s=>{const p=paid(s.id),d=Math.max(Number(s.monthly_salary)-p,0);return `<div class="li"><div><b>${esc(s.name)}</b><div class="mut">Salary ${inr(s.monthly_salary)} · Diya ${inr(p)}</div></div><div style="text-align:right"><div class="due ${d>0?'bad':'ok'}">${d>0?'Baki '+inr(d):'✓ Poora'}</div><button class="b sm" data-p="${s.id}" data-d="${d}">Salary do</button></div></div>`}).join('')}</div>`:''}`;
 $('td').onchange=()=>tatt($('td').value,mon);if($('tmn'))$('tmn').onchange=()=>tatt(date,$('tmn').value);
 $('main').onclick=async e=>{const b=e.target.closest('.pa button'),p=e.target.closest('[data-p]');
  if(b){chk(await sb.from('teacher_attendance').upsert({teacher_id:b.parentNode.dataset.id,date,status:b.dataset.k},{onConflict:'teacher_id,date'}));b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))}
  if(p){const v=prompt('Kitna salary diya? ₹',p.dataset.d);if(v&&+v>0){chk(await sb.from('teacher_pay').insert({teacher_id:p.dataset.p,month:mon+'-01',amount:+v}));toast('Salary likh di');tatt(date,mon)}}};
}

/* ---------- Exams ---------- */
async function exams(){
 const ex=chk(await sb.from('exams').select('*').order('exam_date',{ascending:false,nullsFirst:false}).limit(30));
 $('main').innerHTML=`<div class="card"><h3>Naya exam</h3><div class="r2"><div><label>Class</label><select id="e_c">${opts(classes)}</select></div><div><label>Subject</label><select id="e_s"><option>Urdu</option><option>Arabic</option></select></div></div>
 <label>Title</label><input id="e_t" placeholder="Monthly test"><div class="r2"><div><label>Date</label><input id="e_d" type="date" value="${today()}"></div><div><label>Total marks</label><input id="e_m" type="number" value="100"></div></div><button class="b" id="e_a">Exam banayein</button></div>
 <div class="card">${ex.map(x=>`<div class="li"><div style="cursor:pointer" data-x="${x.id}"><b>${esc(x.title||x.subject)}</b><div class="mut">${esc(x.class)} · ${x.subject} · ${x.exam_date||''} · /${x.total}</div></div><button class="b sm r" data-d="${x.id}">✕</button></div>`).join('')||'<p class="mut">Koi exam nahi.</p>'}</div>`;
 $('e_a').onclick=async()=>{chk(await sb.from('exams').insert({class:$('e_c').value,subject:$('e_s').value,title:$('e_t').value,exam_date:$('e_d').value,total:+$('e_m').value||100}));exams()};
 $('main').onclick=async e=>{const x=e.target.closest('[data-x]'),d=e.target.closest('[data-d]');if(x)marks(ex.find(y=>y.id===x.dataset.x));if(d&&confirm('Exam aur uske marks hatayein?')){chk(await sb.from('exams').delete().eq('id',d.dataset.d));exams()}};
}
async function marks(x){
 const [st,mk]=await Promise.all([sb.from('students').select('id,name,roll').eq('class',x.class).eq('status','active').order('roll'),sb.from('exam_marks').select('*').eq('exam_id',x.id)]);
 const S=chk(st),M={};chk(mk).forEach(r=>M[r.student_id]=r.marks);
 $('main').innerHTML=`<div class="card"><button class="b sm o" id="bk">← Wapas</button><h3>${esc(x.title||x.subject)} <small class="mut">${esc(x.class)} · /${x.total}</small></h3>${S.map(s=>`<div class="li"><span>#${s.roll??'-'} ${esc(s.name)}</span><input type="number" step="0.5" data-s="${s.id}" value="${M[s.id]??''}" style="width:90px;margin:0"></div>`).join('')||'<p class="mut">Is class me student nahi.</p>'}<button class="b" id="sv" style="margin-top:10px">Marks save</button></div>`;
 $('bk').onclick=exams;
 $('sv').onclick=async()=>{const rows=[...document.querySelectorAll('[data-s]')].filter(i=>i.value!=='').map(i=>({exam_id:x.id,student_id:i.dataset.s,marks:Math.min(+i.value,x.total)}));if(!rows.length)return toast('Marks daalein');chk(await sb.from('exam_marks').upsert(rows,{onConflict:'exam_id,student_id'}));toast('Marks save');exams()};
}

/* ---------- Setup: batches, holidays, families ---------- */
async function setup(){
 await loadRef();const hol=await q1('holidays',t=>t.select('*').gte('day',today()).order('day').limit(30));
 $('main').innerHTML=`<div class="card"><h3>Batches (time)</h3>${batches.map(b=>`<div class="li"><span>${esc(b.name)} <small class="mut">${tm(b.start_time)}–${tm(b.end_time)}</small></span><button class="b sm r" data-b="${b.id}">✕</button></div>`).join('')}<input id="b_n" placeholder="Batch ka naam (Subah / Shaam)"><div class="r2"><input id="b_s" type="time"><input id="b_e" type="time"></div><button class="b sm" id="b_a">Add batch</button></div>
 <div class="card"><h3>Holidays</h3>${hol.map(h=>`<div class="li"><span>${h.day} <small class="mut">${esc(h.reason||'')}</small></span><button class="b sm r" data-h="${h.day}">✕</button></div>`).join('')}<div class="r2"><input id="h_d" type="date"><input id="h_r" placeholder="Wajah (Eid, Sunday)"></div><button class="b sm" id="h_a">Add holiday</button></div>
 <div class="card"><h3>Families</h3><p class="mut">Bhai-behen ka ek hi phone ho to family banayein, phir student edit me chunein.</p>${families.map(f=>`<div class="li"><span>${esc(f.name||'')} <small class="mut">${esc(f.phone||'')}</small></span><button class="b sm r" data-f="${f.id}">✕</button></div>`).join('')}<div class="r2"><input id="f_n" placeholder="Family naam"><input id="f_p" type="tel" placeholder="Phone"></div><button class="b sm" id="f_a">Add family</button></div>`;
 $('b_a').onclick=async()=>{if(!$('b_n').value.trim())return;chk(await sb.from('batches').insert({name:$('b_n').value.trim(),start_time:$('b_s').value||null,end_time:$('b_e').value||null,sort:batches.length+1}));setup()};
 $('h_a').onclick=async()=>{if(!$('h_d').value)return;chk(await sb.from('holidays').upsert({day:$('h_d').value,reason:$('h_r').value}));setup()};
 $('f_a').onclick=async()=>{if(!$('f_n').value.trim())return;chk(await sb.from('families').insert({name:$('f_n').value.trim(),phone:$('f_p').value.trim()}));setup()};
 $('main').onclick=async e=>{const b=e.target.closest('[data-b]'),h=e.target.closest('[data-h]'),f=e.target.closest('[data-f]');if(!(b||h||f)||!confirm('Hataein?'))return;
  chk(b?await sb.from('batches').delete().eq('id',b.dataset.b):h?await sb.from('holidays').delete().eq('day',h.dataset.h):await sb.from('families').delete().eq('id',f.dataset.f));setup()};
}
