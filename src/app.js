import {formats,draft,phase,phaseSubjects,chooseCP,refs,samples,initialize,baseSession,methods,dims,pillars,habits,days,stepNames} from './model';
import {useSeed,seedElement} from './lessons';
const $=s=>document.querySelector(s), main=$('#main'), storage='kreativa.studio.v1';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let records={},d=null,view='home',busy=false,timer;
try{records=JSON.parse(localStorage.getItem(storage)||'{}')||{};}catch{}
function toast(s){$('#notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3400)}
function save(){if(d){d.updated=Date.now();records[d.id]=d}try{localStorage.setItem(storage,JSON.stringify(records))}catch{toast('Ruang penyimpanan penuh. Unduh modul sebelum menutup halaman.')}$('#count').textContent=Object.keys(records).length}
function setView(v,scroll=true){view=v;render();if(scroll){window.scrollTo({top:0});main.focus({preventScroll:true})}}
function act(key,label,cls='ghost',value=''){return '<button type="button" class="'+cls+'" data-action="'+key+'" data-value="'+E(value)+'">'+label+'</button>'}
const icons={tk:'book',sd:'planet',smp:'pack',tlim:'cup'};
const toy=name=>'<span aria-hidden="true" class="toy toy-'+name+'"></span>';
const art=k=>'<div class="scene">'+toy(icons[k])+'</div>';
const list=()=>Object.values(records).filter(x=>formats[x.type]).sort((a,b)=>b.updated-a.updated);
function levelCard(type){
 const format=formats[type];
 const labels={tk:'KBTK Montessori',sd:'SD Reguler',smp:'SMP per Bab',tlim:'The Leader in Me'};
 const buttons=format.grades.map(grade=>{
  const isTK=type==='tk';
  return '<button class="level-choice" data-action="start" data-value="'+type+'" data-grade="'+grade+'" aria-label="'+E(format.name+' · '+grade)+'">'+(isTK?'Kelompok':'Kelas')+' <b>'+E(isTK?grade.slice(3):grade)+'</b></button>';
 }).join('');
 return '<section class="level-card level-'+type+'"><h2>'+toy(icons[type])+labels[type]+'</h2><div class="level-options">'+buttons+'</div></section>';
}
function home(){
 const recent=list()[0];
 return '<section class="start-hero"><div><h1>Pilih jenjang<br>mengajarmu</h1><p>Mulai dari kelas yang kamu ajar. Susun kegiatan, lalu unduh modulnya dalam format Word.</p></div><img src="./assets/misi-angkasa.webp" alt="Maskot terbang dengan roket di antara dua bintang."></section><div class="level-grid">'+['tk','sd','smp','tlim'].map(levelCard).join('')+'</div><div class="resume">'+(recent?act('open','Lanjutkan draf terakhir · '+E(recent.topic||formats[recent.type].name),'text-link',recent.id):act('library','Lihat draf saya','text-link'))+'</div>';
}
function library(){return '<div class="intro"><h1 style="font-size:40px">Draf saya</h1><p>Modul yang tersimpan di browser ini.</p></div>'+(!list().length?'<div class="empty"><h3>Belum ada draf</h3><p>Pilih salah satu format untuk membuat modul pertama.</p>'+act('home','Pilih format','primary')+'</div>':list().map(r=>'<article class="library-item"><div><strong>'+E(r.topic||'Modul tanpa judul')+'</strong><small>'+E(formats[r.type].name)+' · '+E(r.grade)+' · '+new Date(r.updated).toLocaleDateString('id-ID')+'</small></div><div class="buttons">'+act('open','Buka draf','primary',r.id)+act('copy','Salin','ghost',r.id)+act('delete','Hapus','ghost',r.id)+'</div></article>').join(''))}
const cur=()=>d.sessions[d.active]||{};
const val=(k,obj=d)=>String(obj[k]??'');
function field(k,label,kind='text',obj=d,opts=[],full=false,placeholder=''){
 const v=val(k,obj), path=(obj===d?'d':'s')+'.'+k;let input;
 if(kind==='select')input='<select data-path="'+path+'">'+opts.map((x,i)=>{let [a,b]=Array.isArray(x)?x:[x,x];return '<option value="'+E(a)+'" '+(String(a)===v?'selected':'')+'>'+E(b)+'</option>'}).join('')+'</select>';
 else if(kind==='area')input='<textarea data-path="'+path+'" placeholder="'+E(placeholder)+'">'+E(v)+'</textarea>';
 else input='<input type="'+kind+'" data-path="'+path+'" '+(kind==='number'?'min="1" step="1"':'')+' value="'+E(v)+'" placeholder="'+E(placeholder)+'">';
 return '<label class="field '+(full?'full':'')+'"><b>'+E(label)+'</b>'+input+'</label>'
}
const group=(title,arr,k)=>'<section class="group"><h4>'+title+'</h4><div class="chips">'+arr.map((s,i)=>'<button class="chip '+(d[k].includes(s)?'sel':'')+'" data-action="toggle" data-value="'+k+':'+i+'" aria-pressed="'+d[k].includes(s)+'">'+(d[k].includes(s)?'✓ ':'＋ ')+E(s)+'</button>').join('')+'</div></section>';
const fields=(...els)=>'<div class="fields">'+els.join('')+'</div>';
const fold=(title,body,open=false)=>'<details class="fold" '+(open?'open':'')+'><summary>'+E(title)+'</summary>'+body+'</details>';
const sf=(k,name,type='area')=>field(k,name,type,cur(),[],true);
const fs=(pairs)=>fields(...pairs.map(([k,name])=>sf(k,name)));
const heading=(t,p)=>'<h2>'+t+'</h2><p class="sub">'+p+'</p>';
function identity(){
 return heading('Kelas dan topik','Pilih konteks mengajar. Nama guru dan topik akan tercantum pada dokumen.')+fields(field('grade','Kelas / kelompok','select',d,formats[d.type].grades),field('subject','Mata pelajaran / program','select',d,d.type==='tlim'?['TLIM']:phaseSubjects(d.grade)),field('topic',d.type==='smp'?'Judul bab':'Topik pembelajaran','text',d,[],true,'Misalnya: '+samples(d)[0]))+'<div class="chips">'+samples(d).map(s=>act('sample',E(s),'chip',s)).join('')+'</div>'+fields(field('teacher','Nama guru','text',d,[],false,'Nama yang akan tercetak'),field('unit','Satuan pendidikan'),field('date','Tanggal mulai','date'),field('minutes',d.type==='tk'?'Menit per hari':'Menit per pertemuan','number'),field('semester','Semester','select',d,['Ganjil','Genap']),field('year','Tahun ajaran'),...(d.type==='tk'?[field('theme','Tema'),field('subtopic','Subtopik'),field('week','Pekan','number')]:d.type==='smp'?[]:[field('number','Pertemuan ke','number'),field('total','Dari jumlah pertemuan','number')]))+fold('Kendali dokumen sekolah (opsional)',fields(field('controlNumber','Nomor dokumen'),field('controlDate','Tanggal berlaku','date'),field('controlRevision','Revisi')));
}
function goals(){
 const options=refs(d.type,d.subject,d.grade);
 return heading('Pilih acuan pembelajaran',d.type==='tlim'?'Gunakan usulan sasaran TLIM atau tulis rumusan yang ditetapkan unit.':'Pilih elemen yang dilatih. Sesuaikan tujuan pertemuan dengan kesiapan murid.')+fields(field('cpIndex',d.type==='tlim'?'Kebiasaan yang dilatih':'Elemen · Fase '+phase(d.grade),'select',d,[...options.map((s,i)=>[i,s.label]),[-1,'Tulis acuan sendiri']],true),field('cpText',d.type==='tlim'?'Sasaran program sekolah':'Rumusan CP yang digunakan','area',d,[],true),...(Number(d.cpIndex)===-1?[field('cpLabel','Nama elemen / sasaran'),field('cpSource','Dokumen rujukan dan halaman')]:[]))+'<div class="callout">'+(d.subject.includes('pendidikan khusus')?'Acuan pendidikan khusus. Gunakan sesuai asesmen kebutuhan murid dan program individual. <br>':'')+(d.cpUrl?'<a target="_blank" rel="noopener" href="'+E(d.cpUrl)+'">'+E(d.cpSource)+' ↗</a>':E(d.cpSource||'Isi rujukan dari sekolah.'))+'</div>'+group('Dimensi profil lulusan',dims,'dims')+group('Pilar sekolah yang terkait',pillars,'pillars')+fields(field('habit','Kebiasaan kepemimpinan','select',d,habits.map((h,i)=>[i,'Habit '+(i+1)+' · '+h]),true));
}
function schedule(){return '<div class="weekscroll"><table><thead><tr>'+['Waktu',...days].map(x=>'<th>'+x+'</th>').join('')+'<th></th></tr></thead><tbody>'+d.schedule.map((r,i)=>'<tr><td><input aria-label="Waktu blok '+(i+1)+'" data-week="'+i+':time" value="'+E(r.time)+'"></td>'+r.days.map((x,j)=>'<td><textarea aria-label="'+days[j]+' blok '+(i+1)+'" data-week="'+i+':'+j+'">'+E(x)+'</textarea></td>').join('')+'<td>'+act('delweek','Hapus','ghost',i)+'</td></tr>').join('')+'</tbody></table></div>'+act('addweek','＋ Blok waktu','secondary')}
function sessionsBar(){return d.type==='smp'?'<div class="tabs">'+d.sessions.map((s,i)=>act('session','M'+(i+1),'tab '+(i===d.active?'sel':''),i)).join('')+act('addsession','＋ Pertemuan','tab')+(d.sessions.length>1?act('delsession','Hapus pertemuan ini','tab'):'')+'</div>':''}
function sequence(){
 const s=cur(),tk=d.type==='tk';
 return heading(tk?'Rancang pekan belajar':'Rancang pertemuan','Usulan awal bisa langsung digunakan atau disunting. Periksa kecocokan kegiatan dengan tujuan kelas.')+sessionsBar()+fields(...(d.type==='smp'?[field('project','Proyek akhir bab','area',d,[],true),sf('title','Judul pertemuan','text'),field('date','Tanggal pertemuan','date',s),field('minutes','Durasi (menit)','number',s),sf('focus','Fokus area','text')]:[]),sf('goal','Tujuan pembelajaran'))+group('Metode / strategi',methods,'methods')+fold('Learning Outcomes · sikap, keterampilan, pengetahuan',fs([['att','A · Sikap'],['skill','S · Keterampilan'],['know','K · Pengetahuan']]))+(!tk?fold('Parallel dan Performance Outcomes',fs([['pa','Parallel A · Sikap'],['ps','Parallel S · Keterampilan'],['pk','Parallel K · Pengetahuan'],['performance','Performance Outcomes']])):'')+fold('Materi, media, dan pertanyaan pemantik',fs([['material','Materi pembelajaran'],['media','Media dan alat'],['prompt','Pertanyaan pemantik'],['keywords','Kata kunci'],['cross','Lintas disiplin ilmu'],['origin','Asal / rujukan metode'],['readiness','Kesiapan kognitif, fisik, dan emosional'],['reviewQs','Refleksi What, So What, Now What']]))+fold('Islamic, Leadership, dan diferensiasi',fs([['islamic','Hubungan dengan wawasan keislaman'],['leadership','Praktik tujuh kebiasaan'],['differentiation','Dukungan belajar dan pilihan kegiatan']]))+(tk?fold('Montessori, pembiasaan, dan bukti per anak',fs([['tkArea','Area Montessori'],['tkRoutine','Pembiasaan dan refleksi MLP'],['tkEvidence','Bukti pengamatan per anak']]))+fold('Jadwal Senin–Jumat · waktu dan kegiatan',schedule(),true):s.stages.map((t,i)=>fold(t.name+' · '+t.min+' menit',fields(...[['name','Nama kegiatan'],['min','Durasi (menit)'],['ready','Readiness Increase'],['act','Activity Facilitation'],['review','Reviewing Actively · What / So What / Now What']].map(([key,label])=>'<label class="field '+(key==='min'||key==='name'?'':'full')+'"><b>'+label+'</b>'+(key==='min'||key==='name'?'<input '+(key==='min'?'type="number" min="0"':'')+' data-stage="'+i+':'+key+'" value="'+E(t[key])+'">':'<textarea data-stage="'+i+':'+key+'">'+E(t[key])+'</textarea>')+'</label>')))).join(''))+fold('Misi setelah kelas',fs([['mission','After-Class Mission']]));
}
function assessment(){
 let s=cur();return heading('Asesmen dan dokumen Word','Tinjau usulan untuk setiap pertemuan. Lembar observasi dan ruang tanda tangan disiapkan di dokumen.')+sessionsBar()+fold('Bukti belajar dan tindak lanjut',fs([['diagnostic','Asesmen awal'],['formative','Asesmen proses'],['summative','Asesmen akhir'],['parallel','Asesmen Parallel LO'],['indicator','Kriteria keberhasilan'],['follow','Tindak lanjut'],['notes','Catatan guru (opsional)']]),true)+fold('Teknik dan instrumen A / S / K',fs([['techA','Teknik sikap'],['insA','Instrumen sikap'],['techS','Teknik keterampilan'],['insS','Instrumen keterampilan'],['techK','Teknik pengetahuan'],['insK','Instrumen pengetahuan']]))+(d.type!=='tk'?fold('Worksheet dan rubrik 4 tingkat',fs([['worksheet','Lembar A · tugas murid'],['worksheetB','Lembar B · tugas lanjutan']])+fields(...s.rubric.map((v,i)=>'<label class="field"><b>Deskriptor skor '+(4-i)+'</b><textarea data-rubric="'+i+'">'+E(v)+'</textarea></label>'))):'')+fold('Pengesahan dan identitas penanda tangan',fields(field('principal','Nama kepala sekolah'),field('place','Tempat pengesahan'),field('signed','Tanggal pengesahan','date'),field('teacherId','NIP guru (jika ada)'),field('principalId','NIP kepala sekolah (jika ada)')))+'<div class="callout"><strong>'+E(d.topic)+'</strong><br>'+E(d.unit)+' · '+E(d.grade)+' · '+E(d.subject)+'<br>'+E(d.teacher)+' · '+(d.type==='tk'?'Jadwal lima hari':d.sessions.length+' pertemuan dalam dokumen')+'</div>';
}
function editor(){const f=formats[d.type],step=Number(d.step);
 return act('home','← Pilihan format','back')+'<div class="editor-head"><div><div class="eyebrow">Studio modul &nbsp; / &nbsp; '+f.short+'</div><h1>'+E(f.name)+'</h1></div>'+act('library','Draf saya','ghost')+'</div><div class="steps" aria-label="Tahap penyusunan">'+stepNames.map((n,i)=>act('step',(i<step?'✓ ':String(i+1)+' · ')+n,i===step?'on':i<step?'ok':'',i)).join('')+'</div><div class="layout"><section class="panel"><div class="suptitle">Langkah '+(step+1)+' dari 4</div>'+[identity,goals,sequence,assessment][step]()+'<div class="error" role="alert" id="err"></div><div class="navrow">'+act(step?'prev':'home','← Kembali','ghost')+act(step===3?'download':'next',step===3?'Unduh modul .docx ↓':'Lanjutkan →','primary')+'</div></section><aside class="side '+f.color+'">'+art(d.type)+'<div class="eyebrow">Bekal mengajar</div><h3>'+E(d.topic||'Modul baru')+'</h3><p>'+E(d.subject)+' · '+E(d.grade)+'</p><hr><b>Di dalam dokumen</b><ul>'+(d.type==='tk'?['Jadwal Senin–Jumat','Montessori dan diferensiasi','Observasi dan tindak lanjut']:d.type==='smp'?['Peta metode per bab','Bagian A–S per pertemuan','Worksheet, rubrik dan observasi']:['Learning dan Parallel Outcomes','Kegiatan R–A–R','Rubrik dan FIRST Checklist']).map(x=>'<li>'+x+'</li>').join('')+'</ul><p class="hint">Tersimpan otomatis di perangkat ini.</p></aside></div>';
}
function render(){main.innerHTML=view==='home'?home():view==='library'?library():editor();$('#count').textContent=list().length;$('#navhome').classList.toggle('active',view!=='library');$('#navlib').classList.toggle('active',view==='library')}
function error(msg){const e=$('#err');if(e){e.textContent=msg;e.scrollIntoView({block:'center',behavior:'smooth'})}else toast(msg)}
function valid(n){
 if(n===0){if(!d.topic.trim()||!d.teacher.trim()||!d.unit.trim()||!d.date||!d.year.trim())return 'Lengkapi topik, guru, satuan pendidikan, tanggal mulai, dan tahun ajaran.';if(!Number.isInteger(+d.minutes)||+d.minutes<5)return 'Isi durasi sekurang-kurangnya 5 menit.';if(d.type==='tk'&&(!d.theme.trim()||!d.subtopic.trim()||+d.week<1))return 'Lengkapi tema, subtopik, dan pekan untuk jadwal TK.';if(!['tk','smp'].includes(d.type)&&(+d.number<1||+d.total<+d.number))return 'Nomor pertemuan harus berada dalam jumlah pertemuan.'}
 if(n===1&&(!d.cpText.trim()||!d.cpLabel.trim()||!d.cpSource.trim()||!d.dims.length))return 'Isi rumusan, elemen, dan rujukan serta pilih minimal satu dimensi profil lulusan.';
 if(n>=2){if(!d.methods.length)return 'Pilih minimal satu metode pembelajaran.';for(const [i,s] of d.sessions.entries()){if(!s.title.trim()||!s.goal.trim()||!s.media.trim()||!s.prompt.trim())return 'Lengkapi topik, tujuan, media, dan pertanyaan pemantik pada pertemuan '+(i+1)+'.';if(d.type!=='tk'&&(!s.stages.every(t=>String(t.min).trim()!==''&&Number.isInteger(+t.min)&&+t.min>=0&&t.name.trim()&&t.act.trim())||s.stages.reduce((a,b)=>a+Number(b.min),0)!==Number(s.minutes)))return 'Pertemuan '+(i+1)+': jumlah menit pada urutan kegiatan harus sama dengan durasi pertemuan ('+s.minutes+' menit).';}if(d.type==='tk'&&(!d.schedule.length||d.schedule.some(r=>!r.time.trim()||r.days.some(x=>!x.trim()))))return 'Isi waktu dan kegiatan kelima hari untuk setiap blok mingguan.'}
 return '';
}
function begin(){if(!d.sessions.length){initialize(d);useSeed(d,cur());if(d.type==='tk'&&+d.minutes!==150){let minute=465;const weights=[15,20,70,30,15];const t=n=>String(Math.floor(n/60)).padStart(2,'0')+'.'+String(n%60).padStart(2,'0');d.schedule.forEach((v,i)=>{let end=i===4?465+Number(d.minutes):minute+Math.floor(weights[i]*d.minutes/150);v.time=t(minute)+'–'+t(end);minute=end})}}}
function go(n){if(n>Number(d.step)){for(let k=0;k<n;k++){if(k===2)begin();let e=valid(k);if(e){d.step=k;render();error(e);return}}}if(n>=2)begin();d.step=n;save();setView('editor')}
function clearPlan(){d.sessions=[];d.active=0;d.schedule=[]}
function confirmReset(){return !d.sessions.length||confirm('Mengganti konteks akan menyusun ulang rencana dan asesmen. Lanjutkan?')}
function apply(path,v){
 let [scope,k]=path.split('.');let o=scope==='d'?d:cur();
 if(['grade','subject'].includes(k)){if(!confirmReset()){render();return}o[k]=v;if(k==='grade'&&d.type!=='tlim'&&!phaseSubjects(v).includes(d.subject))d.subject=phaseSubjects(v)[0];chooseCP(d);clearPlan();save();render();return}
 if(k==='cpText' && d.cpIndex>=0){const r=refs(d.type,d.subject,d.grade)[Number(d.cpIndex)];if(r)d.cpSource=r.source+(v.trim()!==r.body.trim()?' · diadaptasi guru':'')}
 if(k==='cpIndex'){if(!confirmReset()){render();return}chooseCP(d,+v);if(d.type==='tlim'&&+v>=0)d.habit=+v;clearPlan();save();render();return}
 if(k==='topic'&&d.sessions.length&&o[k]!==v){if(!confirmReset()){render();return}clearPlan()}
 o[k]=v;
 if(scope==='d'&&k==='minutes'&&d.sessions.length&&d.type!=='smp'){if(d.type==='tk'){toast('Sesuaikan kembali jam pada jadwal mingguan.')}else{d.sessions[0].minutes=Number(v);toast('Sesuaikan jumlah menit pada langkah kegiatan.');}}
 if(scope==='d'&&k==='date'&&d.sessions.length&&d.type!=='smp')d.sessions[0].date=v;
 save();
}
function write(el){if(view!=='editor'||!d)return;if(el.dataset.path){apply(el.dataset.path,el.value);return}
 if(el.dataset.stage){let [i,k]=el.dataset.stage.split(':');cur().stages[i][k]=el.value}
 if(el.dataset.week){let [i,k]=el.dataset.week.split(':');if(k==='time')d.schedule[i].time=el.value;else d.schedule[i].days[k]=el.value}
 if(el.dataset.rubric!==undefined)cur().rubric[+el.dataset.rubric]=el.value;save();}
document.addEventListener('input',e=>{if(!e.target.matches('select,[data-path="d.topic"]')||(e.target.dataset.path==='d.topic'&&d&&!d.sessions.length))write(e.target)});
document.addEventListener('change',e=>{if(e.target.matches('select,[data-path="d.topic"]'))write(e.target)});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-action]');if(!el||busy)return;const {action:a,value:v}=el.dataset;
 if(a==='start'){d=draft(v);if(formats[v].grades.includes(el.dataset.grade))d.grade=el.dataset.grade;chooseCP(d,d.type==='tlim'?1:0);save();setView('editor');return}
 if(a==='home'||a==='library'){setView(a);return}
 if(a==='open'){d=records[v];setView('editor');return}
 if(a==='delete'){if(confirm('Hapus draf ini dari perangkat?')){delete records[v];if(d?.id===v)d=null;save();render()}return}
 if(a==='copy'){d=structuredClone(records[v]);d.id=crypto.randomUUID();d.topic+=' (salinan)';save();setView('editor');return}
 if(!d)return;
 if(a==='sample'){if(!confirmReset())return;clearPlan();d.topic=v;const prefix=seedElement(v),i=refs(d.type,d.subject,d.grade).findIndex(x=>prefix&&x.label.startsWith(prefix));if(i>=0){chooseCP(d,i);if(d.type==='tlim')d.habit=i}if(d.type==='tk'){d.theme=v==='Alamat rumahku'?'Keluargaku':'Lingkunganku';d.subtopic=v}save();render();return}
 if(a==='step'||a==='next'||a==='prev'){go(a==='step'?+v:Number(d.step)+(a==='next'?1:-1));return}
 if(a==='toggle'){const [k,n]=v.split(':'),x=({dims,methods,pillars})[k][n];d[k]=d[k].includes(x)?d[k].filter(z=>z!==x):[...d[k],x];save();el.classList.toggle('sel');el.setAttribute('aria-pressed',d[k].includes(x));el.textContent=(d[k].includes(x)?'✓ ':'＋ ')+x;return}
 if(a==='addsession'){const s=baseSession(d,d.sessions.length);s.date='';d.sessions.push(s);d.active=d.sessions.length-1;d.step=2}
 if(a==='session')d.active=+v;
 if(a==='delsession'&&d.sessions.length>1&&confirm('Hapus pertemuan aktif?')){d.sessions.splice(d.active,1);d.active=Math.min(d.active,d.sessions.length-1)}
 if(a==='addweek')d.schedule.push({time:'',days:days.map(()=> '')});
 if(a==='delweek'&&confirm('Hapus blok waktu ini?'))d.schedule.splice(+v,1);
 if(a==='download'){
  for(let i=0;i<=3;i++){let msg=valid(i);if(msg){d.step=i;render();error(msg);return}}
  if(d.type==='smp'&&d.sessions.some(s=>!s.date)){d.step=2;d.active=d.sessions.findIndex(s=>!s.date);render();error('Pilih tanggal untuk pertemuan ini.');return}
  busy=true;el.disabled=true;el.textContent='Menyiapkan dokumen…';
  try{const {makeDoc}=await import('./export.js');const blob=await makeDoc(d);const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=('Modul Ajar - '+d.grade+' - '+d.topic).replace(/[<>:"/\\|?*\x00-\x1f]/g,' ').slice(0,115)+'.docx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);toast('Modul Word siap. Periksa unduhan browser Anda.')}catch(err){error('Dokumen belum berhasil dibuat. '+err.message)}finally{busy=false;el.disabled=false;el.textContent='Unduh modul .docx ↓'}return;
 }
 save();render();if(a==='addweek'||a==='delweek'){let t=document.querySelector('.weekscroll')?.closest('details');if(t)t.open=true;}
});
render();

