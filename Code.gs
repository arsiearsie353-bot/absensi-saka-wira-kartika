/**
 * ABSENSI SAKA WIRA KARTIKA - KORAMIL 0821/18 TEMPURSARI
 * Backend Google Apps Script + Google Sheets.
 * Jalankan setupSistem() satu kali dari editor Apps Script.
 */
const APP = {
  NAME: 'ABSENSI SAKA WIRA KARTIKA',
  UNIT: 'KORAMIL 0821/18 TEMPURSARI',
  TZ: 'Asia/Jakarta',
  SHEET_MEMBERS: 'ANGGOTA',
  SHEET_ATTENDANCE: 'ABSENSI',
  SHEET_SETTINGS: 'PENGATURAN',
  DEFAULT_PIN: 'SWK2027GANTI'
};

function setupSistem() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Buka Apps Script dari Google Sheets (Extensions > Apps Script).');
  ss.setSpreadsheetTimeZone(APP.TZ);
  ensureSheet_(ss, APP.SHEET_MEMBERS, [
    'ID_ANGGOTA','TOKEN_QR','NAMA','NOMOR_ANGGOTA','PANGKALAN','KELAS','NO_WA_ORANG_TUA','STATUS','DIBUAT'
  ]);
  ensureSheet_(ss, APP.SHEET_ATTENDANCE, [
    'ID_ABSENSI','WAKTU','TANGGAL','JAM','ID_ANGGOTA','NAMA','NOMOR_ANGGOTA','KEGIATAN','STATUS','PETUGAS'
  ]);
  const sh = ensureSheet_(ss, APP.SHEET_SETTINGS, ['KUNCI','NILAI']);
  if (sh.getLastRow() < 2) {
    sh.appendRow(['PIN_PEMBINA', APP.DEFAULT_PIN]);
    sh.appendRow(['NAMA_SATUAN', APP.UNIT]);
  }
  [APP.SHEET_MEMBERS, APP.SHEET_ATTENDANCE, APP.SHEET_SETTINGS].forEach(n => {
    const s=ss.getSheetByName(n); s.setFrozenRows(1); s.getRange(1,1,1,s.getLastColumn()).setFontWeight('bold');
    s.autoResizeColumns(1,s.getLastColumn());
  });
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  Logger.log('SETUP SELESAI. Spreadsheet: ' + ss.getUrl());
  return ss.getUrl();
}

function ensureSheet_(ss, name, headers) {
  let sh=ss.getSheetByName(name);
  if (!sh) sh=ss.insertSheet(name);
  if (sh.getLastRow()===0) sh.appendRow(headers);
  return sh;
}

function doGet(e) {
  const p=(e && e.parameter) || {};
  const action=String(p.action || 'ping');
  let result;
  try {
    result=route_(action,p);
  } catch(err) {
    result={ok:false,error:String(err && err.message ? err.message : err)};
  }
  const json=JSON.stringify(result);
  const cb=String(p.callback || '');
  if (cb && /^[A-Za-z_$][0-9A-Za-z_$\.]{0,80}$/.test(cb)) {
    return ContentService.createTextOutput(cb+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function route_(action,p) {
  const ss=getDb_();
  if (action==='ping') return {ok:true,app:APP.NAME,unit:APP.UNIT,serverTime:new Date().toISOString()};
  if (action==='members') {
    requirePin_(p.pin);
    const rows=readObjects_(ss.getSheetByName(APP.SHEET_MEMBERS));
    return {ok:true,members:rows.filter(r=>String(r.STATUS||'AKTIF').toUpperCase()!=='NONAKTIF')};
  }
  if (action==='stats') {
    requirePin_(p.pin);
    const a=readObjects_(ss.getSheetByName(APP.SHEET_ATTENDANCE));
    const today=Utilities.formatDate(new Date(),APP.TZ,'yyyy-MM-dd');
    return {ok:true,totalMembers:readObjects_(ss.getSheetByName(APP.SHEET_MEMBERS)).filter(r=>String(r.STATUS||'AKTIF').toUpperCase()!=='NONAKTIF').length,
      todayCount:a.filter(r=>r.TANGGAL===today).length, recent:a.slice(-12).reverse()};
  }
  if (action==='addMember') {
    requirePin_(p.pin);
    const name=clean_(p.nama,100), number=clean_(p.nomor,40);
    if (!name || !number) throw new Error('Nama dan nomor anggota wajib diisi.');
    const sh=ss.getSheetByName(APP.SHEET_MEMBERS);
    const rows=readObjects_(sh);
    if (rows.some(r=>String(r.NOMOR_ANGGOTA).toLowerCase()===number.toLowerCase())) throw new Error('Nomor anggota sudah terdaftar.');
    const id='SWK-'+Utilities.getUuid().slice(0,8).toUpperCase();
    const token=Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'').slice(0,8);
    sh.appendRow([id,token,name,number,clean_(p.pangkalan,100),clean_(p.kelas,40),clean_(p.wa,25),'AKTIF',new Date()]);
    return {ok:true,message:'Anggota berhasil ditambahkan.',member:{id:id,token:token,nama:name,nomor:number}};
  }
  if (action==='scan') {
    requirePin_(p.pin);
    const token=clean_(p.token,100), activity=clean_(p.kegiatan,120), officer=clean_(p.petugas,80)||'Pembina';
    if (!token || !activity) throw new Error('QR dan nama kegiatan wajib diisi.');
    const members=readObjects_(ss.getSheetByName(APP.SHEET_MEMBERS));
    const m=members.find(r=>String(r.TOKEN_QR)===token && String(r.STATUS||'AKTIF').toUpperCase()!=='NONAKTIF');
    if (!m) throw new Error('QR tidak dikenali atau anggota tidak aktif.');
    const sh=ss.getSheetByName(APP.SHEET_ATTENDANCE);
    const now=new Date(), date=Utilities.formatDate(now,APP.TZ,'yyyy-MM-dd');
    const all=readObjects_(sh);
    const duplicate=all.some(r=>String(r.ID_ANGGOTA)===String(m.ID_ANGGOTA) && r.TANGGAL===date && String(r.KEGIATAN).toLowerCase()===activity.toLowerCase());
    if (duplicate) return {ok:true,duplicate:true,message:'Anggota sudah tercatat hadir untuk kegiatan ini hari ini.',nama:m.NAMA,nomor:m.NOMOR_ANGGOTA};
    const time=Utilities.formatDate(now,APP.TZ,'HH:mm:ss');
    sh.appendRow(['ABS-'+Utilities.getUuid().slice(0,8).toUpperCase(),now,date,time,m.ID_ANGGOTA,m.NAMA,m.NOMOR_ANGGOTA,activity,'HADIR',officer]);
    return {ok:true,duplicate:false,message:'ABSENSI BERHASIL DICATAT',nama:m.NAMA,nomor:m.NOMOR_ANGGOTA,waktu:time,tanggal:date,wa:normalizeWa_(m.NO_WA_ORANG_TUA)};
  }
  if (action==='updatePin') {
    requirePin_(p.pin);
    const next=clean_(p.newPin,40);
    if (next.length<6) throw new Error('PIN baru minimal 6 karakter.');
    setSetting_(ss,'PIN_PEMBINA',next);
    return {ok:true,message:'PIN pembina berhasil diubah.'};
  }
  throw new Error('Aksi tidak dikenal: '+action);
}

function getDb_() {
  let id=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) {
    const active=SpreadsheetApp.getActiveSpreadsheet();
    if (active) { id=active.getId(); PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID',id); }
  }
  if (!id) throw new Error('Database belum disiapkan. Jalankan setupSistem() dari editor Apps Script.');
  return SpreadsheetApp.openById(id);
}
function readObjects_(sh) {
  if (!sh || sh.getLastRow()<2) return [];
  const values=sh.getDataRange().getValues(), headers=values.shift();
  return values.filter(r=>r.some(v=>v!=='')).map(r=>{const o={};headers.forEach((h,i)=>o[h]=r[i] instanceof Date ? Utilities.formatDate(r[i],APP.TZ,'yyyy-MM-dd HH:mm:ss') : r[i]);return o;});
}
function requirePin_(pin) {
  const ss=getDb_(), actual=getSetting_(ss,'PIN_PEMBINA')||APP.DEFAULT_PIN;
  if (String(pin||'')!==String(actual)) throw new Error('PIN pembina salah.');
}
function getSetting_(ss,key) {
  const sh=ss.getSheetByName(APP.SHEET_SETTINGS); if(!sh)return '';
  const v=sh.getDataRange().getValues(); for(let i=1;i<v.length;i++)if(v[i][0]===key)return v[i][1]; return '';
}
function setSetting_(ss,key,value) {
  const sh=ss.getSheetByName(APP.SHEET_SETTINGS), v=sh.getDataRange().getValues();
  for(let i=1;i<v.length;i++)if(v[i][0]===key){sh.getRange(i+1,2).setValue(value);return;}
  sh.appendRow([key,value]);
}
function clean_(v,max){return String(v||'').replace(/[<>]/g,'').trim().slice(0,max);}
function normalizeWa_(v){let s=String(v||'').replace(/\D/g,'');if(s.startsWith('0'))s='62'+s.slice(1);return s;}
