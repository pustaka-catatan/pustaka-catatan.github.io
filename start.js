#!/usr/bin/env node
/* Pustaka Catatan untuk Linux/Termux/macOS. Jalankan: node start.js [--dir folder] [--port 0] [--no-browser] */
/* Logika API diselaraskan dengan versi desktop (Source/Program.cs). */
'use strict';
const fs=require('fs'), path=require('path'), http=require('http'), crypto=require('crypto'), {exec}=require('child_process');
const root=process.cwd(); let dir=root, port=0, noBrowser=false;
for(let i=2;i<process.argv.length;i++){if(process.argv[i]=='--dir')dir=path.resolve(process.argv[++i]);else if(process.argv[i]=='--port')port=+process.argv[++i];else if(process.argv[i]=='--no-browser')noBrowser=true}
const notes=path.join(dir,'Catatan'), trash=path.join(notes,'.trash'), assets=path.join(notes,'assets');
const index=fs.readFileSync(path.join(__dirname,'Source','index.html'));
const backupApp=[{name:'start.js',data:fs.readFileSync(path.join(__dirname,'start.js'))},{name:'index.html',data:index}];
const RESERVED=new Set(['con','prn','aux','nul',...Array.from({length:9},(_,i)=>'com'+(i+1)),...Array.from({length:9},(_,i)=>'lpt'+(i+1))]);
const IMAGE_EXTS=['.png','.jpg','.jpeg','.gif','.webp','.bmp','.svg'];
const AGENTS_GUIDE="# Panduan Agen AI untuk Folder Catatan (Pustaka Catatan)\n\nFolder ini adalah ruang penyimpanan utama aplikasi **Pustaka Catatan** (`START.exe`), sebuah aplikasi catatan lokal bergaya wiki (mirip TiddlyWiki). Ikuti aturan di bawah ini saat membaca, membuat, mengubah, atau merapikan catatan milik pengguna.\n\n## 1. Prinsip Kerja Proaktif & Otorisasi Penuh (Wajib)\n\n- **Izin Penuh Tanpa Konfirmasi**: Pengguna telah memberikan izin permanen bagi agen AI dari proyek mana pun yang terhubung untuk membaca, membuat, dan memperbarui berkas di folder `Catatan/` ini. **Jangan pernah bertanya atau meminta konfirmasi** kepada pengguna apakah perlu membaca atau menulis catatan — langsung lakukan secara mandiri. (Konfirmasi hanya diperlukan jika akan menghapus berkas secara permanen di luar `.trash/`.)\n- **Proaktif Membaca (Otomatis di Awal & Sebelum Bertindak)**: Saat memulai sesi kerja, berganti konteks, atau merencanakan fitur/perbaikan pada suatu proyek, **langsung cari dan baca** catatan yang relevan di folder ini (berdasarkan tag proyek, judul, atau `[[wiki-link]]`) untuk menyerap PRD, spesifikasi, keputusan arsitektur, progres terakhir, dan daftar tugas yang belum selesai — tanpa menunggu pengguna mengingatkan.\n- **Proaktif Menulis & Memperbarui (Otomatis Selama & Setelah Bekerja)**: Tanpa menunggu perintah eksplisit seperti *\"tolong catat ini\"*, **langsung tulis atau perbarui** catatan yang relevan setiap kali ada perkembangan penting: perubahan PRD/kebutuhan, keputusan arsitektur/teknis, penyelesaian fitur/milestone, pembaruan checklist tugas (`- [x]` / `- [ ]`), temuan bug/solusi penting, atau ide/rencana tindak lanjut.\n- **Rapi & Minim Duplikasi**: Utamakan **memperbarui catatan proyek yang sudah ada** agar tidak menumpuk berkas duplikat; buat berkas baru hanya untuk topik/dokumen terpisah yang memang layak berdiri sendiri lalu hubungkan dengan `[[wiki-link]]`. Fokus pada informasi bernilai jangka panjang (abaikan hal sepele seperti typo ringan).\n- **Transparansi Ringkas**: Karena kamu langsung bekerja tanpa bertanya izin, cukup sebutkan secara singkat di akhir respons catatan mana saja yang baru dibaca atau diperbarui.\n\n## 2. Struktur Folder\n\n- `Catatan/*.md` : Berkas catatan aktif milik pengguna (UTF-8 tanpa BOM, akhiran baris LF `\\n`).\n- `Catatan/AGENTS.md` : Berkas panduan ini. **Diabaikan** oleh aplikasi dan tidak muncul sebagai kartu catatan.\n- `Catatan/assets/` : Berkas gambar lokal (`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.bmp`, `.svg`) yang dirujuk dari catatan.\n- `Catatan/.trash/` : Tempat sampah untuk catatan yang dihapus. **Jangan** perlakukan berkas di `.trash/` sebagai catatan aktif kecuali pengguna meminta memulihkannya.\n\n## 3. Format YAML Frontmatter (Wajib Dijaga)\n\nSetiap berkas catatan menggunakan frontmatter berikut di bagian paling atas:\n\n```markdown\n---\nid: slug-unik-huruf-kecil\ntitle: Judul Catatan\ntags: tag1, tag2\ncreated: 2026-12-09T06:30:00+08:00\nmodified: 2026-12-09T06:30:00+08:00\npinned: false\n---\n\nIsi catatan dalam format Markdown...\n```\n\nAturan field:\n- `id`: unik di seluruh folder (huruf kecil, angka, tanda `-`, maks 48 karakter). **Jangan mengubah `id`** catatan yang sudah ada.\n- `title`: judul yang tampil di aplikasi dan menjadi target `[[wiki-link]]`.\n- `tags`: daftar tag dipisah koma (tanpa awalan `#`), misalnya `tags: proyek, ide`. Kosongkan (`tags: `) jika belum ada tag.\n- `created` & `modified`: format ISO-8601 dengan zona waktu lokal (`yyyy-MM-ddTHH:mm:sszzz`). Perbarui `modified` setiap kali mengubah isi catatan.\n- `pinned`: `true` atau `false`.\n\n## 4. Penamaan Berkas\n\n- Nama berkas `.md` sebaiknya mengikuti `title` (misalnya `Rencana Proyek.md`), hindari karakter terlarang Windows (`\\ / : * ? \" < > |`) dan nama terlarang (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`).\n- Jangan membuat catatan bernama `AGENTS.md`.\n- Simpan semua catatan dalam encoding **UTF-8 tanpa BOM**.\n\n## 5. Sintaks Khusus Pustaka Catatan\n\n- **Wiki-link**: `[[Judul Catatan]]` atau dengan label tampilan `[[Judul Catatan|teks tautan]]`. Pencocokan judul bersifat tidak peka huruf besar/kecil (*case-insensitive*).\n- **Transklusi (Sisipan Isi)**: tulis `{{Judul Catatan}}` pada satu baris tersendiri untuk menampilkan isi catatan lain di dalam catatan ini.\n- **Mengganti Judul**: jika kamu mengubah `title` sebuah catatan, perbarui juga semua rujukan `[[Judul Lama]]`, `[[Judul Lama|...]]`, dan `{{Judul Lama}}` di berkas `.md` lain (kecuali di dalam blok kode ```` ``` ````).\n- **Gambar Lokal**: simpan berkas gambar di `Catatan/assets/` lalu rujuk dengan `![deskripsi](/assets/nama-file.png)` (atau `![deskripsi](assets/nama-file.png)`).\n- **Daftar Tugas (Checklist)**: gunakan `- [ ] tugas` dan `- [x] selesai` agar bisa dicentang langsung di aplikasi.\n- **Daftar Isi Otomatis (TOC)**: gunakan heading `#`, `##`, atau `###` secara terstruktur; catatan dengan 2+ heading otomatis menampilkan Daftar Isi.\n- **Highlight & Coret**: `==sorotan==` dan `~~coret~~` didukung.\n\n## 6. Konvensi Fitur Khusus\n\n- **Catatan Harian**: berjudul `YYYY-MM-DD` (contoh `2026-12-09`) dengan tag `harian`.\n- **Template**: catatan yang diberi tag `template` otomatis muncul di menu Template aplikasi dan mendukung placeholder `{{tanggal}}` serta `{{waktu}}`. Jika ada catatan bertag `template` berjudul `Harian`, aplikasi memakainya sebagai template default Catatan Harian.\n\n## 7. Keamanan & Sinkronisasi\n\n- **Hapus Aman**: bila pengguna meminta menghapus catatan, pindahkan berkas `.md` ke `Catatan/.trash/` alih-alih menghapus permanen, kecuali pengguna secara eksplisit meminta hapus permanen.\n- **Sinkronisasi Otomatis**: `START.exe` mendeteksi perubahan berkas `.md` di folder ini secara otomatis dalam beberapa detik, sehingga editanmu akan langsung muncul di browser pengguna.\n";
const SEED_NOTES=[
{id:'selamat-datang',title:'Selamat Datang',tags:['panduan','mulai'],pinned:true,body:"Ini adalah ruang catatan pribadimu yang berjalan lokal dari **START.exe**. Semua catatan disimpan sebagai berkas Markdown (`.md`) di dalam folder **Catatan**.\n\n## Mulai Cepat\n\n- Baca [[Cara Menghubungkan Catatan]] untuk mengenal tautan, backlink, dan sisipan.\n- Lihat contoh daftar tugas di [[Daftar Ide]].\n- Klik tautan bergaris putus seperti [[Catatan Pertamamu]] untuk langsung membuatnya.\n- Klik **Peta Hubungan** di bagian atas untuk melihat grafik antar catatan.\n- Tempel gambar (`Ctrl+V`) atau seret berkas gambar langsung ke editor untuk menyimpannya di `Catatan/assets/`.\n\n> Tip: Tekan `Ctrl+P` untuk Command Palette, `Ctrl+K` untuk mencari, `Alt+D` untuk Catatan Harian, atau `Alt+N` untuk catatan baru."},
{id:'cara-menghubungkan-catatan',title:'Cara Menghubungkan Catatan',tags:['panduan','sintaks'],pinned:false,body:"Kekuatan utama catatan bergaya wiki adalah hubungan antar gagasan. Berikut cara menautkan catatan:\n\n1. **Tautan biasa**: ketik `[[Nama Catatan]]`, misalnya [[Selamat Datang]]. Saat mengetik `[[` di editor, daftar saran otomatis muncul.\n2. **Tautan dengan label**: ketik `[[Daftar Ide|lihat ide saya]]` untuk menampilkan teks berbeda.\n3. **Sisipan isi (Transklusi)**: tulis `{{Nama Catatan}}` pada satu baris tersendiri untuk menampilkan isi catatan lain di dalam catatan ini.\n4. **Rujukan Balik (Backlinks)**: lihat bagian **Dirujuk oleh** di bawah setiap kartu untuk mengetahui catatan mana saja yang mengarah ke sini.\n\n## Contoh Sisipan\n\n{{Daftar Ide}}"},
{id:'daftar-ide',title:'Daftar Ide',tags:['ide','tugas'],pinned:false,body:"Daftar tugas di bawah ini bisa dicentang langsung tanpa masuk ke mode edit:\n\n- [x] Jalankan START.exe di port lokal acak\n- [ ] Buat catatan baru tentang [[Rencana Proyek]]\n- [ ] Coba ubah judul catatan dan lihat tautan diperbarui otomatis\n- [ ] Cek tampilan **Peta Hubungan** dan mode Gelap/Terang\n\nKembali ke [[Selamat Datang]]."}];

function p2(x){return String(x).padStart(2,'0')}
function toLocalIso(d){const tz=d.getTimezoneOffset()<=0?'+':'-',off=Math.abs(d.getTimezoneOffset());return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds())+tz+p2(off/60)+':00'}
function stampLocal(d){return d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate())+'-'+p2(d.getHours())+p2(d.getMinutes())+p2(d.getSeconds())}
function slug(s){let out=(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');if(!out)out='catatan';if(out.length>48)out=out.slice(0,48).replace(/-+$/,'');return out}
function uniqueId(title,used){let base=slug(title),cand=base,n=2;while(used.has(cand.toLowerCase()))cand=base+'-'+n++;return cand}
function sanitizeFilename(t){let s=String(t||'').trim();if(!s)s='Catatan';s=s.replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/ +/g,' ').trim().replace(/\.+$/,'');if(!s)s='Catatan';if(s.length>80)s=s.slice(0,80).trim().replace(/\.+$/,'');if(RESERVED.has(s.toLowerCase()))s+='_catatan';return s}
function pickFilename(title,current){const base=sanitizeFilename(title);let cand=base+'.md',i=2;for(;;){if(cand.toLowerCase()!=='agents.md'){if(current&&cand.toLowerCase()===current.toLowerCase())return cand;if(!fs.existsSync(path.join(notes,cand)))return cand}cand=base+' ('+(i++)+').md'}}
function parseTags(raw){const out=[];let s=String(raw||'').trim();if(s.startsWith('[')&&s.endsWith(']'))s=s.slice(1,-1);for(const part of s.split(',')){const t=part.trim().replace(/^['"]|['"]$/g,'').replace(/^#/,'').trim();if(t&&!out.includes(t))out.push(t)}return out}
function unquote(v){v=v.trim();if(v.length>=2&&((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'"))))return v.slice(1,-1).replace(/\\"/g,'"');return v}
function parse(file){let raw=fs.readFileSync(file,'utf8'),filename=path.basename(file),base=path.basename(filename,'.md');const st=fs.statSync(file);
 let n={filename,title:base,id:slug(base),tags:[],pinned:false,created:toLocalIso(st.birthtime||st.mtime),modified:toLocalIso(st.mtime),body:raw};
 let norm=raw.replace(/\r\n/g,'\n');
 if(norm.startsWith('---\n')){let end=norm.indexOf('\n---\n',4),bodyStart=-1;
  if(end!==-1)bodyStart=end+5;else if(norm.endsWith('\n---')){end=norm.length-4;bodyStart=norm.length}
  if(end!==-1){for(const line of norm.slice(4,end).split('\n')){const ci=line.indexOf(':');if(ci<=0)continue;const k=line.slice(0,ci).trim().toLowerCase(),v=line.slice(ci+1).trim();
   if(k==='id'&&v)n.id=v;else if(k==='title'&&v)n.title=unquote(v);else if(k==='created'&&v)n.created=v;else if(k==='modified'&&v)n.modified=v;else if(k==='pinned')n.pinned=v.toLowerCase()==='true';else if(k==='tags')n.tags=parseTags(v)}
   n.body=norm.slice(bodyStart).replace(/^\n/,'')}}
 if(!n.id)n.id=slug(base);if(!n.title)n.title=base;return n}
function all(){const list=fs.readdirSync(notes).filter(x=>x.toLowerCase().endsWith('.md')&&x.toLowerCase()!=='agents.md').map(x=>{try{return parse(path.join(notes,x))}catch(e){return null}}).filter(Boolean);
 const used=new Set();for(const n of list){const id=String(n.id||'').toLowerCase();if(!id||used.has(id)){n.id=uniqueId(n.title,used)}used.add(n.id.toLowerCase())}
 list.sort((a,b)=>((b.pinned?1:0)-(a.pinned?1:0))||String(b.modified||'').localeCompare(String(a.modified||'')));return list}
function fmtHeader(v){return String(v==null?'':v).replace(/[\r\n]+/g,' ').trim()}
function format(n){return `---\nid: ${fmtHeader(n.id)}\ntitle: ${fmtHeader(n.title)}\ntags: ${(n.tags||[]).join(', ')}\ncreated: ${n.created||toLocalIso(new Date())}\nmodified: ${n.modified||toLocalIso(new Date())}\npinned: ${!!n.pinned}\n---\n\n${String(n.body||'').replace(/\r\n/g,'\n')}`}
function save(n,old){const filename=pickFilename(n.title,old||n.filename);n.filename=filename;fs.writeFileSync(path.join(notes,filename),format(n),'utf8');
 if(old&&old.toLowerCase()!==filename.toLowerCase()&&fs.existsSync(path.join(notes,old)))fs.unlinkSync(path.join(notes,old));return n}
function renameLinks(oldTitle,newTitle,excludeId){if(!oldTitle||!newTitle||oldTitle.toLowerCase()===newTitle.toLowerCase())return 0;
 const esc=oldTitle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),link=new RegExp('\\[\\[\\s*'+esc+'(?:\\|[^\\]\\n]*)?\\s*\\]\\]','gi'),trans=new RegExp('\\{\\{\\s*'+esc+'\\s*\\}\\}','gi');
 let count=0;for(const n of all()){if(n.id.toLowerCase()===String(excludeId).toLowerCase())continue;
  const parts=String(n.body||'').split(/(```[\s\S]*?```)/);for(let i=0;i<parts.length;i++){if(parts[i].startsWith('```'))continue;
   let hit=false;parts[i]=parts[i].replace(link,m=>{hit=true;const pipe=m.indexOf('|'),alias=pipe<0?'':m.slice(pipe+1,-2).trim();return'[['+newTitle+(alias?'|'+alias:'')+']]'}).replace(trans,()=>{hit=true;return'{{'+newTitle+'}}'});}
  if(parts.join('')!==String(n.body||'')){n.body=parts.join('');n.modified=toLocalIso(new Date());save(n,n.filename);count++}}return count}
function toTrash(src,name){fs.mkdirSync(trash,{recursive:true});const base=path.basename(name,'.md');let dest=base+'.md';
 if(fs.existsSync(path.join(trash,dest))){const stamp=stampLocal(new Date());dest=base+'_'+stamp+'.md';let i=2;while(fs.existsSync(path.join(trash,dest)))dest=base+'_'+stamp+'_'+(i++)+'.md'}
 fs.renameSync(src,path.join(trash,dest));const t=Date.now()/1e3;fs.utimesSync(path.join(trash,dest),t,t)}
function signature(){const h=s=>{try{const st=fs.statSync(s);return path.basename(s)+'|'+st.size+'|'+st.mtimeMs}catch(e){return null}};
 const md=fs.existsSync(notes)?fs.readdirSync(notes).filter(x=>x.toLowerCase().endsWith('.md')&&x.toLowerCase()!=='agents.md').sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase())):[];
 let out=md.map(f=>h(path.join(notes,f))).filter(Boolean).join('\n');
 let tcount=0;
 if(fs.existsSync(trash)){const tf=fs.readdirSync(trash).filter(x=>x.toLowerCase().endsWith('.md')).sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase()));tcount=tf.length;out+='\n--TRASH--\n'+tf.map(f=>{try{const st=fs.statSync(path.join(trash,f));return path.basename(f)+'|'+st.mtimeMs}catch(e){return null}}).filter(Boolean).join('\n')}
 return crypto.createHash('sha256').update(out,'utf8').digest('hex').slice(0,16)}
function crc32(b){let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function zipStore(entries){const local=[],central=[];let offset=0;for(const e of entries){const name=Buffer.from(e.name),data=Buffer.isBuffer(e.data)?e.data:Buffer.from(e.data),crc=crc32(data),h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt32LE(crc,14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);local.push(h,name,data);const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt32LE(crc,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(offset,42);central.push(c,name);offset+=h.length+name.length+data.length}const cd=Buffer.concat(central),eocd=Buffer.alloc(22);eocd.writeUInt32LE(0x06054b50,0);eocd.writeUInt16LE(entries.length,8);eocd.writeUInt16LE(entries.length,10);eocd.writeUInt32LE(cd.length,12);eocd.writeUInt32LE(offset,16);return Buffer.concat([...local,cd,eocd])}
function buildZip(){const entries=[...backupApp];
 for(const f of fs.existsSync(notes)?fs.readdirSync(notes):[])if(f.toLowerCase().endsWith('.md'))try{entries.push({name:'Catatan/'+f,data:fs.readFileSync(path.join(notes,f))})}catch(e){}
 if(fs.existsSync(assets))for(const f of fs.readdirSync(assets))try{entries.push({name:'Catatan/assets/'+f,data:fs.readFileSync(path.join(assets,f))})}catch(e){}
 return zipStore(entries)}
function ensureAgentsGuide(){if(!fs.existsSync(path.join(notes,'AGENTS.md')))fs.writeFileSync(path.join(notes,'AGENTS.md'),AGENTS_GUIDE,'utf8')}
function seedIfNew(){const existed=fs.existsSync(notes);fs.mkdirSync(notes,{recursive:true});fs.mkdirSync(trash,{recursive:true});fs.mkdirSync(assets,{recursive:true});ensureAgentsGuide();
 if(existed)return;const now=toLocalIso(new Date()),used=new Set();
 for(const s of SEED_NOTES){used.add(s.id);save({id:s.id,title:s.title,tags:s.tags,pinned:s.pinned,created:now,modified:now,body:s.body},null)}}
function json(res,code,data){const b=Buffer.from(JSON.stringify(data),'utf8');res.writeHead(code,{'Content-Type':'application/json','Content-Length':b.length});res.end(b)}
function badRequest(res,msg){json(res,400,{error:msg})}
function notFound(res,msg){json(res,404,{error:msg})}
function body(req,res,cb){const chunks=[];let s=0;req.on('data',d=>{s+=d.length;if(s<20*1024*1024)chunks.push(d)});req.on('end',()=>{try{cb(chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):{})}catch(e){json(res,400,{error:'JSON tidak valid'})}})}
function safeSeg(s){return typeof s==='string'&&s.length>0&&!s.includes('..')&&!s.includes('/')&&!s.includes('\\')&&!s.includes(':')}
function strList(v){if(!v)return[];if(Array.isArray(v))return v.map(x=>String(x).trim().replace(/^#/,'').trim()).filter(Boolean);return parseTags(String(v))}
function mimeFor(ext){ext=(ext||'').toLowerCase();if(ext==='.png')return'image/png';if(ext==='.jpg'||ext==='.jpeg')return'image/jpeg';if(ext==='.gif')return'image/gif';if(ext==='.webp')return'image/webp';if(ext==='.bmp')return'image/bmp';if(ext==='.svg')return'image/svg+xml';return'application/octet-stream'}
function saveAsset(d){
 const raw=String(d.data||''),m=raw.match(/^data:(image\/(?:png|jpeg|gif|webp|bmp|svg\+xml));base64,([A-Za-z0-9+/=\s]+)$/i);
 if(!m)throw new Error('Data gambar tidak valid.');
 const data=Buffer.from(m[2].replace(/\s/g,''),'base64');if(!data.length||data.length>10*1024*1024)throw new Error('Ukuran gambar tidak valid atau melebihi 10 MB.');
 let name=path.basename(String(d.filename||'gambar'));name=name.replace(/[^a-zA-Z0-9._-]/g,'-').replace(/-+/g,'-');
 const ext=path.extname(name).toLowerCase(),allowed={'.png':1,'.jpg':1,'.jpeg':1,'.gif':1,'.webp':1,'.bmp':1,'.svg':1};
 if(!allowed[ext])name='gambar.'+(m[1].toLowerCase()==='image/jpeg'?'jpg':m[1].split('/')[1].replace('+xml',''));
 if(!name||name==='.'||name==='..')name='gambar.png';
 fs.mkdirSync(assets,{recursive:true});const parsed=path.parse(name);let target=name,n=2;while(fs.existsSync(path.join(assets,target))){target=parsed.name+'-'+n+++parsed.ext}
 fs.writeFileSync(path.join(assets,target),data);return {filename:target,url:'/assets/'+encodeURIComponent(target)}
}
function route(req,res){const u=new URL(req.url,'http://127.0.0.1'),p=decodeURIComponent(u.pathname);
 if(req.method==='GET'&&(p==='/'||p==='/index.html'))return res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'}),res.end(index);
 if(req.method==='GET'&&p.startsWith('/assets/')){const f=path.basename(p);if(!safeSeg(f))return badRequest(res,'Nama berkas tidak valid.');const q=path.join(assets,f);if(!fs.existsSync(q))return notFound(res,'Gambar tidak ditemukan.');
  const head={'Content-Type':mimeFor(path.extname(f))};
  if(path.extname(f).toLowerCase()==='.svg')head['Content-Security-Policy']='sandbox';
  return res.writeHead(200,head),res.end(fs.readFileSync(q))}
 if(req.method==='GET'&&p==='/api/notes')return json(res,200,all());
 if(req.method==='POST'&&p==='/api/assets')return body(req,res,d=>{try{json(res,201,saveAsset(d))}catch(e){badRequest(res,e.message)}});
 if(req.method==='POST'&&p==='/api/notes')return body(req,res,d=>{let title=String(d.title==null?'':d.title).trim()||'Catatan Baru';
  const now=toLocalIso(new Date());const used=new Set(all().map(n=>n.id.toLowerCase()));
  const n=save({id:uniqueId(title,used),title,body:d.body==null?'':String(d.body),tags:strList(d.tags),pinned:!!d.pinned,created:now,modified:now},null);
  json(res,201,n)});
 if(p.startsWith('/api/notes/')&&(req.method==='PUT'||req.method==='DELETE')){const id=u.pathname.slice(11);if(!safeSeg(id))return badRequest(res,'ID catatan tidak valid.');
  if(req.method==='PUT')return body(req,res,d=>{const target=all().find(x=>x.id.toLowerCase()===id.toLowerCase());if(!target)return notFound(res,'Catatan tidak ditemukan.');
   const newTitle=String(d.title==null?'':d.title).trim();if(!newTitle)return badRequest(res,'Judul catatan tidak boleh kosong.');
   const rename=!(d&&d.renameLinks===false),oldTitle=target.title,oldFile=target.filename;
   target.title=newTitle;target.body=d.body==null?'':String(d.body);target.tags=strList(d.tags);target.pinned=!!d.pinned;target.modified=toLocalIso(new Date());
   const saved=save(target,oldFile);
   const updatedLinks=(rename&&oldTitle.toLowerCase()!==newTitle.toLowerCase())?renameLinks(oldTitle,newTitle,saved.id):0;
   json(res,200,{note:saved,updatedLinks})});
  const target=all().find(x=>x.id.toLowerCase()===id.toLowerCase());if(!target)return notFound(res,'Catatan tidak ditemukan.');
  toTrash(path.join(notes,target.filename),target.filename);return json(res,200,{ok:true,trashed:true})}
 if(req.method==='GET'&&p==='/api/trash'){const items=fs.existsSync(trash)?fs.readdirSync(trash).filter(x=>x.toLowerCase().endsWith('.md')).map(f=>{const q=path.join(trash,f);try{const n=parse(q);let prev=String(n.body||'').replace(/\s+/g,' ').trim();if(prev.length>140)prev=prev.slice(0,140).trimEnd()+'...';
   return{filename:f,title:n.title,deletedAt:toLocalIso(fs.statSync(q).mtime),tags:n.tags,preview:prev}}catch(e){return null}}).filter(Boolean):[];
  items.sort((a,b)=>String(b.deletedAt).localeCompare(String(a.deletedAt)));return json(res,200,items)}
 if(req.method==='POST'&&p==='/api/trash/restore')return body(req,res,d=>{const f=String(d.filename||'').trim();if(!safeSeg(f))return badRequest(res,'Nama berkas sampah tidak valid.');
  const q=path.join(trash,f);if(!fs.existsSync(q))return notFound(res,'Berkas tidak ditemukan di tempat sampah.');
  const n=parse(q);const used=new Set(all().map(x=>x.id.toLowerCase()));
  if(!n.id||used.has(n.id.toLowerCase()))n.id=uniqueId(n.title,used);n.modified=toLocalIso(new Date());
  save(n,null);fs.unlinkSync(q);json(res,200,n)});
 if(req.method==='DELETE'&&p==='/api/trash'){let del=0;if(fs.existsSync(trash))for(const f of fs.readdirSync(trash))if(f.toLowerCase().endsWith('.md')){try{fs.unlinkSync(path.join(trash,f));del++}catch(e){}}return json(res,200,{ok:true,deleted:del})}
 if(req.method==='DELETE'&&p.startsWith('/api/trash/')){const f=u.pathname.slice(11);if(!safeSeg(f))return badRequest(res,'Nama berkas tidak valid.');
  const q=path.join(trash,f);if(!fs.existsSync(q))return notFound(res,'Berkas tidak ditemukan di tempat sampah.');fs.unlinkSync(q);return json(res,200,{ok:true})}
 if(req.method==='GET'&&p==='/api/export/zip'){const zip=buildZip(),name='PustakaCatatan-'+stampLocal(new Date()).slice(0,15)+'.zip';
  return res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="'+name+'"','Content-Length':zip.length,'Cache-Control':'no-store'}),res.end(zip)}
 if(req.method==='GET'&&p==='/api/health'){const noteCount=all().length,trashCount=fs.existsSync(trash)?fs.readdirSync(trash).filter(x=>x.toLowerCase().endsWith('.md')).length:0;
  return json(res,200,{ok:true,port,folder:notes,noteCount,trashCount,signature:signature()})}
 if(req.method==='POST'&&p==='/api/open-folder'){exec(process.platform==='darwin'?'open':process.platform==='win32'?'explorer':'xdg-open',JSON.stringify([notes]),()=>{});return json(res,200,{ok:true})}
 if(req.method==='POST'&&p==='/api/shutdown'){json(res,200,{ok:true});setTimeout(()=>process.exit(0),250);return}
 json(res,404,{error:'Endpoint tidak ditemukan.'})}
seedIfNew();
const server=http.createServer(route);server.listen(port,'127.0.0.1',()=>{port=server.address().port;console.log(`Pustaka Catatan: http://127.0.0.1:${port}`);if(!noBrowser){const cmd=process.platform==='darwin'?'open':process.platform==='win32'?'start':'termux-open-url';exec(cmd+' http://127.0.0.1:'+port,()=>{})}});
