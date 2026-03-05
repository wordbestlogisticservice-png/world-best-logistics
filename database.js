/* In-browser shipment database using localStorage.
   Proof images are persisted as Base64 strings and reconstructed to Blobs
   so tracking displays them via URL.createObjectURL(). */
(function(global){
  const KEY = 'wbl_shipments_v1';
  const AUTH_KEY = 'wbl_admin_logged_in';

  function read(){
    try{ return JSON.parse(localStorage.getItem(KEY) || '[]'); }catch(e){ return []; }
  }
  function write(list){ localStorage.setItem(KEY, JSON.stringify(list)); }

  function toBase64(file){
    return new Promise((resolve, reject)=>{
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function base64ToBlob(dataUrl){
    if(!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0].match(/data:(.*?);base64/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const byteChars = atob(parts[1]);
    const byteNumbers = new Array(byteChars.length);
    for(let i=0;i<byteChars.length;i++){ byteNumbers[i] = byteChars.charCodeAt(i); }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], {type: mime});
  }

  async function add(shipment){
    const list = read();
    // Ensure unique code
    if(list.some(s=>s.code === shipment.code)){
      throw new Error('Tracking code already exists');
    }
    // If File provided, convert to base64 for persistence
    if(shipment.proofFile instanceof File){
      shipment.proofBase64 = await toBase64(shipment.proofFile);
      delete shipment.proofFile;
    }
    shipment.createdAt = Date.now();
    list.push(shipment);
    write(list);
    return shipment;
  }

  function all(){ return read().sort((a,b)=>b.createdAt - a.createdAt); }
  function clear(){ write([]); }
  function remove(code){ write(read().filter(s=>s.code !== code)); }
  function find(code){ return read().find(s=>s.code.toLowerCase() === String(code||'').toLowerCase()); }

  function setLoggedIn(v){ localStorage.setItem(AUTH_KEY, v ? '1' : '0'); }
  function isLoggedIn(){ return localStorage.getItem(AUTH_KEY) === '1'; }

  global.WBLDB = {
    add, all, clear, remove, find,
    base64ToBlob,
    setLoggedIn, isLoggedIn
  };
})(window);
