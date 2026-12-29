const $=id=>document.getElementById(id);
let gasUrl='',pin='',scanner=null,scanning=false,lastToken='',lastScanAt=0,members=[];
const storedUrl=localStorage.getItem('swk_gas_url'); if(storedUrl)$('gasUrl').value=storedUrl;
function api(params){
  return new Promise((resolve,reject)=>{
    if(!gasUrl)return reject(new Error('URL Apps Script belum diisi.'));
    const cb='swkcb_'+Date.now()+'_'+Math.floor(Math.random()*100000);
    const script=document.createElement('script');const timer=setTimeout(()=>{cleanup();reject(new Error('Server tidak merespons. Periksa URL deployment /exec dan akses Anyone.'));},18000);
    function cleanup(){clearTimeout(timer);delete window[cb];script.remove();}
    window[cb]=data=>{cleanup();if(!data||!data.ok)reject(new Error(data?.error||'Permintaan gagal.'));else resolve(data);};
    const q=new URLSearchParams({...params,callback:cb,_:Date.now()});
    script.src=gasUrl+'?'+q.toString();script.onerror=()=>{cleanup();reject(new Error('Gagal memuat server Apps Script. Periksa URL /exec, deployment, dan koneksi internet.'));};
    document.body.appendChild(script);
  });
}
function message(el,text,type=''){el.textContent=text;el.className='message '+type;}
$('connectBtn').onclick=async()=>{
  gasUrl=$('gasUrl').value.trim();pin=$('pin').value.trim();
  if(!gasUrl.endsWith('/exec'))return message($('loginMsg'),'URL harus berupa URL Web App Apps Script yang berakhiran /exec.','error');
  if(!pin)return message($('loginMsg'),'Masukkan PIN pembina.','error');
  $('connectBtn').disabled=true;message($('loginMsg'),'Menghubungkan…');
  try{const r=await api({action:'stats',pin});localStorage.setItem('swk_gas_url',gasUrl);$('loginPanel').hidden=true;$('appPanel').hidden=false;message($('connection'),'Server terhubung','');await loadReport(r);}
  catch(e){message($('loginMsg'),e.message,'error');}finally{$('connectBtn').disabled=false;}
};
function switchTab(id){document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==id);document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));if(id==='memberView')loadMembers();if(id==='reportView')loadReport();}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
async function startScanner(){
  if(!window.Html5Qrcode)return message($('scanResult'),'Komponen pemindai belum termuat. Periksa koneksi internet lalu muat ulang.','error');
  if(!$('activity').value.trim())return message($('scanResult'),'Isi nama kegiatan terlebih dahulu.','error');
  if(!scanner)scanner=new Html5Qrcode('reader');
  try{await scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:240,height:240}},onDecoded,()=>{});scanning=true;message($('scanResult'),'Kamera aktif. Arahkan ke QR anggota.');}
  catch(e){message($('scanResult'),'Kamera tidak dapat dibuka. Izinkan akses kamera dan gunakan HTTPS. '+e,'error');}
}
async function stopScanner(){if(scanner&&scanning){try{await scanner.stop();}catch(e){}scanning=false;} }
async function onDecoded(decoded){
  const token=String(decoded).trim();const now=Date.now();if(token===lastToken&&now-lastScanAt<3000)return;lastToken=token;lastScanAt=now;
  try{const r=await api({action:'scan',pin,token,kegiatan:$('activity').value.trim(),petugas:$('officer').value.trim()||'Pembina'});
    const text=(r.duplicate?'SUDAH HADIR · ':'BERHASIL · ')+r.nama+' ('+r.nomor+')'+(r.waktu?' · '+r.waktu:'');
    message($('scanResult'),text,r.duplicate?'':'success');addRecent(text);
    if(r.wa&&!r.duplicate){const msg=`Assalamu'alaikum. Kami informasikan bahwa ${r.nama} telah tercatat HADIR pada kegiatan ${$('activity').value.trim()} tanggal ${r.tanggal} pukul ${r.waktu}. Saka Wira Kartika Koramil 0821/18 Tempursari.`;const a=document.createElement('a');a.href='https://wa.me/'+r.wa+'?text='+encodeURIComponent(msg);a.target='_blank';a.rel='noopener';a.textContent=' · Kirim WhatsApp orang tua';$('scanResult').appendChild(a);}
  }catch(e){message($('scanResult'),e.message,'error');}
}
function addRecent(t){const d=document.createElement('div');d.className='recent-item';d.textContent=new Date().toLocaleTimeString('id-ID')+' — '+t;$('lastScans').prepend(d);}
$('startScan').onclick=startScanner;$('stopScan').onclick=stopScanner;
$('memberForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const p={action:'addMember',pin};for(const [k,v] of f.entries())p[k]=v;
  try{const r=await api(p);message($('memberMsg'),r.message+' QR anggota dibuat.','success');e.target.reset();loadMembers();}catch(err){message($('memberMsg'),err.message,'error');}};
async function loadMembers(){try{const r=await api({action:'members',pin});members=r.members||[];renderMembers();}catch(e){message($('memberMsg'),e.message,'error');}}
function renderMembers(){const root=$('memberList');root.innerHTML='';if(!members.length){root.innerHTML='<p class="empty">Belum ada anggota. Tambahkan melalui formulir.</p>';return;}
  members.forEach(m=>{const card=document.createElement('div');card.className='member-card';const img=document.createElement('img');img.alt='QR '+m.NAMA;img.src='https://quickchart.io/qr?size=220&text='+encodeURIComponent(m.TOKEN_QR);const info=document.createElement('div');info.className='info';const b=document.createElement('b');b.textContent=m.NAMA;const small=document.createElement('small');small.textContent=(m.NOMOR_ANGGOTA||'')+' · '+(m.PANGKALAN||'');const btn=document.createElement('button');btn.textContent='Cetak Kartu';btn.onclick=()=>printCard(m);info.append(b,small,btn);card.append(img,info);root.append(card);});
}
function printCard(m){const qr='https://quickchart.io/qr?size=300&text='+encodeURIComponent(m.TOKEN_QR);const w=window.open('','_blank');if(!w)return alert('Izinkan pop-up untuk mencetak kartu.');w.document.write(`<!doctype html><html><head><title>Kartu ${escapeHtml(m.NAMA)}</title><style>body{font-family:Arial;text-align:center}.card{width:330px;border:2px solid #173b2b;border-radius:14px;padding:18px;margin:20px auto}.head{font-weight:bold;color:#173b2b}img{width:210px;height:210px}small{display:block;margin-top:5px}</style></head><body><div class="card"><div class="head">SAKA WIRA KARTIKA<br>KORAMIL 0821/18 TEMPURSARI</div><h3>${escapeHtml(m.NAMA)}</h3><small>Nomor Anggota: ${escapeHtml(m.NOMOR_ANGGOTA)}</small><img src="${qr}"><small>Tunjukkan QR ini kepada pembina saat absensi.</small></div><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();}
function escapeHtml(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function loadReport(existing){try{const r=existing||await api({action:'stats',pin});$('stats').innerHTML=`<div class="stat"><b>${r.totalMembers}</b><span>Anggota aktif</span></div><div class="stat"><b>${r.todayCount}</b><span>Catatan hadir hari ini</span></div>`;}catch(e){$('stats').textContent=e.message;}}
$('refreshReport').onclick=()=>loadReport();
$('changePin').onclick=async()=>{try{const r=await api({action:'updatePin',pin,newPin:$('newPin').value});pin=$('newPin').value;$('newPin').value='';message($('settingMsg'),r.message,'success');}catch(e){message($('settingMsg'),e.message,'error');}};
$('disconnect').onclick=async()=>{await stopScanner();localStorage.removeItem('swk_gas_url');location.reload();};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
