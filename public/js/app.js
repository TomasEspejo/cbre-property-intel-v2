/* ============================================
   CBRE PropertyIntel — Frontend JS
   Calls /api/research (our Node backend)
   ============================================ */

const TABS = ['market', 'rent', 'sales', 'records', 'brief'];
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- EXAMPLE LOADER ----
function loadExample(addr) {
  document.getElementById('addrInput').value = addr;
  go();
}

// ---- TAB SWITCHER ----
function showTab(name) {
  document.querySelectorAll('.tbtn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  const idx = TABS.indexOf(name);
  document.querySelectorAll('.tbtn')[idx].classList.add('active');
  document.getElementById('p-' + name).classList.add('active');
}

// ---- LOADING STEPS ----
function setStep(id, state) {
  const el = document.getElementById(id);
  el.classList.remove('done', 'active');
  if (state === 'done') {
    el.classList.add('done');
    el.textContent = el.textContent.replace(/^— /, '✓ ');
  } else if (state === 'active') {
    el.classList.add('active');
  }
}

// ---- MAIN SEARCH FUNCTION ----
async function go() {
  const addr = document.getElementById('addrInput').value.trim();
  const pt = document.getElementById('ptInput').value;
  if (!addr) return;

  // Reset UI
  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('results').style.display = 'none';
  document.getElementById('errState').style.display = 'none';
  document.getElementById('errState').innerHTML = '';
  document.getElementById('loadState').style.display = 'block';
  document.getElementById('goBtn').disabled = true;

  // Reset step indicators
  for (let i = 1; i <= 5; i++) {
    const el = document.getElementById('s' + i);
    el.classList.remove('done', 'active');
    el.textContent = el.textContent.replace(/^✓ /, '— ');
  }

  // Animate steps while API call runs
  setStep('s1', 'active');
  await wait(200);
  setStep('s1', 'done'); setStep('s2', 'active');
  await wait(300);
  setStep('s2', 'done'); setStep('s3', 'active');

  try {
    const data = await fetchResearch(addr, pt);

    setStep('s3', 'done'); setStep('s4', 'active'); await wait(200);
    setStep('s4', 'done'); setStep('s5', 'active'); await wait(200);
    setStep('s5', 'done'); await wait(350);

    render(data, addr, pt);

    document.getElementById('loadState').style.display = 'none';
    document.getElementById('results').style.display = 'block';
    showTab('market');

  } catch (err) {
    document.getElementById('loadState').style.display = 'none';
    document.getElementById('errState').innerHTML = `
      <div class="error-box">
        <strong>Research failed:</strong> ${err.message}<br><br>
        Make sure the address includes a city and state — e.g. <em>"9800 Great Hills Trail Austin TX"</em>
      </div>`;
    document.getElementById('errState').style.display = 'block';
    document.getElementById('emptyState').style.display = 'block';
  }

  document.getElementById('goBtn').disabled = false;
}

// ---- API CALL ----
async function fetchResearch(addr, pt) {
  const res = await fetch('/api/research', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address: addr, propertyType: pt })
  });

  const data = await res.json();

  if (!res.ok || data.error) {
    throw new Error(data.error || `Server error ${res.status}`);
  }

  return data;
}

// ---- RENDER EVERYTHING ----
function render(d, addr, pt) {
  const p = d.property || {};

  // Header
  document.getElementById('rAddr').textContent =
    p.name ? `${p.name} — ${p.address || addr}` : (p.address || addr);
  document.getElementById('rType').textContent = p.type || pt;
  document.getElementById('rSub').textContent = p.submarket || '—';
  document.getElementById('rCty').textContent = p.county || '—';
  if (p.apn) {
    document.getElementById('apnWrap').style.display = '';
    document.getElementById('rApn').textContent = p.apn;
  }

  // Tabs
  renderMetrics('mMetrics', d.market.metrics);
  renderBars('rgBars', d.market.rent_growth, 'growth', 'subject');
  renderPipeline(d.market.pipeline);
  renderFlags('mFlags', d.market.flags);

  renderRentTable(d.rent_comps.comps);
  renderRentBars(d.rent_comps.comps);

  renderSalesTable(d.sales_comps.comps);
  renderMetrics('sMetrics', d.sales_comps.metrics);

  renderOwnership(d.records.ownership);
  renderAppraisal(d.records.appraisal);
  renderCensus(d.records.county_context, d._census);
  renderPermits(d.records.permits);

  renderBrief(d.summary);
}

// ---- METRIC CARDS ----
function renderMetrics(id, arr) {
  if (!arr || !arr.length) return;
  document.getElementById(id).innerHTML = arr.map(m => `
    <div class="metric-card">
      <div class="metric-label">${m.label}</div>
      <div class="metric-value">${m.value}</div>
      <div class="metric-delta ${m.direction === 'up' ? 'delta-up' : m.direction === 'down' ? 'delta-down' : 'delta-net'}">${m.delta}</div>
    </div>`).join('');
}

// ---- BAR CHARTS ----
function renderBars(id, arr, valKey, subKey) {
  if (!arr || !arr.length) return;
  const max = Math.max(...arr.map(d => d[valKey] || 0));
  document.getElementById(id).innerHTML = arr.map(d => `
    <div class="bar-row">
      <div class="bar-label">${d.name}</div>
      <div class="bar-track">
        <div class="bar-fill ${d[subKey] ? 'highlight' : ''}" style="width:${max > 0 ? ((d[valKey] || 0) / max * 100).toFixed(0) : 50}%"></div>
      </div>
      <div class="bar-value">${(d[valKey] || 0).toFixed(1)}%</div>
    </div>`).join('');
}

// ---- PIPELINE ----
function renderPipeline(arr) {
  const el = document.getElementById('supplyList');
  if (!arr || !arr.length) {
    el.innerHTML = '<div class="none-text">No significant pipeline identified within 3 miles.</div>';
    return;
  }
  el.innerHTML = arr.map(d => `
    <div class="pipeline-item">
      <div class="pipeline-name">${d.name}</div>
      <div class="pipeline-mono">${d.units} units</div>
      <div class="pipeline-mono">${d.delivery}</div>
      <div class="pipeline-mono">${d.mi} mi</div>
    </div>`).join('');
}

// ---- FLAGS ----
function renderFlags(id, arr) {
  if (!arr) return;
  document.getElementById(id).innerHTML = arr.map(f => `
    <li class="flag-item">
      <div class="flag-dot ${f.color}"></div>
      <div>${f.text}</div>
    </li>`).join('');
}

// ---- RENT COMPS TABLE ----
function renderRentTable(comps) {
  if (!comps) return;
  document.getElementById('rentTable').innerHTML = `
    <thead>
      <tr>
        <th>Property</th><th>Units</th><th>Built</th><th>Dist</th>
        <th>Occ</th><th>Studio</th><th>1BR</th><th>2BR</th><th>vs subject</th>
      </tr>
    </thead>
    <tbody>
      ${comps.map(c => `
        <tr class="${c.subj ? 'subject-row' : ''}">
          <td class="name-cell">
            ${c.subj ? '<span class="badge badge-subject">Subject</span> ' : ''}
            <strong>${c.name}</strong>
            <small>${c.address}</small>
          </td>
          <td>${c.units || '—'}</td>
          <td>${c.yr || '—'}</td>
          <td>${c.subj ? '—' : (c.mi || '—') + ' mi'}</td>
          <td>${c.occ || '—'}</td>
          <td>${c.s || '—'}</td>
          <td>${c.br1 || '—'}</td>
          <td>${c.br2 || '—'}</td>
          <td>${c.subj ? '—' : `<span class="badge ${c.dir === 'above' ? 'badge-above' : c.dir === 'below' ? 'badge-below' : 'badge-neutral'}">${c.vs}</span>`}</td>
        </tr>`).join('')}
    </tbody>`;
}

// ---- RENT BARS ----
function renderRentBars(comps) {
  if (!comps) return;
  const active = comps.filter(c => !c.subj && c.br1 && c.br1 !== '—' && c.br1 !== 'In-place');
  const vals = active.map(c => parseInt((c.br1 || '0').replace(/[^0-9]/g, '')));
  const max = Math.max(...vals) * 1.08 || 2000;
  document.getElementById('rentBars').innerHTML = active.map((c, i) => `
    <div class="bar-row">
      <div class="bar-label">${c.name.length > 20 ? c.name.substring(0, 20) + '…' : c.name}</div>
      <div class="bar-track">
        <div class="bar-fill" style="width:${(vals[i] / max * 100).toFixed(0)}%"></div>
      </div>
      <div class="bar-value">${c.br1}</div>
    </div>`).join('');
}

// ---- SALES COMPS TABLE ----
function renderSalesTable(comps) {
  if (!comps) return;
  document.getElementById('salesTable').innerHTML = `
    <thead>
      <tr>
        <th>Property</th><th>Units</th><th>Built</th><th>Sale date</th>
        <th>Price</th><th>$/unit</th><th>Cap rate</th><th>Buyer</th><th>Dist</th>
      </tr>
    </thead>
    <tbody>
      ${comps.map(c => `
        <tr>
          <td class="name-cell"><strong>${c.name}</strong><small>${c.address}</small></td>
          <td>${c.units}</td>
          <td>${c.yr}</td>
          <td>${c.date}</td>
          <td class="td-mono">${c.price}</td>
          <td class="td-mono">${c.ppu}</td>
          <td><span class="badge badge-info">${c.cap}</span></td>
          <td>${c.buyer}</td>
          <td>${c.mi} mi</td>
        </tr>`).join('')}
    </tbody>`;
}

// ---- CENSUS DATA ----
function renderCensus(arr, census) {
  const el = document.getElementById('censusDiv');
  if (!el) return;
  // Use county_context array from AI response if available, else fallback to _census object
  if (arr && arr.length) {
    el.innerHTML = arr.map(a => `
      <div class="record-row">
        <div class="record-label">${a.lbl}</div>
        <div class="record-value">${a.val}</div>
      </div>`).join('');
  } else if (census) {
    el.innerHTML = `
      <div class="record-row"><div class="record-label">County population</div><div class="record-value">${census.population}</div></div>
      <div class="record-row"><div class="record-label">Median household income</div><div class="record-value">${census.medianIncome}</div></div>
      <div class="record-row"><div class="record-label">Renter occupied</div><div class="record-value">${census.renterPct}</div></div>
      <div class="record-row"><div class="record-label">Median gross rent</div><div class="record-value">${census.medianRent}/mo</div></div>
      <div class="record-row"><div class="record-label">Employment rate</div><div class="record-value">${census.employmentRate}</div></div>
      <div class="record-row"><div class="record-label">Top employers</div><div class="record-value">${census.topEmployers.slice(0,3).join(', ')}</div></div>
      <div class="record-row"><div class="record-label">Data source</div><div class="record-value" style="font-size:11px;color:var(--text3)">${census.source}</div></div>`;
  } else {
    el.innerHTML = '<div class="none-text">Census data unavailable.</div>';
  }
}

// ---- OWNERSHIP ----
function renderOwnership(arr) {
  if (!arr) return;
  document.getElementById('ownDiv').innerHTML = arr.map(o => `
    <div class="record-row">
      <div class="record-label">${o.lbl}</div>
      <div class="record-value">${o.val}</div>
    </div>`).join('');
}

// ---- APPRAISAL ----
function renderAppraisal(arr) {
  if (!arr) return;
  document.getElementById('appDiv').innerHTML = arr.map(a => `
    <div class="record-row">
      <div class="record-label">${a.lbl}</div>
      <div class="record-value">${a.val}</div>
    </div>`).join('');
}

// ---- PERMITS ----
function renderPermits(arr) {
  const el = document.getElementById('permDiv');
  if (!arr || !arr.length) {
    el.innerHTML = '<div class="none-text">No notable permits found on record.</div>';
    return;
  }
  el.innerHTML = arr.map(p => `
    <div class="pipeline-item">
      <div class="pipeline-mono" style="width:36px;flex-shrink:0">${p.yr}</div>
      <div class="pipeline-name">${p.desc}</div>
      <span class="badge badge-neutral">${p.type}</span>
      <div class="pipeline-mono">${p.val}</div>
    </div>`).join('');
}

// ---- BRIEF ----
function renderBrief(s) {
  if (!s) return;
  document.getElementById('briefText').innerHTML = s.paragraphs.map(p => `<p>${p}</p>`).join('');
  renderFlags('briefFlags', s.flags);
}

// ---- COPY UTILITIES ----
function copyTable(tableId) {
  const rows = document.querySelectorAll(`#${tableId} tr`);
  const text = Array.from(rows)
    .map(r => Array.from(r.querySelectorAll('th, td'))
      .map(c => c.innerText.replace(/\n/g, ' ').trim()).join('\t'))
    .join('\n');
  navigator.clipboard.writeText(text).then(() => {
    const btn = event.target;
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = orig, 1800);
  });
}

function copyBrief() {
  navigator.clipboard.writeText(document.getElementById('briefText').innerText).then(() => {
    const btn = event.target;
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy brief', 1800);
  });
}

// ---- KEYBOARD SHORTCUT ----
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('addrInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') go();
  });
});
