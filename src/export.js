import {
  AlignmentType, Document, ExternalHyperlink, Footer, Header, ImageRun, Packer,
  PageNumber, PageOrientation, TextRun, VerticalAlign
} from 'docx';
import {days, first, formats, habits, phase} from './model';
import {bar, cell, colors, dataRow, frame, gap, headings, labelled, lines, pair, paragraph, run} from './word-form';

const page = {width:11906,height:16838};
const margin = {top:1840,bottom:895,left:910,right:910,header:350,footer:325};
const date = value => !value ? '—' : /^\d{4}-\d{2}-\d{2}$/.test(value)
  ? new Intl.DateTimeFormat('id-ID',{dateStyle:'long'}).format(new Date(value+'T12:00:00')) : value;
const centered = {alignment:AlignmentType.CENTER};
const field = name => new TextRun({children:[name],font:'Arial',size:18,color:colors.muted});
const filled = (name,value,span=1) => cell(labelled(name,value),{span,fill:colors.mist});
const group = (name,value) => paragraph([run(name+'   ',{bold:true,color:colors.navy}),run(value||'—')]);
const joined = items => items.filter(Boolean).join(', ') || '—';
function source(d) {
  const paragraphs=lines(d.cpSource);
  if(/^https:\/\//i.test(d.cpUrl||'')) paragraphs.push(paragraph([
    new ExternalHyperlink({link:d.cpUrl,children:[run('Buka dokumen acuan',{size:20,color:colors.blue,underline:{}})]})
  ]));
  return paragraphs;
}

function stationery(d,width,pic) {
  const control = [
    ['No. dokumen',d.controlNumber||'—'],['Tanggal berlaku',date(d.controlDate)],['Revisi',d.controlRevision||'—']
  ].map(([k,v])=>paragraph([run(k+'   ',{bold:true,size:18,color:colors.blue}),run(v,{size:18})],{spacing:{after:15,line:208}}));
  const header = frame(width,[.85,4.15,2.45],[{keep:true,cells:[
    cell([paragraph([new ImageRun({type:'png',data:pic,transformation:{width:52,height:43},
      altText:{title:'Sekolah Kreativa',description:'Logo Sekolah Kreativa',name:'Logo sekolah'}})],centered)],{align:VerticalAlign.CENTER}),
    cell([paragraph([run('YAYASAN ASPIRASI MUSLIMAH INDONESIA',{size:17,bold:true,color:colors.muted})]),
      paragraph([run('MODUL AJAR',{size:33,bold:true,color:colors.navy})],{spacing:{after:25,line:355}}),
      ...lines(d.unit,{size:20,bold:true,color:colors.blue})],{align:VerticalAlign.CENTER}),
    cell(control,{fill:colors.mist,align:VerticalAlign.CENTER})
  ]}]);
  const footer = frame(width,[3,1],[{cells:[
    cell([paragraph([run(d.subject+'   /   '+d.year,{size:18,color:colors.muted})])]),
    cell([paragraph([run('Halaman ',{size:18,color:colors.muted}),field(PageNumber.CURRENT),run(' dari ',{size:18}),field(PageNumber.TOTAL_PAGES)],{alignment:AlignmentType.RIGHT})])
  ]}]);
  return {headers:{default:new Header({children:[header]})},footers:{default:new Footer({children:[footer]})}};
}

function contents(d,width) {
  const blocks=[];
  function add(weights,rows,options={}) {
    if(blocks.length) blocks.push(gap(!!options.newPage));
    blocks.push(frame(width,weights,rows));
  }
  function detail(title,rows,options) {
    add([1.05,3.15],[bar(title,2,true),...rows.map(([name,body])=>pair(name,body))],options);
  }
  function matrix(title,labels,weights,rows,options) {
    add(weights,[bar(title,weights.length,true),headings(labels),...rows],options);
  }
  const tk=d.type==='tk', smp=d.type==='smp';
  const duration = tk ? d.minutes+' menit per hari, 5 hari' : d.sessions.map(s=>s.minutes+' menit').join(' + ');
  const titleCell = cell([
    paragraph([run((smp?'Judul bab':tk?'Modul mingguan':'Topik pembelajaran').toUpperCase(),{size:18,bold:true,color:colors.blue})],{keepNext:true}),
    ...lines(d.topic,{size:34,bold:true,color:colors.navy},{spacing:{before:20,after:30,line:380}})
  ],{span:4});
  add([1,1,1,1],[
    {cells:[titleCell]}, {cells:[filled('Fase / kelas',phase(d.grade)+' / '+d.grade),filled('Semester',d.semester),filled('Tahun ajaran',d.year),filled('Tanggal mulai',date(d.date))]},
    {cells:[filled('Nama guru',d.teacher,2),filled('Mata pelajaran / program',d.subject,2)]},
    {cells:[filled('Alokasi waktu',duration,2),filled(tk?'Pekan':'Pertemuan',tk?d.week:smp?d.sessions.length+' pertemuan':d.number+' dari '+d.total,2)]},
    ...(tk?[{cells:[filled('Tema',d.theme,2),filled('Subtopik',d.subtopic,2)]}]:[])
  ]);
  if(smp){
    detail('Rancangan bab',[['Proyek akhir bab',d.project],['Dimensi profil lulusan',joined(d.dims)],['Pilar Kreativa',joined(d.pillars)]]);
    matrix('Peta metode dan pertemuan bab',['Kode / tanggal','Durasi','Fokus / metode','Capaian spesifik'],[1.05,.75,1.6,2.7],
      d.sessions.map((s,i)=>dataRow(['M'+(i+1)+'\n'+date(s.date),s.minutes+' menit',s.focus+'\n'+joined(d.methods),s.goal],21)));
  }
  if(tk){
    const s=d.sessions[0];
    detail('Tujuan dan acuan pembelajaran',[['Dimensi profil lulusan',joined(d.dims)],['Pilar Kreativa',joined(d.pillars)],
      ['Tujuan pembelajaran',s.goal],['Elemen Fase Fondasi',d.cpLabel],['Capaian pembelajaran',d.cpText],['Dokumen acuan',source(d)],
      ['Hasil belajar',[group('Sikap',s.att),group('Keterampilan',s.skill),group('Pengetahuan',s.know)]]]);
    detail('Persiapan pembelajaran',[['Media dan alat',s.media],['Metode / strategi',joined(d.methods)],['Pertanyaan pemantik',s.prompt]]);
    matrix('Pelaksanaan pembelajaran mingguan',['Waktu',...days],[.76,1.12,1.12,1.12,1.12,1.12],
      d.schedule.map(block=>dataRow([block.time,...block.days],22)));
    detail('Pendampingan selama kegiatan',[['Area Montessori',s.tkArea],['Diferensiasi',s.differentiation],['Pembiasaan harian',s.tkRoutine],
      ['Pembahasan topik dan kegiatan bermain',s.material],['Islamic',s.islamic],['Leadership dan tujuh kebiasaan',habits[d.habit]+'\n'+s.leadership],
      ['Closing, reviewing, dan misi rumah',s.mission]]);
    detail('Penilaian perkembangan anak',[['Pengamatan selama kegiatan',s.formative],['Bukti perkembangan anak',s.tkEvidence],['Dokumentasi dan ceklis',s.insS],['Fokus observasi',s.indicator]]);
    observation('Lembar observasi perkembangan anak');
    detail('Catatan pembelajaran',[['Analisis capaian dan tindak lanjut',s.follow],['Catatan modul dan RPP',s.notes||' ']]);
  } else d.sessions.forEach(session);
  function observation(title) {
    matrix(title,['Nama murid','Perilaku atau hasil kerja','Bantuan','Catatan tindak lanjut'],[1.2,2,.95,1.8],
      Array.from({length:5},()=>({minHeight:385,cells:Array.from({length:4},()=>cell([]))})));
  }
  function session(s,i) {
    const name=(letter,text)=>smp?letter+'. '+text:text;
    const no=smp?i+1:Number(d.number||1)+i;
    const sessionTitle='Pertemuan '+no+(smp?'   /   '+s.title:'');
    add([1.8,1.15],[bar(sessionTitle,2,true),{cells:[filled('Tanggal dan durasi',date(s.date)+'   /   '+s.minutes+' menit'),filled('Fokus',s.focus)]},
      {cells:[
        cell([...labelled(name('A','Topik dan materi esensial'),s.title),...(smp?[]:[...labelled('Dimensi profil lulusan',joined(d.dims)),...labelled('Pilar Kreativa',joined(d.pillars))]),
          ...labelled(name('B',d.type==='tlim'?'Sasaran program TLIM':'Capaian pembelajaran'),d.cpText),...labelled('Elemen',d.cpLabel)]),
        cell([...labelled(name('C','Metode / strategi pembelajaran'),joined(d.methods)),...labelled('Rujukan metode',s.origin),...labelled('Dokumen acuan',d.cpSource),
          ...(d.cpUrl?source(d).slice(1):[])])
      ]}
    ]);
    detail('Rancangan pembelajaran',[
      [name('D','Kata kunci'),s.keywords],['Lintas disiplin ilmu',s.cross],
      [name('E','Learning Outcomes'),[...labelled('Tujuan pertemuan',s.goal),group('A. Sikap',s.att),group('S. Keterampilan',s.skill),group('K. Pengetahuan',s.know)]],
      [name('F','Parallel Learning Outcomes'),[group('A. Sikap',s.pa),group('S. Keterampilan',s.ps),group('K. Pengetahuan',s.pk)]],
      [name('G','Performance Outcomes'),s.performance],[name('H','Islamic'),s.islamic],[name('I','Leadership'),['Habit '+(Number(d.habit)+1)+'   /   '+habits[d.habit],s.leadership].join('\n')],
      [name('J','Media dan alat pembelajaran'),s.media],[name('K','Pertanyaan pemantik'),s.prompt]
    ]);
    detail(name('L','Urutan kegiatan'),[['Kesiapan kelas',s.readiness],['Dukungan dan diferensiasi',s.differentiation]]);
    matrix('Langkah pembelajaran',['Nama kegiatan','Durasi','Langkah kegiatan'],[1,.65,3.8],s.stages.map(t=>({
      cells:[cell(lines(t.name,{bold:true,color:colors.navy})),cell(lines(t.min+' menit')),cell([
        group('Readiness Increase',t.ready),group('Activity Facilitation',t.act),group('Reviewing Actively',t.review)
      ])]
    })));
    detail('Refleksi dan misi rumah',[['Refleksi kelas',s.reviewQs],[name('M','After-Class Mission'),s.mission]]);
    detail('Penilaian pembelajaran',[['Awal / diagnostik',s.diagnostic],['Proses / formatif',s.formative],['Akhir / sumatif',s.summative],['Parallel LO',s.parallel]]);
    matrix('Teknik dan instrumen',['Ranah','Teknik','Instrumen'],[1,1.25,1.7],[
      ['Sikap spiritual dan sosial',s.techA,s.insA],['Keterampilan',s.techS,s.insS],['Pengetahuan',s.techK,s.insK]
    ].map(r=>dataRow(r)));
    matrix(name('N','FIRST Checklist'),['Prinsip','Praktik guru setelah mengajar','Cek'],[1.7,3.1,.46],first.map(([a,b,c])=>({
      cells:[cell([paragraph([run(a+'   ',{size:20,bold:true,color:colors.navy}),run(b,{size:20})])]),cell(lines(c,{size:21})),
        cell([paragraph([run('☐',{font:'Segoe UI Symbol',size:24})],centered)])]
    })));
    add([1],[bar(name('O','Materi pembelajaran'),1,true),{cells:[cell(lines(s.material))]}]);
    add([1,1,1],[bar(name('P','Lembar kerja murid'),3,true),
      {cells:[cell(labelled(d.subject,s.title),{span:3})]},
      {cells:[filled('Nama',' '),filled('Kelas',' '),filled('Tanggal',' ')]},
      ...[['Lembar A',s.worksheet],['Lembar B',s.worksheetB]].flatMap(([label,task])=>[
        {cells:[cell([paragraph([run(label,{size:20,bold:true,color:colors.blue})],{keepNext:true}),...lines(task,{}, {keepNext:true})],{span:3,fill:colors.mist})]},
        {minHeight:3250,cells:[cell([paragraph([run('Jawaban',{size:18,color:colors.muted})])],{span:3})]}
      ])],{newPage:true});
    const scales=['4. Sangat baik','3. Baik','2. Berkembang','1. Perlu bimbingan'];
    matrix(name('Q','Rubrik penilaian'),['Ranah dan kriteria',...scales],[1.55,1,1,1,1],[
      dataRow(['Sikap\n'+s.att,'Konsisten serta membantu teman.','Tampak tanpa arahan.','Tampak setelah diingatkan.','Memerlukan pendampingan.'],21),
      dataRow(['Keterampilan\n'+s.skill,...s.rubric],21),dataRow(['Pengetahuan\n'+s.indicator,...s.rubric],21),
      {cells:[cell(lines('Nilai = jumlah skor yang diperoleh ÷ skor maksimum yang dinilai × 100. Catat ranah yang belum diamati.',{size:20}),{span:5,fill:colors.mist})]}
    ],{newPage:true});
    detail(name('R','Lembar observasi'),[['Fokus pengamatan',s.indicator]]);
    observation('Pencatatan hasil observasi');
    matrix(name('S','Checklist asesmen formatif'),['Tahap','Metode / waktu','Fokus','Catatan pelaksanaan'],[1,1.2,2,1.25],[
      ['☐ Diagnostik','Tanya jawab saat pembukaan',s.diagnostic,' '],['☐ Formatif 1',s.techS+' saat kegiatan inti',s.formative,' '],
      ['☐ Formatif 2','Tinjauan hasil saat penutup',s.indicator,' ']
    ].map(r=>dataRow(r,21)));
    detail('Catatan dan tindak lanjut',[['Catatan guru',s.notes||' '],['Tindak lanjut',s.follow]]);
  }
  const signer=(role,person,id)=>cell([
    paragraph([run(role,{bold:true,color:colors.navy,size:21})],centered),
    paragraph([run(person||'________________________',{size:22})],{...centered,spacing:{before:780,after:0,line:242}}),
    ...(id?[paragraph([run('NIP. '+id,{size:20})],centered)]:[])
  ]);
  add([1,1],[bar('Pengesahan',2),{cells:[cell(lines([d.place,date(d.signed||d.date)].filter(Boolean).join(', '),{size:21},{keepNext:true}),{span:2})]},
    {keep:true,cells:[signer('Mengetahui, Kepala Sekolah',d.principal,d.principalId),signer(tk?'Guru Kelas':'Guru Pengampu',d.teacher,d.teacherId)]}]);
  return blocks;
}

export async function makeDoc(d) {
  const response=await fetch('./assets/logo-dokumen.png');
  if(!response.ok)throw Error('Logo dokumen belum termuat. Coba unduh kembali.');
  const pic=new Uint8Array(await response.arrayBuffer());
  const landscape=d.type==='tk',width=(landscape?page.height:page.width)-margin.left-margin.right;
  const doc=new Document({
    creator:d.teacher,title:'Modul Ajar '+d.topic,
    styles:{default:{document:{run:{font:'Arial',size:22,color:colors.ink}}}},
    sections:[{
      properties:{page:{size:{...page,orientation:landscape?PageOrientation.LANDSCAPE:PageOrientation.PORTRAIT},margin}},
      ...stationery(d,width,pic),children:contents(d,width)
    }]
  });
  return Packer.toBlob(doc);
}

