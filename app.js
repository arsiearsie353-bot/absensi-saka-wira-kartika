/* PWA Absensi SAKA WIRA KARTIKA
   Ganti GAS_URL dengan URL deployment Web App Google Apps Script.
*/
const GAS_URL = "https://script.google.com/macros/s/AKfycbwVPi4csXfDvUAhF63eWInRZ1Vt1Ei7tklePP9uyw31I8Mmb2ieMuFz4iXAK0yMXItETg/exec";
const $ = (id) => document.getElementById(id);
let scanner = null, scanning = false, busy = false, currentWa = "";
let installPrompt = null;

function setMessage(text, error=false) {
  $("message").textContent = text;
  $("message").style.background = error ? "#fff0ee" : "#f0f5f1";
}
function jsonp(params) {
  return new Promise((resolve,reject)=>{
    if (!GAS_URL.startsWith("https://script.google.com/macros/s/") || GAS_URL.includes("TEMPEL_")) {
      reject(new Error("URL Google Apps Script belum diatur di app.js."));
      return;
    }
    const cb = "cb_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    const timeout = setTimeout(()=>finish(new Error("Server tidak merespons. Periksa internet dan URL Apps Script.")),20000);
    function finish(err,data) {
      clearTimeout(timeout); delete window[cb]; script.remove();
      err ? reject(err) : resolve(data);
    }
    window[cb] = data => finish(null,data);
    const query = new URLSearchParams({...params, callback:cb, _:Date.now()});
    script.src = GAS_URL + "?" + query.toString();
    script.onerror = ()=>finish(new Error("Gagal menghubungi server Apps Script."));
    document.body.appendChild(script);
  });
}
async function checkServer() {
  try {
    const r = await jsonp({action:"ping"});
    $("connection").textContent = r.ok ? "Server terhubung" : "Server bermasalah";
  } catch(e) { $("connection").textContent = "Belum terhubung"; }
}
function getToken(raw) {
  const value = String(raw || "").trim();
  return value.startsWith("SAKAWIRA:") ? value.slice(9) : value;
}
async function startScanner() {
  const pin = $("pin").value.trim(), activity = $("activity").value.trim();
  if (!pin || !activity) { setMessage("PIN pembina dan nama kegiatan wajib diisi.",true); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setMessage("Browser tidak mendukung kamera. Buka aplikasi melalui HTTPS di Chrome Android.",true); return;
  }
  try {
    setMessage("Memeriksa PIN pembina…");
    const auth = await jsonp({action:"auth",pin});
    if (!auth.ok) throw new Error(auth.message || "PIN pembina salah.");
    if (!scanner) scanner = new Html5Qrcode("reader");
    await scanner.start({facingMode:"environment"},{fps:10,qrbox:{width:230,height:230}},onScan,()=>{});
    scanning = true;
    $("startBtn").disabled = true; $("stopBtn").disabled = false;
    setMessage("Kamera aktif. Arahkan ke QR anggota.");
  } catch(e) { setMessage(e.message || String(e),true); }
}
async function onScan(decodedText) {
  if (busy) return;
  busy = true; currentWa = ""; $("waBtn").classList.add("hidden");
  try { await scanner.pause(true); } catch(e) {}
  setMessage("QR terbaca. Menyimpan absensi…");
  try {
    const r = await jsonp({
      action:"scan", token:getToken(decodedText),
      activity:$("activity").value.trim(), pin:$("pin").value.trim()
    });
    if (!r.ok) {
      $("result").classList.remove("hidden");
      $("result").textContent = r.message || "Absensi gagal.";
      setMessage("Tidak berhasil dicatat.",true);
    } else {
      $("result").classList.remove("hidden");
      $("result").textContent =
        "BERHASIL HADIR\nNama: " + r.member.name +
        "\nID: " + r.member.id +
        "\nKegiatan: " + r.activity +
        "\nTanggal: " + r.date + "\nJam: " + r.time;
      setMessage(r.duplicate ? "Anggota sudah tercatat hadir sebelumnya." : "Absensi berhasil disimpan.");
      currentWa = r.whatsappUrl || "";
      if (currentWa) $("waBtn").classList.remove("hidden");
    }
  } catch(e) { setMessage(e.message || String(e),true); }
  setTimeout(async()=>{
    busy = false;
    if (scanner && scanning) { try { await scanner.resume(); } catch(e) {} }
  },1800);
}
async function stopScanner() {
  if (scanner && scanning) {
    try { await scanner.stop(); } catch(e) {}
    scanning = false;
  }
  $("startBtn").disabled = false; $("stopBtn").disabled = true;
  setMessage("Kamera dihentikan.");
}
$("startBtn").addEventListener("click",startScanner);
$("stopBtn").addEventListener("click",stopScanner);
$("waBtn").addEventListener("click",()=>{if(currentWa) window.open(currentWa,"_blank","noopener");});
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault(); installPrompt=e; $("installBtn").classList.remove("hidden");
});
$("installBtn").addEventListener("click",async()=>{
  if(!installPrompt) return;
  installPrompt.prompt(); await installPrompt.userChoice;
  installPrompt=null; $("installBtn").classList.add("hidden");
});
if ("serviceWorker" in navigator) {
  window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
}
checkServer();
