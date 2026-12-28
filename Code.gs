/**
 * BACKEND GOOGLE APPS SCRIPT - ABSENSI SAKA WIRA KARTIKA
 * 1) Tempel seluruh kode ini di Code.gs.
 * 2) Ganti PIN_PEMBINA.
 * 3) Jalankan setupSistem() satu kali.
 * 4) Deploy sebagai Web app: Execute as Me, access Anyone.
 * 5) Salin URL /exec ke app.js pada GitHub Pages.
 */
const NAMA_SISTEM = "ABSENSI SAKA WIRA KARTIKA";
const PANGKALAN = "Koramil 0821/18 Tempursari";
const PIN_PEMBINA = "GANTI_PIN_ANDA"; // WAJIB GANTI sebelum digunakan
const PROP_ID = "ID_SPREADSHEET_ABSENSI";

function setupSistem() {
  const props = PropertiesService.getScriptProperties();
  let ss;
  const id = props.getProperty(PROP_ID);
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch(e) {} }
  if (!ss) {
    ss = SpreadsheetApp.create(NAMA_SISTEM + " - " + PANGKALAN);
    props.setProperty(PROP_ID, ss.getId());
  }
  makeSheet_(ss,"ANGGOTA",[
    "ID ANGGOTA","NAMA LENGKAP","SEKOLAH/PANGKALAN","KELAS",
    "WA ORANG TUA","TOKEN QR","LINK QR","GAMBAR QR","STATUS"
  ]);
  makeSheet_(ss,"ABSENSI",[
    "TIMESTAMP","TANGGAL","JAM","KEGIATAN","ID ANGGOTA",
    "NAMA ANGGOTA","SEKOLAH/PANGKALAN","KELAS","STATUS","WA ORANG TUA"
  ]);
  Logger.log("DATABASE: " + ss.getUrl());
  return ss.getUrl();
}
function makeSheet_(ss,name,headers) {
  let sh=ss.getSheetByName(name);
  if(!sh) sh=ss.insertSheet(name);
  if(sh.getLastRow()===0) {
    sh.getRange(1,1,1,headers.length).setValues([headers]);
    sh.getRange(1,1,1,headers.length).setFontWeight("bold")
      .setBackground("#173d2b").setFontColor("#ffffff");
    sh.setFrozenRows(1);
  }
}
function db_() {
  const id=PropertiesService.getScriptProperties().getProperty(PROP_ID);
  if(!id) throw new Error("Database belum dibuat. Jalankan setupSistem().");
  return SpreadsheetApp.openById(id);
}
function doGet(e) {
  const p=(e && e.parameter) ? e.parameter : {};
  const callback=String(p.callback||"");
  let result;
  try { result=route_(p); }
  catch(err) { result={ok:false,message:String(err.message||err)}; }
  const json=JSON.stringify(result);
  if(callback && /^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
    return ContentService.createTextOutput(callback+"("+json+");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}
function route_(p) {
  const action=String(p.action||"");
  if(action==="ping") return {ok:true,system:NAMA_SISTEM};
  if(action==="auth") return {ok:pinOK_(p.pin),message:pinOK_(p.pin)?"PIN benar":"PIN pembina salah"};
  if(action==="scan") return scan_(p);
  return {ok:false,message:"Aksi tidak dikenal."};
}
function pinOK_(pin) {
  if(PIN_PEMBINA==="GANTI_PIN_ANDA") return false;
  return String(pin||"")===PIN_PEMBINA;
}
function scan_(p) {
  if(!pinOK_(p.pin)) return {ok:false,message:"PIN pembina salah."};
  const token=String(p.token||"").trim().replace(/^SAKAWIRA:/,"");
  const activity=String(p.activity||"").trim();
  if(!token || !activity) return {ok:false,message:"QR dan nama kegiatan wajib diisi."};

  const lock=LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss=db_(), members=ss.getSheetByName("ANGGOTA"), logs=ss.getSheetByName("ABSENSI");
    const rows=members.getDataRange().getValues();
    let m=null;
    for(let i=1;i<rows.length;i++) {
      if(String(rows[i][5]).trim()===token) { m=rows[i]; break; }
    }
    if(!m) return {ok:false,message:"Anggota tidak ditemukan. Periksa QR dan database."};
    if(String(m[8]||"AKTIF").toUpperCase()!=="AKTIF")
      return {ok:false,message:"Status anggota tidak aktif."};

    const now=new Date(), tz="Asia/Jakarta";
    const date=Utilities.formatDate(now,tz,"yyyy-MM-dd");
    const time=Utilities.formatDate(now,tz,"HH:mm:ss");
    const data=logs.getDataRange().getValues();
    for(let i=1;i<data.length;i++) {
      const d=data[i][1] instanceof Date
        ? Utilities.formatDate(data[i][1],tz,"yyyy-MM-dd") : String(data[i][1]);
      if(d===date && String(data[i][3]).trim().toLowerCase()===activity.toLowerCase()
        && String(data[i][4])===String(m[0])) {
        return {ok:true,duplicate:true,message:"Sudah tercatat hadir",member:{id:m[0],name:m[1]},
          activity:activity,date:date,time:String(data[i][2]),whatsappUrl:waUrl_(m,date,time,activity)};
      }
    }
    const wa=normalizeWA_(m[4]);
    logs.appendRow([now,date,time,activity,m[0],m[1],m[2],m[3],"HADIR",wa]);
    return {ok:true,duplicate:false,member:{id:m[0],name:m[1]},activity:activity,
      date:date,time:time,whatsappUrl:waUrl_(m,date,time,activity)};
  } finally { lock.releaseLock(); }
}
function normalizeWA_(v) {
  let n=String(v||"").replace(/\D/g,"");
  if(n.startsWith("0")) n="62"+n.substring(1);
  else if(n.startsWith("8")) n="62"+n;
  return n;
}
function waUrl_(m,date,time,activity) {
  const wa=normalizeWA_(m[4]);
  if(!wa) return "";
  const msg="Assalamu’alaikum. Kami informasikan bahwa "+m[1]+
    " tercatat HADIR dalam kegiatan SAKA WIRA KARTIKA "+PANGKALAN+
    " ("+activity+") pada "+date+" pukul "+time+". Terima kasih.";
  return "https://wa.me/"+wa+"?text="+encodeURIComponent(msg);
}
function buatSemuaQR() {
  const sh=db_().getSheetByName("ANGGOTA"), data=sh.getDataRange().getValues();
  if(data.length<2) return "Belum ada anggota.";
  let count=0;
  for(let i=1;i<data.length;i++) {
    if(!data[i][1]) continue;
    let token=data[i][5];
    if(!token) { token=Utilities.getUuid().replace(/-/g,""); sh.getRange(i+1,6).setValue(token); }
    sh.getRange(i+1,7).setValue("SAKAWIRA:"+token);
    sh.getRange(i+1,8).setFormula('=IMAGE("https://quickchart.io/qr?size=200&text="&ENCODEURL(G'+(i+1)+'))');
    if(!data[i][8]) sh.getRange(i+1,9).setValue("AKTIF");
    count++;
  }
  return count+" QR anggota dibuat.";
}
function getDatabaseUrl() { return db_().getUrl(); }