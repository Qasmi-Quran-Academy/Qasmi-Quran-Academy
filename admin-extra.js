/* Qasmi Quran Academy – admin extras: WhatsApp Reminders, Online exams, Staff logins */

/* ---------- Reminders ---------- */
async function rem(){
 const c=(await q1('reminder_cfg',t=>t.select('*').eq('id',1)))[0]||{enabled:false,day:2,voice:true,template_name:'fee_reminder',lang:'hi'};
 const log=chk(await sb.from('reminder_log').select('*,students(name)').order('created_at',{ascending:false}).limit(30).then(r=>r.error?{data:[]}:r));
 const A=admin();
 $('main').innerHTML=`<div class="card"><h3>WhatsApp fee reminder</h3><p class="mut">Baki fee wale parents ko WhatsApp par apne aap message jaata hai. Setup ke steps README me hain.</p>
 ${A?`<label><input type="checkbox" id="r_e" style="width:auto" ${c.enabled?'checked':''}> Auto reminder ON (har mahine)</label>
 <div class="r2"><div><label>Mahine ki kis tarikh ko (1-28)</label><input id="r_d" type="number" min="1" max="28" value="${c.day}"></div><div><label>Template language</label><select id="r_l">${['hi','en','ur'].map(x=>`<option ${x===c.lang?'selected':''}>${x}</option>`).join('')}</select></div></div>
 <label>Template ka naam (Meta me)</label><input id="r_t" value="${esc(c.template_name)}">
 <label><input type="checkbox" id="r_v" style="width:auto" ${c.voice?'checked':''}> "Voice sunein" button bhi lagayein</label><br>
 <button class="b" id="r_s">Save</button> <button class="b o" id="r_n">Abhi bhejein (baki wale sabko)</button><p id="r_o" class="mut"></p>`:'<p class="mut">Settings sirf Admin badal sakta hai.</p>'}</div>
 <div class="card"><b>Pichle messages</b>${log.map(x=>`<div class="li"><div>${x.kind==='voice'?'🔊':'💬'} ${esc(x.students?.name||'')}<div class="mut">${x.month.slice(0,7)} · ${new Date(x.created_at).toLocaleString('en-IN')}${x.detail?' · '+esc(x.detail):''}</div></div><b class="${x.status==='sent'?'ok':'bad'}">${x.status}</b></div>`).join('')||'<p class="mut">Abhi koi message nahi gaya.</p>'}</div>`;
 if(A){
  $('r_s').onclick=async()=>{chk(await sb.from('reminder_cfg').upsert({id:1,enabled:$('r_e').checked,day:Math.min(28,Math.max(1,+$('r_d').value||2)),lang:$('r_l').value,template_name:$('r_t').value.trim()||'fee_reminder',voice:$('r_v').checked}));toast('Save ho gaya')};
  $('r_n').onclick=async()=>{if(!confirm('Abhi sab baki wale parents ko WhatsApp jayega. Pakka?'))return;$('r_o').textContent='Bhej raha hai…';
   const {data,error}=await sb.functions.invoke('fee-reminder',{body:{}});$('r_o').textContent=error?('Error: '+error.message):data?.error?data.error:`Gaya: ${data.sent} · Chhoda: ${data.skipped} · Fail: ${data.failed}`;if(!error&&!data?.error)setTimeout(rem,1500)};
 }
}

/* ---------- Exams (marks + online MCQ) ---------- */
function parseQ(t){
 return String(t||'').trim().split(/\n\s*\n/).map(b=>{
  const L=b.split('\n').map(x=>x.trim()).filter(Boolean),O=/^[A-Da-d][\).]\s*/;
  const a=L.find(x=>/^(ans|answer|जवाब|جواب)\s*[:：]/i.test(x)),opts=L.filter(x=>O.test(x)).map(x=>x.replace(O,'')),q=L.filter(x=>!O.test(x)&&x!==a).join(' ');
  const k=a?'abcd'.indexOf(a.split(/[:：]/)[1].trim()[0].toLowerCase()):-1;return {q,o:opts,a:k};
 }).filter(x=>x.q&&x.o.length>=2&&x.a>=0&&x.a<x.o.length);
}
async function exams(){
 const ex=chk(await sb.from('exams').select('*').order('exam_date',{ascending:false,nullsFirst:false}).limit(30));
 $('main').innerHTML=`<div class="card"><h3>Naya exam</h3><div class="r2"><div><label>Class</label><select id="e_c">${opts(classes)}</select></div><div><label>Subject</label><select id="e_s"><option>Urdu</option><option>Arabic</option></select></div></div>
 <label>Title</label><input id="e_t" placeholder="Monthly test"><div class="r2"><div><label>Date</label><input id="e_d" type="date" value="${today()}"></div><div><label>Total marks</label><input id="e_m" type="number" value="100"></div></div>
 <label><input type="checkbox" id="e_o" style="width:auto"> Online test (bachche website par dein)</label>
 <div id="e_on" hidden><label>Time (minute)</label><input id="e_mi" type="number" value="30"><label>Sawal (har sawal ke beech khali line)</label>
 <textarea id="e_q" rows="9" placeholder="Alif ke baad kaunsa harf aata hai?&#10;A) Baa&#10;B) Taa&#10;C) Saa&#10;D) Jeem&#10;Ans: A&#10;&#10;Agla sawal…"></textarea><p class="mut" id="e_cnt"></p></div>
 <button class="b" id="e_a">Exam banayein</button></div>
 <div class="card">${ex.map(x=>`<div class="li"><div style="cursor:pointer" data-x="${x.id}"><b>${esc(x.title||x.subject)}</b> ${x.online?`<small style="color:#059669">ONLINE · ${(x.items||[]).length} sawal</small>`:''}<div class="mut">${esc(x.class)} · ${x.subject} · ${x.exam_date||''} · /${x.total}</div></div><div>${x.online?`<button class="b sm ${x.is_open?'':'o'}" data-o="${x.id}" data-v="${x.is_open}">${x.is_open?'Khula ✓':'Band'}</button> `:''}<button class="b sm r" data-d="${x.id}">✕</button></div></div>`).join('')||'<p class="mut">Koi exam nahi.</p>'}</div>`;
 $('e_o').onchange=()=>$('e_on').hidden=!$('e_o').checked;$('e_q').oninput=()=>$('e_cnt').textContent=parseQ($('e_q').value).length+' sawal sahi padhe gaye';
 $('e_a').onclick=async()=>{const on=$('e_o').checked,items=on?parseQ($('e_q').value):[];if(on&&!items.length)return toast('Kam se kam 1 sawal sahi format me likhein');
  chk(await sb.from('exams').insert({class:$('e_c').value,subject:$('e_s').value,title:$('e_t').value,exam_date:$('e_d').value,total:+$('e_m').value||100,online:on,minutes:+$('e_mi').value||30,items,is_open:false}));exams()};
 $('main').onclick=async e=>{const x=e.target.closest('[data-x]'),d=e.target.closest('[data-d]'),o=e.target.closest('[data-o]');
  if(o){chk(await sb.from('exams').update({is_open:o.dataset.v!=='true'}).eq('id',o.dataset.o));exams()}
  else if(x)marks(ex.find(y=>y.id===x.dataset.x));
  else if(d&&confirm('Exam aur uske marks hatayein?')){chk(await sb.from('exams').delete().eq('id',d.dataset.d));exams()}};
}

/* ---------- Staff (owner) – seedha login banayein ---------- */
async function staff(){
 const s=chk(await sb.from('staff').select('*').order('created_at'));
 $('main').innerHTML=`<div class="card"><h3>Naya staff login</h3><label>Email</label><input id="se" type="email"><label>Naam</label><input id="sn"><label>Password (kam se kam 8 akshar)</label><input id="spw" type="text" autocomplete="off">
 <div class="r2"><div><label>Access</label><select id="sa"><option>teacher</option><option>admin</option></select></div><div><label>Fees access</label><select id="sf"><option>none</option><option>view</option><option>edit</option></select></div></div><button class="b" id="sadd">Login banayein</button><p class="mut">Teacher = students, hazri, exams, notices. Admin = sab kuch. Fees access alag se milta hai.</p></div>
 <div class="card">${s.map(x=>`<div class="li"><div><b>${esc(x.name||x.email)}</b><div class="mut">${esc(x.email)} · ${x.access} · fees: ${x.fees_access}</div></div>${x.access==='owner'?'':`<div><button class="b sm o" data-p="${x.user_id}">Password</button> <button class="b sm r" data-d="${x.user_id}">✕</button></div>`}</div>`).join('')}</div>`;
 const call=async b=>{const {data,error}=await sb.functions.invoke('staff-admin',{body:b});if(error||data?.error){toast(error?error.message:data.error);return false}return true};
 $('sadd').onclick=async()=>{if(await call({action:'create',email:$('se').value,name:$('sn').value,password:$('spw').value,access:$('sa').value,fees_access:$('sf').value})){toast('Login ban gaya');staff()}};
 $('main').onclick=async e=>{const p=e.target.closest('[data-p]'),d=e.target.closest('[data-d]');
  if(p){const v=prompt('Naya password (8+ akshar)');if(v&&await call({action:'password',user_id:p.dataset.p,password:v}))toast('Password badal gaya')}
  if(d&&confirm('Ye staff aur uska login hamesha ke liye hatayein?')&&await call({action:'delete',user_id:d.dataset.d})){staff()}};
}
boot();
