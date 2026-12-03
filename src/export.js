import {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,Header,Footer,ImageRun,PageNumber,AlignmentType,BorderStyle,HeadingLevel,ExternalHyperlink,PageBreak} from 'docx';
import {formats,phase,habits,first,days} from './model';
const navy='202379',blue='008ECC',muted='52627B',ink='233244',edge='DCE4EA';
const R=(text,opt={})=>new TextRun({text:String(text??''),...opt});
const P=(s,opt={})=>new Paragraph({spacing:{after:90,line:270},...opt,children:Array.isArray(s)?s:[R(s)]});
const H=(s)=>new Paragraph({text:s,heading:HeadingLevel.HEADING_2,keepNext:true,spacing:{before:200,after:85},border:{bottom:{style:BorderStyle.SINGLE,color:'B8DDED',size:7,space:4}}});
const h3=s=>P([R(s,{bold:true,color:navy})],{keepNext:true,spacing:{before:110,after:55}});
const paras=s=>String(s||'—').split(/\n+/).filter(Boolean).map(x=>P(x));
const section=(s,body)=>[H(s),...paras(body)];
const value=(k,v)=>P([R(k+'  ',{bold:true,color:navy}),R(v||'—')]);
const border={style:BorderStyle.SINGLE,size:4,color:edge};
function table(headers,rows,weights=[]){
 const w=headers.map((_,i)=>Math.floor(9250*(weights[i]||1)/(weights.length?weights.reduce((a,b)=>a+b):headers.length)));
 const row=(vals,head,index)=>new TableRow({tableHeader:head,children:vals.map((v,i)=>new TableCell({width:{size:w[i],type:WidthType.DXA},shading:{fill:head?navy:index%2?'F4F7FB':'FFFFFF'},margins:{top:75,bottom:75,left:98,right:98},children:String(v??'').split('\n').map(x=>P([R(x||' ',{size:head?19:20,bold:head,color:head?'FFFFFF':ink})],{spacing:{after:25,line:240}}))}))});
 return new Table({width:{size:9250,type:WidthType.DXA},columnWidths:w,borders:{top:border,bottom:border,left:border,right:border,insideHorizontal:border,insideVertical:border},rows:[row(headers,true,0),...rows.map((v,i)=>row(v,false,i))]});
}
const firstTable=()=>table(['Prinsip','Praktik guru','Cek'],first.map(([a,b,c])=>[a+' · '+b,c,'☐']),[2,4,0.6]);
const fmtDate=s=>!s?'—':/^\d{4}-\d{2}-\d{2}$/.test(s)?new Intl.DateTimeFormat('id-ID',{dateStyle:'long'}).format(new Date(s+'T12:00:00')):s;
const assess=s=>[table(['Tahap asesmen','Bukti yang dicari'],[['Awal / diagnostik',s.diagnostic],['Proses / formatif',s.formative],['Akhir / sumatif',s.summative],['Parallel LO',s.parallel]],[1,3]),h3('Teknik dan instrumen'),table(['Ranah','Teknik','Instrumen'],[['Sikap spiritual & sosial',s.techA,s.insA],['Keterampilan',s.techS,s.insS],['Pengetahuan',s.techK,s.insK]],[1.4,1.4,2])];
function rubrics(s){
 return [h3('Rubrik sikap, keterampilan, dan pengetahuan'),table(['Ranah dan kriteria','4 · Sangat baik','3 · Baik','2 · Berkembang','1 · Perlu bimbingan'],[['Sikap · '+s.att,'Konsisten serta membantu teman.','Tampak tanpa arahan.','Tampak setelah diingatkan.','Memerlukan pendampingan.'],['Keterampilan · '+s.skill,...s.rubric],['Pengetahuan · '+s.indicator,...s.rubric]],[1.6,1,1,1,1]),P('Nilai = jumlah skor yang diperoleh ÷ skor maksimum yang dinilai × 100. Beri catatan bila suatu ranah belum diamati.')];
}
const observing=s=>[value('Fokus',s.indicator),table(['Nama murid','Perilaku / hasil kerja','Bantuan','Catatan tindak lanjut'],Array.from({length:5},()=>[' ',' ',' ',' ']),[1.3,2,1,2])];
const br=()=>new Paragraph({children:[new PageBreak()]});
function sessionParts(d,s,i){
 const smp=d.type==='smp';let a=[];let title=(n,t)=>smp?n+'. '+t:t;
 const add=(n,t,body)=>a.push(...section(title(n,t),body));
 a.push(H((smp?'Pertemuan '+(i+1):'Rencana pertemuan '+(Number(d.number||1)+i))+' · '+s.title),value('Tanggal / durasi / fokus',fmtDate(s.date)+'  ·  '+s.minutes+' menit  ·  '+s.focus));
 add('A','Topik dan materi esensial',s.title);add('B',d.type==='tlim'?'Sasaran program TLIM':'Capaian pembelajaran',d.cpText);
 a.push(value('Elemen dan acuan',d.cpLabel+' · '+d.cpSource));
 add('C','Metode / strategi pembelajaran',d.methods.join(', ')+'\n'+s.origin);add('D','Kata kunci',s.keywords);a.push(value('Lintas disiplin ilmu',s.cross));
 a.push(H(title('E','Learning Outcomes')),value('Tujuan pertemuan',s.goal),value('A · Sikap',s.att),value('S · Keterampilan',s.skill),value('K · Pengetahuan',s.know));
 a.push(H(title('F','Parallel Learning Outcomes')),value('A · Sikap',s.pa),value('S · Keterampilan',s.ps),value('K · Pengetahuan',s.pk));
 add('G','Performance Outcomes',s.performance);add('H','Islamic',s.islamic);add('I','Leadership','Habit '+(Number(d.habit)+1)+' · '+habits[d.habit]+'\n'+s.leadership);
 add('J','Media dan alat pembelajaran',s.media);add('K','Pertanyaan pemantik',s.prompt);
 a.push(H(title('L','Urutan kegiatan')),value('Kesiapan kelas',s.readiness),value('Dukungan dan diferensiasi',s.differentiation));
 for(const t of s.stages){a.push(h3(t.name+'  ·  '+t.min+' menit'),value('Readiness Increase',t.ready),value('Activity Facilitation',t.act),value('Reviewing Actively',t.review));}
 a.push(h3('Refleksi kelas'),...paras(s.reviewQs),h3('Penilaian pembelajaran'),...assess(s));add('M','After-Class Mission',s.mission);
 a.push(H(title('N','FIRST Checklist · refleksi setelah mengajar')),firstTable());
 add('O','Materi pembelajaran',s.material);a.push(H(title('P','Lembar kerja murid')),P('Nama ________________________    Kelas __________    Tanggal ______________'),h3('Lembar A'),...paras(s.worksheet),P('________________________________________________________________'),h3('Lembar B'),...paras(s.worksheetB),P('________________________________________________________________'));
 a.push(H(title('Q','Rubrik penilaian')),...rubrics(s),H(title('R','Lembar observasi')),...observing(s));
 a.push(H(title('S','Checklist asesmen formatif')),table(['Tahap','Metode / waktu','Fokus','Catatan pelaksanaan'],[['☐ Diagnostik','Tanya jawab · pembuka',s.diagnostic,''],['☐ Formatif 1',s.techS+' · kegiatan inti',s.formative,''],['☐ Formatif 2','Tinjauan hasil · penutup',s.indicator,'']],[1,1.2,2.4,1.2]),h3('Catatan dan tindak lanjut'),...paras(s.notes||'Catatan guru setelah pelaksanaan: ____________________________________'),...paras(s.follow));
 return a;
}
function tkParts(d,s){
 return [H('Tujuan pembelajaran'),...paras(s.goal),value('Elemen Fase Fondasi',d.cpLabel),...paras(d.cpText),value('Acuan',d.cpSource),value('A · Sikap',s.att),value('S · Keterampilan',s.skill),value('K · Pengetahuan',s.know),...section('Media dan alat',s.media),...section('Metode / strategi pembelajaran',d.methods.join(', ')),...section('Pertanyaan pemantik',s.prompt),H('Langkah-langkah kegiatan • Senin–Jumat'),table(['Waktu',...days],d.schedule.map(v=>[v.time,...v.days]),[.95,1,1,1,1,1]),...section('Montessori dan diferensiasi',s.tkArea+'\n'+s.differentiation),...section('Pembiasaan harian',s.tkRoutine),...section('Pembahasan topik dan kegiatan bermain',s.material),...section('Islamic',s.islamic),...section('Leadership dan tujuh kebiasaan',habits[d.habit]+' · '+s.leadership),...section('Closing, reviewing, dan misi rumah',s.mission),H('Penilaian perkembangan anak'),...paras(s.formative),...paras(s.tkEvidence),value('Dokumentasi dan ceklis',s.insS),...observing(s),value('Analisis capaian dan tindak lanjut',s.follow),value('Catatan modul dan RPP',s.notes||'________________________________________________________________')];
}
export async function makeDoc(d){
 const logo=await fetch('./assets/logo.png');if(!logo.ok)throw Error('Logo belum termuat. Coba unduh kembali.');const pic=new Uint8Array(await logo.arrayBuffer());
 const sections=[P([R('SEKOLAH KREATIVA',{bold:true,color:navy,size:23})]),P([R(formats[d.type].tag.toUpperCase(),{color:blue,bold:true,size:19})]),new Paragraph({text:d.topic,heading:HeadingLevel.TITLE,spacing:{after:150}}),P([R('Modul ajar  /  '+d.subject+'  /  '+d.unit,{size:24,color:muted})]),table(['Identitas','Keterangan'],[['Fase / kelas',phase(d.grade)+' / '+d.grade],['Semester / tahun ajaran',d.semester+' / '+d.year],['Guru',d.teacher],['Tanggal mulai',fmtDate(d.date)],['Alokasi waktu',d.type==='tk'?d.minutes+' menit per hari × 5 hari':d.sessions.map(s=>s.minutes+' menit').join(' + ')],...(d.type==='tk'?[['Tema / topik / subtopik',[d.theme,d.topic,d.subtopic].filter(Boolean).join(' / ')],['Pekan',d.week]]:[['Pertemuan',d.type==='smp'?d.sessions.length+' pertemuan':d.number+' dari '+d.total]]),['Dimensi profil lulusan',d.dims.join(', ')],['Pilar Kreativa',d.pillars.join(', ')]],[1,2.6])];
 if(d.type==='smp')sections.push(H('Peta metode dan pertemuan bab'),value('Proyek akhir bab',d.project),table(['Kode / tanggal','Durasi','Fokus / metode','Capaian spesifik'],d.sessions.map((s,i)=>['M'+(i+1)+' · '+fmtDate(s.date),s.minutes+' menit',s.focus+' · '+d.methods.join(', '),s.goal]),[1,0.65,1.4,2]));
 if(d.type==='tk')sections.push(...tkParts(d,d.sessions[0]));else d.sessions.forEach((s,i)=>sections.push(...(i||d.type==='smp'?[br()]:[]),...sessionParts(d,s,i)));
 sections.push(H('Pengesahan'),P(d.place+', '+fmtDate(d.signed||d.date),{keepNext:true}),table(['Mengetahui, Kepala Sekolah','Guru '+(d.type==='tk'?'Kelas':'Pengampu')],[['\n\n'+(d.principal||'________________________')+(d.principalId?'\nNIP. '+d.principalId:''),'\n\n'+d.teacher+(d.teacherId?'\nNIP. '+d.teacherId:'')]],[1,1]));
 if(d.cpUrl&&/^https:\/\//i.test(d.cpUrl))sections.push(P([new ExternalHyperlink({link:d.cpUrl,children:[R('Buka sumber capaian pembelajaran',{color:navy,underline:{}})]})]));
 const doc=new Document({creator:d.teacher,title:'Modul Ajar · '+d.topic,styles:{default:{document:{run:{font:'Calibri',size:22,color:ink}}},paragraphStyles:[{id:'Title',name:'Title',basedOn:'Normal',run:{font:'Georgia',size:54,color:navy}},{id:'Heading2',name:'Heading 2',basedOn:'Normal',run:{font:'Georgia',size:30,color:navy,bold:true}}]},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1200,bottom:1080,left:1328,right:1328,header:400,footer:450}}},headers:{default:new Header({children:[P([new ImageRun({type:'png',data:pic,transformation:{width:38,height:30}}),R('     KREATIVA   /   MODUL AJAR',{size:17,bold:true,color:navy})],{border:{bottom:{color:'A9D044',size:12,style:BorderStyle.SINGLE,space:3}}})]})},footers:{default:new Footer({children:[P([R(d.unit+'   ·   '+d.year+'      /      ',{color:muted,size:18}),new TextRun({children:[PageNumber.CURRENT],size:18})],{alignment:AlignmentType.RIGHT})]})},children:sections}]});
 return Packer.toBlob(doc);
}

