// WORLD BEST LOGISTICS WORLD WIDE - Main JS
(function(){
  const $ = (sel, root=document)=> root.querySelector(sel);
  const $$ = (sel, root=document)=> Array.from(root.querySelectorAll(sel));

  // Common init
  const yearEl = $('#year');
  if(yearEl) yearEl.textContent = new Date().getFullYear();

  // -------- Admin Login --------
  const loginForm = $('#loginForm');
  if(loginForm){
    loginForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const u = $('#username').value.trim();
      const p = $('#password').value.trim();
      if(u === 'admin' && p === '1234'){
        WBLDB.setLoggedIn(true);
        alert('Login successful');
        window.location.href = 'dashboard.html';
      } else {
        alert('Invalid credentials');
      }
    });
  }

  // -------- Track Page --------
  const trackForm = $('#trackForm');
  const trackCodeInput = $('#trackCode');
  const result = $('#result');
  if(trackForm && trackCodeInput && result){
    // Pre-fill from query param
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code');
    if(codeParam){ trackCodeInput.value = codeParam; }

    function renderShipment(s){
      const proofUrl = s.proofBase64 ? URL.createObjectURL(WBLDB.base64ToBlob(s.proofBase64)) : '';
      const statusBadgeClass = s.status === 'Delivered' ? 'badge success' : 'badge warn';
      result.innerHTML = `
        <div class="glass card">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <h2 style="margin:0">Tracking Result</h2>
            <div class="code">${s.code}</div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:12px;">
            <div>
              <div class="muted small">Receiver</div>
              <div>${s.receiver}</div>
            </div>
            <div>
              <div class="muted small">Status</div>
              <div><span class="${statusBadgeClass}">${s.status}</span></div>
            </div>
            <div>
              <div class="muted small">Current Location</div>
              <div>${s.current}</div>
            </div>
            <div>
              <div class="muted small">Destination</div>
              <div>${s.destination}</div>
            </div>
          </div>
          ${proofUrl ? `<div style="margin-top:14px">
            <div class="muted small" style="margin-bottom:6px">Proof Image</div>
            <img src="${proofUrl}" alt="Proof" style="max-width:100%; height:auto; border-radius:12px; border:1px solid rgba(255,255,255,0.14)" />
          </div>` : ''}
        </div>`;
    }

    function renderNotFound(code){
      result.innerHTML = `
        <div class="glass card">
          <h2 style="margin:0 0 6px">No results</h2>
          <p class="muted">We couldn't find a shipment for code <span class="code">${code}</span>. Check the code and try again.</p>
        </div>`;
    }

    trackForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const code = trackCodeInput.value.trim();
      if(!code){ return; }
      const s = WBLDB.find(code);
      if(s){ renderShipment(s); }
      else { renderNotFound(code); }
    });

    // Auto-search if prefilled
    if(trackCodeInput.value){
      const s = WBLDB.find(trackCodeInput.value.trim());
      s ? renderShipment(s) : renderNotFound(trackCodeInput.value.trim());
    }
  }

  // -------- Dashboard --------
  const form = $('#shipmentForm');
  const generateBtn = $('#generateCode');
  const trackingCodeEl = $('#trackingCode');
  const tableWrap = $('#shipmentsTable');
  const clearAllBtn = $('#clearAll');
  const refreshBtn = $('#refreshList');

  function requireAuth(){
    if(!WBLDB.isLoggedIn()){
      alert('Please login as admin to access Dashboard.');
      window.location.href = 'admin.html';
      return false;
    }
    return true;
  }

  function genCode(){
    const prefix = 'WBL';
    const rand = Math.random().toString(36).slice(2,8).toUpperCase();
    const n = Date.now().toString().slice(-4);
    return `${prefix}-${rand}-${n}`;
  }

  function statusBadge(s){
    if(s === 'Delivered') return '<span class="badge success">Delivered</span>';
    return `<span class="badge warn">${s}</span>`;
  }

  function renderTable(){
    if(!tableWrap) return;
    const rows = WBLDB.all().map(s=>{
      return `<tr class="row">
        <td class="code">${s.code}</td>
        <td>${s.receiver}</td>
        <td>${statusBadge(s.status)}</td>
        <td>${s.current}</td>
        <td>${s.destination}</td>
        <td>
          <a class="btn btn-sm btn-light" href="track.html?code=${encodeURIComponent(s.code)}">View</a>
          <button data-del="${s.code}" class="btn btn-sm btn-danger">Delete</button>
        </td>
      </tr>`;
    }).join('');

    tableWrap.innerHTML = `
      <div style="overflow:auto">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Receiver</th>
              <th>Status</th>
              <th>Current</th>
              <th>Destination</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr class="row"><td colspan="6" class="muted">No shipments yet.</td></tr>'}
          </tbody>
        </table>
      </div>`;

    // Delete handlers
    $$("[data-del]").forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const code = btn.getAttribute('data-del');
        if(confirm(`Delete shipment ${code}?`)){
          WBLDB.remove(code);
          renderTable();
        }
      });
    });
  }

  if(form || tableWrap){
    if(!requireAuth()) return;
  }

  if(generateBtn && trackingCodeEl){
    generateBtn.addEventListener('click', ()=>{
      trackingCodeEl.value = genCode();
    });
    // Auto generate on load
    trackingCodeEl.value = genCode();
  }

  if(form){
    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const code = $('#trackingCode').value.trim();
      const receiver = $('#receiver').value.trim();
      const status = $('#status').value;
      const current = $('#current').value.trim();
      const destination = $('#destination').value.trim();
      const proof = $('#proof').files[0];

      if(!code || !receiver || !status || !current || !destination){
        alert('Please fill all required fields.');
        return;
      }

      try{
        await WBLDB.add({ code, receiver, status, current, destination, proofFile: proof });
        alert(`Shipment created. Code: ${code}`);
        form.reset();
        trackingCodeEl.value = genCode();
        renderTable();
      }catch(err){
        alert(err.message || 'Failed to create shipment');
      }
    });
  }

  if(clearAllBtn){
    clearAllBtn.addEventListener('click', ()=>{
      if(confirm('Clear all shipments?')){
        WBLDB.clear();
        renderTable();
      }
    });
  }

  if(refreshBtn){
    refreshBtn.addEventListener('click', renderTable);
  }

  if(tableWrap){ renderTable(); }
})();
