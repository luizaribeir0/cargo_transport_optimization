/* ═══════════════════════════════════════════════
   CargoAI — Frontend  (Flask edition)
   All heavy computation runs on the Flask backend.
   This file only handles UI state + API calls.
   ═══════════════════════════════════════════════ */

// ─────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────
let items          = [];
let itemCounter    = 0;
let selectedMethod = 'ga';
let chartCtx       = null;

// ─────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('evolution-chart');
  canvas.width  = canvas.offsetWidth || 700;
  canvas.height = 220;
  chartCtx = canvas.getContext('2d');

  // Bind buttons
  document.getElementById('add-btn')          .addEventListener('click', addItem);
  document.getElementById('load-example-btn') .addEventListener('click', loadExample);
  document.getElementById('clear-btn')        .addEventListener('click', clearItems);
  document.getElementById('run-btn')          .addEventListener('click', runSelected);
  document.getElementById('compare-btn')      .addEventListener('click', runBoth);

  // Method cards
  document.querySelectorAll('.method-card').forEach(card => {
    card.addEventListener('click', () => selectMethod(card.dataset.method));
  });

  // Tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => showTab(tab.dataset.tab));
  });

  // Capacity change
  document.getElementById('capacity').addEventListener('input', updateVehicleInfo);

  // Allow Enter to add item
  document.getElementById('item-name')  .addEventListener('keydown', e => e.key === 'Enter' && addItem());
  document.getElementById('item-value') .addEventListener('keydown', e => e.key === 'Enter' && addItem());

  loadExample();
  log('Sistema CargoAI (Flask) inicializado.', 'info');
  log('Computação executada no servidor Python.', 'info');
});

// ─────────────────────────────────────────
//  ITEMS MANAGEMENT
// ─────────────────────────────────────────
function addItem() {
  const nameEl   = document.getElementById('item-name');
  const weightEl = document.getElementById('item-weight');
  const valueEl  = document.getElementById('item-value');

  const name   = nameEl.value.trim() || `P${itemCounter + 1}`;
  const weight = parseFloat(weightEl.value);
  const value  = parseFloat(valueEl.value);

  if (isNaN(weight) || weight <= 0 || isNaN(value) || value <= 0) {
    log('Erro: peso e valor devem ser positivos.', 'error');
    return;
  }

  itemCounter++;
  items.push({ id: items.length + 1, name, weight, value });
  nameEl.value = '';
  renderItems();
}

function addItemDirect(name, weight, value) {
  items.push({ id: items.length + 1, name, weight, value });
}

function removeItem(idx) {
  items.splice(idx, 1);
  items.forEach((it, i) => (it.id = i + 1));
  renderItems();
}

function clearItems() {
  items = [];
  itemCounter = 0;
  renderItems();
}

function loadExample() {
  items = [];
  itemCounter = 0;
  const ex = [
    ['Eletrônicos', 12, 80],
    ['Roupas',       5, 30],
    ['Livros',       8, 45],
    ['Medicamentos', 3, 70],
    ['Alimentos',   15, 55],
    ['Ferramentas', 10, 40],
    ['Brinquedos',   7, 35],
    ['Perfumes',     2, 60],
    ['Móveis Peq.', 20, 90],
    ['Equipamentos',18, 75],
    ['Bolsas',       4, 50],
    ['Vidros',       6, 25],
  ];
  ex.forEach(([n, w, v]) => addItemDirect(n, w, v));
  document.getElementById('capacity').value = 50;
  renderItems();
}

function renderItems() {
  const tbody = document.getElementById('items-body');
  tbody.innerHTML = '';
  items.forEach((it, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${it.id}</td>
      <td>${it.name}</td>
      <td>${it.weight} kg</td>
      <td>R$ ${it.value}</td>
      <td><button class="del-btn" data-idx="${i}">✕</button></td>`;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('.del-btn').forEach(btn => {
    btn.addEventListener('click', () => removeItem(Number(btn.dataset.idx)));
  });

  document.getElementById('item-count').textContent =
    `${items.length} iten${items.length !== 1 ? 's' : ''}`;
  updateVehicleInfo();
}

function updateVehicleInfo() {
  const cap    = parseFloat(document.getElementById('capacity').value) || 0;
  const totalW = items.reduce((a, it) => a + it.weight, 0);
  const totalV = items.reduce((a, it) => a + it.value, 0);
  document.getElementById('vehicle-info').innerHTML = `
    <div class="info-row"><span class="lbl">Total itens</span><span class="val">${items.length}</span></div>
    <div class="info-row"><span class="lbl">Peso total disponível</span><span class="val">${totalW.toFixed(1)} kg</span></div>
    <div class="info-row"><span class="lbl">Valor total disponível</span><span class="val highlight">R$ ${totalV}</span></div>
    <div class="info-row"><span class="lbl">Capacidade veículo</span><span class="val">${cap} kg</span></div>
  `;
}

// ─────────────────────────────────────────
//  METHOD SELECTOR
// ─────────────────────────────────────────
function selectMethod(m) {
  selectedMethod = m;
  document.getElementById('mc-ga')   .classList.toggle('selected', m === 'ga');
  document.getElementById('mc-astar').classList.toggle('selected', m === 'astar');
  document.getElementById('params-ga')   .style.display = m === 'ga'    ? '' : 'none';
  document.getElementById('params-astar').style.display = m === 'astar' ? '' : 'none';
}

// ─────────────────────────────────────────
//  TABS
// ─────────────────────────────────────────
function showTab(t) {
  document.querySelectorAll('.tab').forEach(el => {
    el.classList.toggle('active', el.dataset.tab === t);
  });
  document.querySelectorAll('.tab-panel').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + t).classList.add('active');
}

// ─────────────────────────────────────────
//  LOGGING
// ─────────────────────────────────────────
function log(msg, type = 'info') {
  const box = document.getElementById('log-box');
  const ts  = new Date().toLocaleTimeString('pt-BR', { hour12: false });
  const line = document.createElement('span');
  line.className = `log-line ${type}`;
  line.innerHTML = `<span class="log-ts">[${ts}]</span>${msg}`;
  box.appendChild(line);
  box.appendChild(document.createElement('br'));
  box.scrollTop = box.scrollHeight;
}

// ─────────────────────────────────────────
//  PROGRESS BAR
// ─────────────────────────────────────────
function setProgress(pct, label) {
  document.getElementById('progress-wrap').classList.add('visible');
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('progress-label').textContent = label;
}
function hideProgress() {
  document.getElementById('progress-wrap').classList.remove('visible');
}

// ─────────────────────────────────────────
//  RUNNING STATE (spinner)
// ─────────────────────────────────────────
function setRunning(v) {
  const btn  = document.getElementById('run-btn');
  const spin = document.getElementById('spinner');
  const txt  = document.getElementById('run-text');
  btn.disabled = v;
  document.getElementById('compare-btn').disabled = v;

  if (v) {
    spin.style.display = 'inline-block';
    txt.textContent    = 'PROCESSANDO...';
  } else {
    spin.style.display = 'none';
    txt.textContent    = '▶ EXECUTAR OTIMIZAÇÃO';
  }
}

// ─────────────────────────────────────────
//  PARAMS GETTERS
// ─────────────────────────────────────────
function getGAParams() {
  return {
    popSize:     parseInt(document.getElementById('ga-pop').value),
    generations: parseInt(document.getElementById('ga-gen').value),
    crossRate:   parseFloat(document.getElementById('ga-cross').value),
    mutRate:     parseFloat(document.getElementById('ga-mut').value),
    tournSize:   parseInt(document.getElementById('ga-tour').value),
    elitism:     parseInt(document.getElementById('ga-elite').value),
  };
}
function getAStarParams() {
  return { nodeLimit: parseInt(document.getElementById('astar-limit').value) };
}

// ─────────────────────────────────────────
//  API CALLS
// ─────────────────────────────────────────
async function apiRun(method, params) {
  const resp = await fetch('/api/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items:    items,
      capacity: parseFloat(document.getElementById('capacity').value),
      method,
      params,
    }),
  });
  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.error || 'Erro no servidor.');
  }
  return resp.json();
}

async function apiCompare(gaParams, astarParams) {
  const resp = await fetch('/api/compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items:       items,
      capacity:    parseFloat(document.getElementById('capacity').value),
      gaParams,
      astarParams,
    }),
  });
  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.error || 'Erro no servidor.');
  }
  return resp.json();
}

// ─────────────────────────────────────────
//  VALIDATION
// ─────────────────────────────────────────
function validate() {
  if (items.length < 2) { log('Adicione pelo menos 2 pacotes.', 'error'); return false; }
  const cap = parseFloat(document.getElementById('capacity').value);
  if (!cap || cap <= 0) { log('Defina uma capacidade válida.', 'error'); return false; }
  return true;
}

// ─────────────────────────────────────────
//  RUN
// ─────────────────────────────────────────
async function runSelected() {
  if (!validate()) return;
  setRunning(true);
  setProgress(10, 'Enviando para o servidor...');
  showTab('log');

  try {
    if (selectedMethod === 'ga') {
      log('🧬 Iniciando Algoritmo Genético no servidor...', 'warn');
      const p = getGAParams();
      log(`Parâmetros: pop=${p.popSize}, ger=${p.generations}, cross=${p.crossRate}, mut=${p.mutRate}`, 'info');
      setProgress(30, 'AG em execução no servidor Python...');
      const result = await apiRun('ga', p);
      setProgress(100, 'Concluído!');
      if (result.warning) log(`⚠️  ${result.warning}`, 'warn');
      log(`✅ AG concluído! Valor=${result.totalValue}, Peso=${result.totalWeight}kg, Tempo=${result.elapsed}ms`, 'success');
      showResults(result, 'ga');
    } else {
      log('⭐ Iniciando A* no servidor...', 'warn');
      const p = getAStarParams();
      log(`Parâmetros: limite_nós=${p.nodeLimit.toLocaleString()}`, 'info');
      setProgress(30, 'A* em execução no servidor Python...');
      const result = await apiRun('astar', p);
      setProgress(100, 'Concluído!');
      if (result.warning) log(`⚠️  ${result.warning}`, 'warn');
      log(`✅ A* concluído! Valor=${result.totalValue}, Peso=${result.totalWeight}kg, Nós=${(result.nodesExpanded||0).toLocaleString()}, Tempo=${result.elapsed}ms`, 'success');
      showResults(result, 'astar');
    }
    setTimeout(hideProgress, 2000);
  } catch (e) {
    log('❌ Erro: ' + e.message, 'error');
    setProgress(0, 'Erro');
    setTimeout(hideProgress, 3000);
  } finally {
    setRunning(false);
  }
}

async function runBoth() {
  if (!validate()) return;
  setRunning(true);
  showTab('log');
  log('⚡ Executando comparação AG + A* no servidor...', 'warn');
  setProgress(20, 'Enviando para o servidor...');

  try {
    setProgress(40, 'Processando AG + A* no servidor...');
    const { ga: gaR, astar: asR } = await apiCompare(getGAParams(), getAStarParams());
    setProgress(100, 'Comparação concluída!');

    if (gaR.warning) log(`⚠️  AG: ${gaR.warning}`, 'warn');
    if (asR.warning) log(`⚠️  A*: ${asR.warning}`, 'warn');
    log(`🧬 AG: valor=${gaR.totalValue}, tempo=${gaR.elapsed}ms`, 'success');
    log(`⭐ A*: valor=${asR.totalValue}, nós=${(asR.nodesExpanded||0).toLocaleString()}, tempo=${asR.elapsed}ms`, 'success');

    showResults(gaR, 'ga');
    if (gaR.history) drawChart(gaR.history);
    showComparison(gaR, asR);
    log('✅ Comparação finalizada! Veja a aba Comparação.', 'success');
    setTimeout(hideProgress, 2000);
  } catch (e) {
    log('❌ Erro: ' + e.message, 'error');
    setProgress(0, 'Erro');
    setTimeout(hideProgress, 3000);
  } finally {
    setRunning(false);
  }
}

// ─────────────────────────────────────────
//  SHOW RESULTS
// ─────────────────────────────────────────
function showResults(result, method) {
  const cap = parseFloat(document.getElementById('capacity').value);
  const banner = document.getElementById('result-banner');
  banner.classList.add('visible');

  document.getElementById('res-method-badge').textContent = method === 'ga' ? '🧬 AG' : '⭐ A*';
  document.getElementById('res-value') .textContent = Number(result.totalValue).toFixed(0);
  document.getElementById('res-weight').textContent = Number(result.totalWeight).toFixed(1);
  document.getElementById('res-items') .textContent = result.chromosome.filter(Boolean).length;
  document.getElementById('res-time')  .textContent = Number(result.elapsed).toFixed(0);
  document.getElementById('res-meta')  .textContent =
    `Nós/Avaliações: ${(result.nodesExpanded||0).toLocaleString()} · Capacidade: ${cap} kg`;

  const pct = Math.min(100, (result.totalWeight / cap) * 100);
  document.getElementById('cap-bar').style.width = pct + '%';
  document.getElementById('cap-pct').textContent  = pct.toFixed(1) + '%';

  // Chips
  const container = document.getElementById('selected-items');
  container.innerHTML = '';
  result.chromosome.forEach((g, i) => {
    if (g && items[i]) {
      const chip = document.createElement('div');
      chip.className = 'item-chip highlighted';
      chip.style.animationDelay = (i * 0.04) + 's';
      chip.textContent = `📦 ${items[i].name} · ${items[i].weight}kg · R$${items[i].value}`;
      container.appendChild(chip);
    }
  });

  // Detail panel
  document.getElementById('algo-detail-label').textContent = method.toUpperCase();
  const body = document.getElementById('algo-detail-body');

  if (method === 'ga' && result.history) {
    const gens      = result.history.best.length;
    const bestOfAll = Math.max(...result.history.best);
    const lastAvg   = result.history.avg[result.history.avg.length - 1];
    const p         = getGAParams();
    body.innerHTML = `
      <div class="param-grid">
        <div class="stat-box"><div class="stat-label">Gerações</div><div class="stat-value" style="font-size:1.2rem">${gens}</div></div>
        <div class="stat-box"><div class="stat-label">Pop. Tamanho</div><div class="stat-value" style="font-size:1.2rem">${p.popSize}</div></div>
        <div class="stat-box"><div class="stat-label">Melhor Fitness</div><div class="stat-value" style="font-size:1.2rem;color:var(--green)">${bestOfAll.toFixed(1)}</div></div>
        <div class="stat-box"><div class="stat-label">Fitness Médio Final</div><div class="stat-value" style="font-size:1.2rem;color:var(--blue)">${lastAvg.toFixed(1)}</div></div>
      </div>
      <div class="divider"></div>
      <div class="section-heading">Operadores</div>
      <div class="info-row"><span class="lbl">Seleção</span><span class="val">Torneio (k=${p.tournSize})</span></div>
      <div class="info-row"><span class="lbl">Crossover</span><span class="val">1 Ponto (${(p.crossRate*100).toFixed(0)}%)</span></div>
      <div class="info-row"><span class="lbl">Mutação</span><span class="val">Inversão de Bits (${(p.mutRate*100).toFixed(1)}%)</span></div>
      <div class="info-row"><span class="lbl">Elitismo</span><span class="val">${p.elitism} indivíduos</span></div>
    `;
    drawChart(result.history);
  } else if (method === 'astar') {
    body.innerHTML = `
      <div class="param-grid">
        <div class="stat-box"><div class="stat-label">Nós Expandidos</div><div class="stat-value" style="font-size:1.2rem">${(result.nodesExpanded||0).toLocaleString()}</div></div>
        <div class="stat-box"><div class="stat-label">Solução</div><div class="stat-value" style="font-size:1.2rem;color:var(--green)">Ótima</div></div>
        <div class="stat-box"><div class="stat-label">Valor Ótimo</div><div class="stat-value" style="font-size:1.2rem;color:var(--green)">R$ ${result.totalValue}</div></div>
        <div class="stat-box"><div class="stat-label">Tempo (ms)</div><div class="stat-value" style="font-size:1.2rem;color:var(--amber)">${Number(result.elapsed).toFixed(1)}</div></div>
      </div>
      <div class="divider"></div>
      <div class="astar-info">
        <h4>Como o A* funcionou</h4>
        <div class="info-row"><span class="lbl">Estratégia</span><span class="val">Branch & Bound com heap de prioridade</span></div>
        <div class="info-row"><span class="lbl">Ordenação</span><span class="val">Itens por razão valor/peso</span></div>
        <div class="info-row"><span class="lbl">Heurística</span><span class="val">Mochila fracionária (admissível)</span></div>
        <div class="info-row"><span class="lbl">Garantia</span><span class="val" style="color:var(--green)">Solução ótima global ✓</span></div>
        <div class="info-row"><span class="lbl">Nós podados</span><span class="val">f(n) &lt; melhor conhecido</span></div>
      </div>
    `;
  }
}

// ─────────────────────────────────────────
//  COMPARISON TABLE
// ─────────────────────────────────────────
function showComparison(gaResult, astarResult) {
  const optVal = astarResult.totalValue;
  const rows = [
    ['Valor Total (R$)',     `R$ ${Number(gaResult.totalValue).toFixed(0)}`,    `R$ ${Number(astarResult.totalValue).toFixed(0)}`, gaResult.totalValue >= astarResult.totalValue ? 0 : 1],
    ['Peso Utilizado (kg)',  `${Number(gaResult.totalWeight).toFixed(1)} kg`,   `${Number(astarResult.totalWeight).toFixed(1)} kg`, -1],
    ['Tempo (ms)',           `${Number(gaResult.elapsed).toFixed(1)} ms`,       `${Number(astarResult.elapsed).toFixed(1)} ms`, gaResult.elapsed < astarResult.elapsed ? 0 : 1],
    ['Avaliações/Nós',       (gaResult.nodesExpanded||0).toLocaleString(),      (astarResult.nodesExpanded||0).toLocaleString(), -1],
    ['Otimalidade',          `${((gaResult.totalValue/optVal)*100).toFixed(1)}%`, '100% (ótima)', 1],
    ['Pacotes selecionados', gaResult.chromosome.filter(Boolean).length,        astarResult.chromosome.filter(Boolean).length, -1],
  ];

  let html = `
    <table class="compare-table">
      <thead><tr>
        <th>Métrica</th>
        <th><span class="badge badge-amber">🧬 AG</span></th>
        <th><span class="badge badge-blue">⭐ A*</span></th>
      </tr></thead>
      <tbody>
  `;
  rows.forEach(([label, ga, astar, best]) => {
    html += `<tr>
      <td style="color:var(--text-dim)">${label}</td>
      <td class="${best === 0 ? 'best' : ''}">${ga}</td>
      <td class="${best === 1 ? 'best' : ''}">${astar}</td>
    </tr>`;
  });
  html += `</tbody></table>
    <div style="margin-top:1rem;padding:0.75rem;background:var(--surface2);border:1px solid var(--border);border-radius:3px;font-size:0.72rem;color:var(--text-dim);line-height:1.6">
      <strong style="color:var(--text);font-family:var(--display);font-size:0.8rem;letter-spacing:0.08em;text-transform:uppercase">Análise</strong><br>
      O <strong style="color:var(--amber)">A*</strong> garante a solução ótima global usando heurística admissível (mochila fracionária), explorando sistematicamente a árvore de decisão com poda eficiente.<br><br>
      O <strong style="color:var(--amber)">Algoritmo Genético</strong> oferece boa performance em instâncias grandes. Eficiência de <strong>${((gaResult.totalValue/optVal)*100).toFixed(1)}%</strong> neste caso.
    </div>
  `;
  document.getElementById('compare-content').innerHTML = html;
  showTab('compare');
}

// ─────────────────────────────────────────
//  CHART (rendered locally from server data)
// ─────────────────────────────────────────
function drawChart(history) {
  document.getElementById('chart-empty').style.display = 'none';
  const canvas = document.getElementById('evolution-chart');
  canvas.width = canvas.offsetWidth;
  const ctx = chartCtx;
  const W = canvas.width, H = 220;
  const pad = { top: 20, right: 20, bottom: 35, left: 55 };
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;

  ctx.clearRect(0, 0, W, H);

  const allVals = [...history.best, ...history.avg];
  const minV = Math.min(...allVals) * 0.9;
  const maxV = Math.max(...allVals) * 1.05;
  const n    = history.best.length;

  const toX = i => pad.left + (i / (n - 1)) * pw;
  const toY = v => pad.top + ph - ((v - minV) / (maxV - minV)) * ph;

  // Grid lines
  ctx.strokeStyle = 'rgba(42,45,54,0.8)';
  ctx.lineWidth = 1;
  for (let g = 0; g <= 4; g++) {
    const y   = pad.top + (g / 4) * ph;
    const val = maxV - (g / 4) * (maxV - minV);
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke();
    ctx.fillStyle = '#4a4f5f';
    ctx.font = '10px Space Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(val.toFixed(0), pad.left - 6, y + 4);
  }
  // X labels
  ctx.textAlign = 'center';
  for (let g = 0; g <= 4; g++) {
    const i = Math.floor(g * (n - 1) / 4);
    ctx.fillStyle = '#4a4f5f';
    ctx.font = '10px Space Mono, monospace';
    ctx.fillText(i, toX(i), H - pad.bottom + 14);
  }
  ctx.fillStyle = '#4a4f5f';
  ctx.font = '9px Space Mono, monospace';
  ctx.fillText('Gerações', pad.left + pw / 2, H - 4);

  // Area fill under best
  ctx.save();
  ctx.beginPath();
  history.best.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
  ctx.lineTo(toX(n - 1), toY(minV));
  ctx.lineTo(toX(0), toY(minV));
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ph);
  grad.addColorStop(0, 'rgba(245,166,35,0.18)');
  grad.addColorStop(1, 'rgba(245,166,35,0)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Avg line (dashed)
  ctx.beginPath();
  ctx.strokeStyle = '#5c9de0';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  history.avg.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
  ctx.stroke();
  ctx.setLineDash([]);

  // Best line
  ctx.beginPath();
  ctx.strokeStyle = '#f5a623';
  ctx.lineWidth = 2;
  history.best.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
  ctx.stroke();
}
