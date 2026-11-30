const STORAGE_KEY = 'precifica_os_v2026';

const defaultClient = () => ({
  id: 'cli_' + Date.now(),
  name: 'Empresa Modelo Ltda',
  cnpj: '12.345.678/0001-99',
  uf: 'MT',
  activeTabId: 'tab_1',
  tabs: [{
    id: 'tab_1', title: 'Simples Nacional #1', regime: 'simples',
    rbt12: 360000, anexo: 'anexo1', folha12: 50000, icmsIssRate: 18,
    fixedExpensePct: 12, cardFeePct: 3.5, mktFeePct: 16, mktFixedFee: 6,
    targetMargin: 20, monthlyVolume: 150, annualGrowthPct: 18,
    reformaYear: 2026, useReforma2026: false,
    dateFilter: { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2027' },
    items: [{ id: 1, name: 'Produto Principal', ncm: '8471.30.19', value: 100, supplierRegime: 'real', customIcmsCredit: '', mvaPct: 0, isInterstate: false, isExempt: false }]
  }],
  payments: [
    { id: 'pix', name: 'PIX / Dinheiro', fee: 0, active: true },
    { id: 'deb', name: 'Cartão de Débito', fee: 1.49, active: true },
    { id: 'cred1', name: 'Crédito à Vista', fee: 3.5, active: true },
    { id: 'cred12', name: 'Crédito Parcelado 12x', fee: 11.9, active: true },
    { id: 'mkt', name: 'Marketplaces (ML/Shopee)', fee: 16.0, active: true }
  ],
  vault: []
});

let AppState = {
  plan: 'free',
  section: 'cockpit',
  wideMode: false,
  periodDrawerOpen: false,
  office: { name: 'Contabilidade Elite', crc: 'MT-012345/O', phone: '(65) 99999-0000', logoDataUrl: '' },
  clients: [defaultClient()],
  activeClientId: null
};
AppState.activeClientId = AppState.clients.id;

const RegimeLabels = { simples: 'Simples Nacional', hibrido: 'Simples Híbrido', presumido: 'Lucro Presumido', real: 'Lucro Real' };
const fmtBRL = (v) => (isNaN(v) ? 0 : v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.clients?.length) AppState = parsed;
    }
  } catch (e) {}
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState));
    const el = document.getElementById('autosave-status');
    if (el) { el.textContent = '● Salvo agora'; setTimeout(() => { el.textContent = '● Auto-Save'; }, 1200); }
  } catch (e) {}
}

loadSavedState();

function getClient() { return AppState.clients.find(c => c.id === AppState.activeClientId) || AppState.clients; }
function getTab() { const c = getClient(); return c.tabs.find(t => t.id === c.activeTabId) || c.tabs; }

document.getElementById('login-form').addEventListener('submit', (e) => { e.preventDefault(); enterDemo('free'); });

function enterDemo(plan) {
  AppState.plan = plan;
  persistState();
  document.getElementById('login-screen').classList.add('hidden');
  syncHeaderUI();
  showRegimeSelector();
}

function logout() {
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('regime-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

function syncHeaderUI() {
  const isPro = AppState.plan === 'pro';
  const badge = document.getElementById('plan-badge-home');
  if (badge) { badge.textContent = isPro ? 'PLANO PRO 👑' : 'PLANO GRATUITO'; badge.className = isPro ? 'gold-card' : ''; }
  document.getElementById('sidebar-plan-tag').textContent = isPro ? 'PLANO PRO 👑' : 'PLANO GRATUITO';
  document.getElementById('sidebar-office-name').textContent = AppState.office.name || 'Meu Escritório';
  document.getElementById('active-client-badge').textContent = getClient().name;

  const img = document.getElementById('sidebar-logo-img');
  const fb = document.getElementById('sidebar-logo-fallback');
  if (AppState.office.logoDataUrl) {
    img.src = AppState.office.logoDataUrl; img.classList.remove('hidden'); fb.classList.add('hidden');
  } else {
    img.classList.add('hidden'); fb.classList.remove('hidden'); fb.textContent = (AppState.office.name || 'PR').slice(0, 2).toUpperCase();
  }
  document.querySelectorAll('.pro-lock').forEach(el => isPro ? el.classList.add('hidden') : el.classList.remove('hidden'));
}

function showRegimeSelector() {
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('regime-screen').classList.remove('hidden');
}

function openWorkspaceDirect() {
  document.getElementById('regime-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  renderCurrentSection();
}

function selectRegime(regime) {
  if (AppState.plan === 'free' && regime !== 'simples') { openUpgradeModal(); return; }
  const client = getClient();
  if (AppState.plan === 'free') client.tabs = [];
  const newTab = {
    id: 'tab_' + Date.now(), title: `${RegimeLabels[regime]} #${client.tabs.length + 1}`, regime,
    rbt12: 360000, anexo: 'anexo1', folha12: 50000, icmsIssRate: 18,
    fixedExpensePct: 12, cardFeePct: 3.5, mktFeePct: 16, mktFixedFee: 6,
    targetMargin: 20, monthlyVolume: 150, annualGrowthPct: 18,
    reformaYear: 2026, useReforma2026: regime === 'hibrido',
    dateFilter: { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2027' },
    items: [{ id: Date.now(), name: 'Produto / Serviço Base', ncm: '8471.30.19', value: 100, supplierRegime: 'real', customIcmsCredit: '', mvaPct: 0, isInterstate: false, isExempt: false }]
  };
  client.tabs.push(newTab);
  client.activeTabId = newTab.id;
  persistState();
  AppState.section = 'cockpit';
  openWorkspaceDirect();
}
function toggleMobileNav() {
  document.getElementById('sidebar-nav').classList.toggle('open');
  document.getElementById('mobile-nav-overlay').classList.toggle('hidden');
}

function switchMenuSection(sec) {
  AppState.section = sec;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('nav-' + sec)?.classList.add('active');
  document.getElementById('cockpit-subbar').style.display = (sec === 'cockpit') ? 'flex' : 'none';
  if (window.innerWidth < 1024) {
    document.getElementById('sidebar-nav').classList.remove('open');
    document.getElementById('mobile-nav-overlay').classList.add('hidden');
  }
  renderCurrentSection();
}

function toggleWideMode() {
  AppState.wideMode = !AppState.wideMode;
  const btn = document.getElementById('btn-wide-toggle');
  btn.style.background = AppState.wideMode ? '#0F172A' : '#FFF';
  btn.style.color = AppState.wideMode ? '#FBBF24' : '#0F172A';
  renderCurrentSection();
}

function renderCurrentSection() {
  syncHeaderUI();
  renderTabsBar();
  const container = document.getElementById('view-container');
  const sec = AppState.section;
  if (sec === 'cockpit') container.innerHTML = buildCockpitHTML();
  else if (sec === 'visao360') container.innerHTML = buildVisao360HTML();
  else if (sec === 'reforma') container.innerHTML = buildReformaHTML();
  else if (sec === 'calculadoras') container.innerHTML = buildCalculadorasHTML();
  else if (sec === 'clientes') container.innerHTML = buildClientesHTML();
  else if (sec === 'pagamentos') container.innerHTML = buildPagamentosHTML();
  else if (sec === 'cofre') container.innerHTML = buildCofreHTML();
  else if (sec === 'escritorio') container.innerHTML = buildEscritorioHTML();
}

function renderTabsBar() {
  const client = getClient();
  const el = document.getElementById('tabs-container');
  if (!el) return;
  el.innerHTML = client.tabs.map(t => {
    const act = t.id === client.activeTabId;
    return `<div onclick="switchTab('${t.id}')" style="background:${act ? '#0F172A' : '#F1F5F9'};color:${act ? '#FFF' : '#475569'};">
      ${t.title} <span onclick="closeTab('${t.id}', event)" style="margin-left:6px;opacity:0.7;">✕</span>
    </div>`;
  }).join('');
}

function switchTab(id) { getClient().activeTabId = id; persistState(); renderCurrentSection(); }
function closeTab(id, e) {
  e.stopPropagation();
  const c = getClient();
  c.tabs = c.tabs.filter(t => t.id !== id);
  if (c.tabs.length === 0) { showRegimeSelector(); return; }
  c.activeTabId = c.tabs[c.tabs.length - 1].id;
  persistState(); renderCurrentSection();
}

function updateTab(field, val) { getTab()[field] = val; persistState(); renderCurrentSection(); }
function updateItem(id, field, val) {
  const it = getTab().items.find(i => i.id === id);
  if (it) { it[field] = val; persistState(); renderCurrentSection(); }
}
function addItemSlot() {
  const t = getTab();
  if (AppState.plan === 'free' && t.items.length >= 3) { openUpgradeModal(); return; }
  t.items.push({ id: Date.now(), name: `Insumo #${t.items.length + 1}`, ncm: '', value: 0, supplierRegime: 'simples', customIcmsCredit: '', mvaPct: 0, isInterstate: false, isExempt: false });
  persistState(); renderCurrentSection();
}
function removeItemSlot(id) {
  const t = getTab();
  if (t.items.length <= 1) return;
  t.items = t.items.filter(i => i.id !== id);
  persistState(); renderCurrentSection();
}
function buildCockpitHTML() {
  const client = getClient();
  const tab = getTab();
  const calc = TaxEngine.calculatePricing(tab);
  const loja = calc.channels.loja;
  const isLoss = !loja.valid || loja.profit <= 0;
  const battle = TaxEngine.compareAllRegimes(tab);
  const bestReg = battle.filter(b => b.valid).sort((a, b) => a.price - b.price)?.regime;

  const itemsRows = calc.processedItems.map(it => `
    <div class="desktop-item-row ${it.isExempt ? 'neutral-slot' : ''}">
      <div><label class="field-lbl">Item / Produto</label><input type="text" value="${it.name}" onchange="updateItem(${it.id},'name',this.value)" /></div>
      <div><label class="field-lbl">NCM</label><input type="text" value="${it.ncm || ''}" onchange="updateItem(${it.id},'ncm',this.value)" placeholder="0000.00" /></div>
      <div><label class="field-lbl">Custo (R$)</label><input type="number" step="0.01" value="${it.value}" oninput="updateItem(${it.id},'value',parseFloat(this.value)||0)" style="background:#F0FDFA;color:#0F766E;" /></div>
      <div><label class="field-lbl">Fornecedor</label>
        <select onchange="updateItem(${it.id},'supplierRegime',this.value)">
          <option value="simples" ${it.supplierRegime==='simples'?'selected':''}>Simples</option>
          <option value="presumido" ${it.supplierRegime==='presumido'?'selected':''}>Presumido</option>
          <option value="real" ${it.supplierRegime==='real'?'selected':''}>Lucro Real</option>
        </select>
      </div>
      <div><label class="field-lbl">Créd ICMS%</label><input type="number" value="${it.customIcmsCredit}" oninput="updateItem(${it.id},'customIcmsCredit',this.value)" placeholder="Auto" /></div>
      <div><label class="field-lbl">MVA/ST%</label><input type="number" value="${it.mvaPct||0}" oninput="updateItem(${it.id},'mvaPct',parseFloat(this.value)||0)" /></div>
      <div><label class="field-lbl">Líq. Real</label><div style="font-size:12px;font-weight:800;color:#0D9488;padding:6px 0;">${fmtBRL(it.netCost)}</div></div>
      <div style="display:flex;gap:4px;">
        <button onclick="updateItem(${it.id},'isExempt',${!it.isExempt})" style="padding:6px;border-radius:8px;border:none;font-size:10px;font-weight:800;background:${it.isExempt?'#334155':'#F1F5F9'};color:${it.isExempt?'#FFF':'#475569'};">${it.isExempt?'Isento':'Trib.'}</button>
        ${tab.items.length > 1 ? `<button onclick="removeItemSlot(${it.id})" style="border:none;background:none;color:#EF4444;font-weight:800;">✕</button>` : ''}
      </div>
    </div>`).join('');

  return `
    ${ChartsUI.renderOfficeLetterhead(AppState.office, client, tab.title)}
    <div class="cockpit-grid ${AppState.wideMode ? 'wide-expanded' : ''}">
      <div class="cockpit-col col-params">
        <div class="panel-box">
          <strong style="font-size:11px;display:block;margin-bottom:8px;">PARÂMETROS: ${RegimeLabels[tab.regime].toUpperCase()}</strong>
          ${(tab.regime === 'simples' || tab.regime === 'hibrido') ? `
            <div class="grid-2">
              <div><label class="field-lbl">RBT12 (12m)</label><input type="number" value="${tab.rbt12}" oninput="updateTab('rbt12',parseFloat(this.value)||0)" /></div>
              <div><label class="field-lbl">Folha 12m</label><input type="number" value="${tab.folha12}" oninput="updateTab('folha12',parseFloat(this.value)||0)" /></div>
            </div>
            <label class="field-lbl">Anexo (I a V)</label>
            <select onchange="updateTab('anexo',this.value)">
              <option value="anexo1" ${tab.anexo==='anexo1'?'selected':''}>Anexo I (Comércio)</option>
              <option value="anexo2" ${tab.anexo==='anexo2'?'selected':''}>Anexo II (Indústria)</option>
              <option value="anexo3" ${tab.anexo==='anexo3'?'selected':''}>Anexo III (Serviço)</option>
              <option value="anexo4" ${tab.anexo==='anexo4'?'selected':''}>Anexo IV (Obras/CPP 20% fora)</option>
              <option value="anexo5" ${tab.anexo==='anexo5'?'selected':''}>Anexo V (Fator R 28%)</option>
            </select>
            ${calc.simplesMeta?.gapFolha > 0 && tab.anexo === 'anexo5' ? `<div style="padding:7px;border-radius:9px;background:#FFFBEB;font-size:10px;color:#92400E;font-weight:700;margin-bottom:6px;">💡 Aumente folha em ${fmtBRL(calc.simplesMeta.gapFolha)}/ano p/ cair no Anexo III (6%).</div>` : ''}
          ` : `
            <label class="field-lbl">Alíquota ICMS / ISS (%)</label>
            <input type="number" step="0.1" value="${tab.icmsIssRate}" oninput="updateTab('icmsIssRate',parseFloat(this.value)||0)" />
          `}
          <div class="grid-2">
            <div><label class="field-lbl">Desp. Fixas %</label><input type="number" step="0.1" value="${tab.fixedExpensePct}" oninput="updateTab('fixedExpensePct',parseFloat(this.value)||0)" /></div>
            <div><label class="field-lbl">Cartão %</label><input type="number" step="0.1" value="${tab.cardFeePct}" oninput="updateTab('cardFeePct',parseFloat(this.value)||0)" /></div>
          </div>
          <div class="grid-2">
            <div><label class="field-lbl">Vol. Mensal (un)</label><input type="number" value="${tab.monthlyVolume}" oninput="updateTab('monthlyVolume',parseInt(this.value)||1)" /></div>
            <div><label class="field-lbl" style="color:#B45309;">Lucro Alvo %</label><input type="number" step="0.5" value="${tab.targetMargin}" oninput="updateTab('targetMargin',parseFloat(this.value)||0)" style="background:#FFFBEB;border-color:#FCD34D;" /></div>
          </div>
        </div>
      </div>

      <div class="cockpit-col">
        <div class="panel-box">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:11px;">GRADE DE CUSTOS & INSUMOS (${calc.processedItems.length})</strong>
            <strong style="font-size:11px;color:#0D9488;">Custo Líq. Total: ${fmtBRL(calc.totalNetCost)}</strong>
          </div>
          ${itemsRows}
          <button onclick="addItemSlot()" style="width:100%;padding:10px;border-radius:10px;border:2px dashed #CBD5E1;background:transparent;font-weight:700;font-size:11px;color:#475569;">+ Adicionar Item / Insumo</button>
        </div>
      </div>

      <div class="cockpit-col">
        <div class="panel-box ${isLoss ? 'loss-card' : 'gold-card'}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">
            <div><span style="font-size:10px;font-weight:800;opacity:0.85;">PREÇO IDEAL (LOJA / PIX)</span>
            <h2 style="font-size:30px;font-weight:800;">${loja.valid ? fmtBRL(loja.price) : 'Inviável'}</h2></div>
            <button onclick="openShareModal('single')" style="padding:7px 11px;border-radius:10px;border:1px solid rgba(255,255,255,0.3);background:rgba(255,255,255,0.2);color:#FFF;font-size:11px;font-weight:700;">Exportar ↗</button>
          </div>
          <div class="grid-3" style="padding-top:8px;border-top:1px solid rgba(255,255,255,0.25);font-size:11px;">
            <div><span style="opacity:0.8;display:block;">Lucro Líq.</span><strong>${loja.valid ? fmtBRL(loja.profit) : 'Prejuízo'}</strong></div>
            <div><span style="opacity:0.8;display:block;">Tributos</span><strong>${loja.valid ? fmtBRL(loja.taxVal) : '-'}</strong></div>
            <div><span style="opacity:0.8;display:block;">Markup</span><strong>${loja.valid ? loja.markup.toFixed(2)+'x' : '-'}</strong></div>
          </div>
        </div>

        <div class="panel-box" style="background:#0F172A;color:#F8FAFC;border:none;">
          <p style="font-size:10px;font-weight:800;color:#FBBF24;margin-bottom:6px;">⚔️ BATALHA DOS 4 REGIMES</p>
          <div class="grid-2" style="margin-bottom:10px;">
            ${battle.map(b => `<div style="padding:7px;border-radius:9px;background:${b.regime===bestReg?'rgba(245,158,11,0.2)':'#1E293B'};border:1px solid ${b.regime===bestReg?'#F59E0B':'#334155'};">
              <span style="font-size:9px;color:#94A3B8;display:block;">${RegimeLabels[b.regime]} ${b.regime===bestReg?'🏆':''}</span>
              <strong style="font-size:12px;color:${b.regime===bestReg?'#FBBF24':'#FFF'};">${b.valid ? fmtBRL(b.price) : 'Inviável'}</strong>
            </div>`).join('')}
          </div>
          <p style="font-size:10px;font-weight:800;color:#2DD4BF;margin-bottom:4px;">📋 MEMÓRIA DE CÁLCULO</p>
          ${calc.taxBreakdown.map(t => `<div style="display:flex;justify-content:space-between;font-size:11px;color:#CBD5E1;"><span>• ${t.label}</span><span>${(t.rate*100).toFixed(2)}%</span></div>`).join('')}
        </div>
      </div>
    </div>
    <div class="mobile-floating-bar">
      <div><span style="font-size:9px;color:#94A3B8;display:block;">PREÇO LOJA</span><strong style="font-size:17px;color:#FBBF24;">${loja.valid ? fmtBRL(loja.price) : 'Inviável'}</strong></div>
      <button onclick="openShareModal('single')" style="padding:6px 12px;border-radius:9px;border:none;background:#F59E0B;color:#0F172A;font-size:11px;font-weight:800;">Exportar ↗</button>
    </div>`;
}
function parseMonthInput(val, defaultVal) {
  if (!val) return defaultVal;
  const str = String(val).toLowerCase().trim();
  if (str.includes('todo') || str.includes('ano')) return defaultVal;
  const num = parseInt(str);
  if (!isNaN(num) && num >= 1 && num <= 12) return num;
  const map = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  return map[str.slice(0, 3)] || defaultVal;
}

function togglePeriodDrawer() {
  AppState.periodDrawerOpen = !AppState.periodDrawerOpen;
  renderCurrentSection();
}

function applyCustomPeriod() {
  const t = getTab();
  const fm = document.getElementById('df-from-month')?.value || '';
  const fy = document.getElementById('df-from-year')?.value || '2026';
  const tm = document.getElementById('df-to-month')?.value || '';
  const ty = document.getElementById('df-to-year')?.value || fy;
  t.dateFilter = { active: true, fromMonth: fm, fromYear: fy, toMonth: tm, toYear: ty };
  AppState.periodDrawerOpen = false;
  persistState(); renderCurrentSection();
}

function applyPresetYears(yearsCount) {
  const t = getTab();
  t.dateFilter = { active: true, fromMonth: '', fromYear: '2026', toMonth: '', toYear: String(2026 + yearsCount - 1) };
  AppState.periodDrawerOpen = false;
  persistState(); renderCurrentSection();
}

function resetSmartPeriod() {
  const t = getTab();
  t.dateFilter = { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2027' };
  AppState.periodDrawerOpen = false;
  persistState(); renderCurrentSection();
}

function buildVisao360HTML() {
  const client = getClient();
  const tab = getTab();
  const df = tab.dateFilter || { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2027' };

  const startY = df.active ? (parseInt(df.fromYear) || 2026) : 2026;
  const startM = df.active ? parseMonthInput(df.fromMonth, 1) : 1;
  const endY = df.active ? (parseInt(df.toYear) || startY) : 2027;
  const endM = df.active ? parseMonthInput(df.toMonth, 12) : 12;

  const series = TaxEngine.simulateDateRange(tab, startY, startM, endY, endM);
  const sum = (arr, k) => arr.reduce((a, b) => a + b[k], 0);
  const totRev = sum(series, 'revenue'), totTax = sum(series, 'tax'), totProf = sum(series, 'profit');
  const totalMonths = series.length;

  const pillLabel = df.active
    ? `Amostragem: ${String(startM).padStart(2,'0')}/${startY} → ${String(endM).padStart(2,'0')}/${endY}`
    : 'Contínuo Inteligente';

  const donutHTML = ChartsUI.renderDonut([
    { label: 'Custos & Despesas', val: Math.max(0, totRev - totTax - totProf), color: '#0D9488' },
    { label: 'Carga Tributária', val: totTax, color: '#334155' },
    { label: 'Lucro Líquido', val: Math.max(0, totProf), color: '#D97706' }
  ], fmtBRL(totRev), `${totalMonths} meses`);

  return `
    ${ChartsUI.renderOfficeLetterhead(AppState.office, client, `Visão 360° • ${pillLabel}`)}

    <div class="grid-4" style="margin-bottom:12px;">
      <div class="panel-box"><label class="field-lbl">Receita no Período (${totalMonths}m)</label><strong style="font-size:18px;">${fmtBRL(totRev)}</strong></div>
      <div class="panel-box gold-card"><label class="field-lbl" style="color:#FEF3C7;">Lucro Líquido Real</label><strong style="font-size:18px;">${fmtBRL(totProf)}</strong></div>
      <div class="panel-box"><label class="field-lbl">Carga Tributária Total</label><strong style="font-size:18px;color:#DC2626;">${fmtBRL(totTax)}</strong></div>
      <div class="panel-box"><label class="field-lbl">Média Mensal de Lucro</label><strong style="font-size:18px;color:#0D9488;">${fmtBRL(totProf / (totalMonths || 1))}</strong></div>
    </div>

    <div class="grid-2">
      <div class="panel-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
          <strong style="font-size:12px;">EVOLUÇÃO CONTÍNUA</strong>
          <div style="display:flex;align-items:center;gap:6px;">
            ${df.active ? `<button onclick="resetSmartPeriod()" style="padding:5px 9px;border-radius:8px;border:1px solid #CBD5E1;background:#FFF;font-size:10px;font-weight:800;color:#0F172A;">↺ Modo Inteligente</button>` : ''}
            <button onclick="togglePeriodDrawer()" style="padding:5px 10px;border-radius:8px;border:1px solid #CBD5E1;background:#F8FAFC;font-size:10px;font-weight:800;color:#0F172A;">
              📅 Período: ${pillLabel} ▾
            </button>
          </div>
        </div>

        ${AppState.periodDrawerOpen ? `
          <div style="padding:12px;border-radius:14px;background:#F8FAFC;border:1px solid #CBD5E1;margin-bottom:12px;">
            <span style="font-size:10px;font-weight:800;color:#475569;display:block;margin-bottom:8px;">DIGITE OU ROLE AS GAVETAS (2006 A 2033+):</span>
            <div class="grid-2" style="margin-bottom:6px;">
              <div><label class="field-lbl">De: Mês (Opcional)</label><input list="months-list" id="df-from-month" value="${df.fromMonth}" placeholder="Jan (Padrão)" /></div>
              <div><label class="field-lbl">De: Ano *</label><input list="years-list" id="df-from-year" value="${df.fromYear}" placeholder="Ex: 2006 ou 2026" /></div>
            </div>
            <div class="grid-2" style="margin-bottom:8px;">
              <div><label class="field-lbl">Até: Mês (Opcional)</label><input list="months-list" id="df-to-month" value="${df.toMonth}" placeholder="Dez (Padrão)" /></div>
              <div><label class="field-lbl">Até: Ano **</label><input list="years-list" id="df-to-year" value="${df.toYear}" placeholder="Ex: 2026 ou 2033" /></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
              <div style="display:flex;gap:4px;">
                <button onclick="applyPresetYears(1)" style="padding:5px 8px;border-radius:7px;border:1px solid #CBD5E1;background:#FFF;font-size:10px;font-weight:700;">1 Ano</button>
                <button onclick="applyPresetYears(5)" style="padding:5px 8px;border-radius:7px;border:1px solid #CBD5E1;background:#FFF;font-size:10px;font-weight:700;">5 Anos</button>
                <button onclick="applyPresetYears(10)" style="padding:5px 8px;border-radius:7px;border:1px solid #CBD5E1;background:#FFF;font-size:10px;font-weight:700;">10 Anos</button>
              </div>
              <button onclick="applyCustomPeriod()" class="gold-card" style="padding:6px 12px;border-radius:8px;font-size:11px;font-weight:800;">Aplicar Amostragem</button>
            </div>
          </div>
        ` : ''}

        ${ChartsUI.renderCleanProjectionChart(series)}
      </div>

      <div class="panel-box">
        <strong style="font-size:12px;display:block;margin-bottom:10px;">COMPOSIÇÃO DO PERÍODO SELECIONADO</strong>
        ${donutHTML}
      </div>
    </div>`;
}
function buildReformaHTML() {
  const tab = getTab();
  const years =;
  const curYear = tab.reformaYear || 2026;
  const calc = TaxEngine.calculatePricing(tab, curYear);
  const loja = calc.channels.loja;

  const yearPills = years.map(y => `
    <button onclick="updateTab('reformaYear', ${y})" style="padding:7px 12px;border-radius:10px;border:none;font-size:11px;font-weight:800;background:${y===curYear?'#D97706':'#F1F5F9'};color:${y===curYear?'#FFF':'#334155'};">
      ${y}
    </button>`).join('');

  return `
    <div class="panel-box">
      <strong style="font-size:13px;display:block;margin-bottom:8px;">📈 LINHA DO TEMPO DA REFORMA TRIBUTÁRIA (2026–2033)</strong>
      <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;">${yearPills}</div>
      <p style="font-size:11px;font-weight:700;color:#4338CA;margin-top:4px;">Fase ${curYear}: ${calc.refLabel}</p>
    </div>
    <div class="grid-3">
      <div class="panel-box"><label class="field-lbl">Preço Base Atual (2026)</label><strong style="font-size:20px;">${fmtBRL(calc.frozenPrice)}</strong></div>
      <div class="panel-box gold-card"><label class="field-lbl" style="color:#FEF3C7;">Novo Preço Ideal (${curYear})</label><strong style="font-size:20px;">${fmtBRL(loja.price)}</strong><span style="display:block;font-size:10px;">Lucro protegido: ${fmtBRL(loja.profit)}</span></div>
      <div class="panel-box ${calc.noRepriceProfit < loja.profit ? 'loss-card' : ''}"><label class="field-lbl" style="color:#FFF;">Lucro SEM Re-precificar</label><strong style="font-size:20px;">${fmtBRL(calc.noRepriceProfit)}</strong></div>
    </div>
    <div class="panel-box">
      <strong style="font-size:12px;display:block;margin-bottom:8px;">ÍNDICES & COMPOSIÇÃO TRIBUTÁRIA (${curYear})</strong>
      <div class="grid-3" style="margin-bottom:10px;background:#F8FAFC;padding:10px;border-radius:12px;">
        <div><label class="field-lbl">Markup Divisor</label><strong>${loja.divisor.toFixed(4)}</strong></div>
        <div><label class="field-lbl">Markup Multiplicador</label><strong>${loja.markup.toFixed(2)}x</strong></div>
        <div><label class="field-lbl">Mark-Up %</label><strong>${((loja.markup - 1) * 100).toFixed(1)}%</strong></div>
      </div>
      ${calc.taxBreakdown.map(t => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid #F1F5F9;"><span>${t.label}</span><strong>${(t.rate*100).toFixed(2)}%</strong></div>`).join('')}
    </div>`;
}

function buildCalculadorasHTML() {
  return `
    <div class="grid-2">
      <div class="panel-box">
        <strong style="font-size:13px;display:block;margin-bottom:8px;">🔢 Calculadora Rápida DIFAL</strong>
        <label class="field-lbl">Valor Operação (R$)</label><input type="number" id="calc-difal-val" value="1000" oninput="runQuickCalcs()" />
        <div class="grid-2">
          <div><label class="field-lbl">Alíq. Inter %</label><input type="number" id="calc-difal-inter" value="7" oninput="runQuickCalcs()" /></div>
          <div><label class="field-lbl">Alíq. Interna %</label><input type="number" id="calc-difal-intra" value="17" oninput="runQuickCalcs()" /></div>
        </div>
        <div style="padding:10px;border-radius:10px;background:#F0FDFA;font-size:12px;font-weight:800;color:#0F766E;" id="res-difal">DIFAL Estimado: R$ 100,00</div>
      </div>
      <div class="panel-box">
        <strong style="font-size:13px;display:block;margin-bottom:8px;">🔄 Markup Reverso (Preço Praticado)</strong>
        <label class="field-lbl">Preço de Venda Praticado (R$)</label><input type="number" id="calc-rev-price" value="200" oninput="runQuickCalcs()" />
        <label class="field-lbl">Custo Total + Impostos (R$)</label><input type="number" id="calc-rev-cost" value="145" oninput="runQuickCalcs()" />
        <div style="padding:10px;border-radius:10px;background:#FFFBEB;font-size:12px;font-weight:800;color:#B45309;" id="res-rev">Margem Líquida Real: 27,50% (R$ 55,00)</div>
      </div>
    </div>`;
}

function runQuickCalcs() {
  const v = parseFloat(document.getElementById('calc-difal-val')?.value) || 0;
  const inter = parseFloat(document.getElementById('calc-difal-inter')?.value) || 0;
  const intra = parseFloat(document.getElementById('calc-difal-intra')?.value) || 0;
  if (document.getElementById('res-difal')) document.getElementById('res-difal').textContent = `DIFAL Estimado: ${fmtBRL(Math.max(0, v * ((intra - inter) / 100)))}`;
  const p = parseFloat(document.getElementById('calc-rev-price')?.value) || 0;
  const c = parseFloat(document.getElementById('calc-rev-cost')?.value) || 0;
  if (document.getElementById('res-rev')) document.getElementById('res-rev').textContent = `Margem Líquida Real: ${(p > 0 ? ((p - c) / p) * 100 : 0).toFixed(2)}% (${fmtBRL(p - c)})`;
}

function buildClientesHTML() {
  const list = AppState.clients.map(c => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:12px;border:1px solid ${c.id===AppState.activeClientId?'#D97706':'#E2E8F0'};background:${c.id===AppState.activeClientId?'#FFFBEB':'#FFF'};margin-bottom:8px;">
      <div><strong style="font-size:13px;">${c.name}</strong><span style="display:block;font-size:11px;color:#64748B;">CNPJ: ${c.cnpj || '-'} • UF: ${c.uf}</span></div>
      <button onclick="selectClient('${c.id}')" style="padding:7px 12px;border-radius:9px;border:none;background:#0F172A;color:#FFF;font-size:11px;font-weight:700;">${c.id===AppState.activeClientId?'Ativo ✓':'Abrir'}</button>
    </div>`).join('');

  return `
    <div class="panel-box">
      <strong style="font-size:14px;display:block;margin-bottom:10px;">🏢 CARTEIRA MULTI-EMPRESAS (${AppState.clients.length})</strong>
      <div class="grid-3" style="margin-bottom:10px;">
        <input type="text" id="new-cli-name" placeholder="Razão Social da Empresa" />
        <input type="text" id="new-cli-cnpj" placeholder="CNPJ" />
        <button onclick="addNewClient()" class="gold-card" style="border-radius:9px;font-weight:800;font-size:12px;margin-bottom:4px;">+ Cadastrar Cliente</button>
      </div>
      ${list}
    </div>`;
}

function addNewClient() {
  if (AppState.plan === 'free' && AppState.clients.length >= 1) { openUpgradeModal(); return; }
  const name = document.getElementById('new-cli-name').value.trim();
  const cnpj = document.getElementById('new-cli-cnpj').value.trim();
  if (!name) return;
  const nc = defaultClient();
  nc.name = name; nc.cnpj = cnpj;
  AppState.clients.push(nc);
  AppState.activeClientId = nc.id;
  persistState(); switchMenuSection('cockpit');
}
function selectClient(id) { AppState.activeClientId = id; persistState(); switchMenuSection('cockpit'); }
function buildPagamentosHTML() {
  const client = getClient();
  const rows = client.payments.map((p, idx) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-bottom:1px solid #F1F5F9;">
      <div><strong style="font-size:13px;display:block;">${p.name}</strong><span style="font-size:11px;color:#64748B;">Taxa: </span>
      <input type="number" step="0.1" value="${p.fee}" onchange="updatePayFee(${idx}, parseFloat(this.value)||0)" style="width:70px;display:inline-block;padding:4px;margin:0;" /> %</div>
      <label class="switch"><input type="checkbox" ${p.active?'checked':''} onchange="togglePayActive(${idx}, this.checked)"><span class="slider"></span></label>
    </div>`).join('');
  return `<div class="panel-box"><strong style="font-size:14px;display:block;margin-bottom:8px;">💳 MEIOS DE RECEBIMENTO (${client.name})</strong>${rows}</div>`;
}
function updatePayFee(idx, val) {
  const c = getClient(); c.payments[idx].fee = val;
  if (c.payments[idx].id === 'cred1') getTab().cardFeePct = val;
  if (c.payments[idx].id === 'mkt') getTab().mktFeePct = val;
  persistState();
}
function togglePayActive(idx, val) { getClient().payments[idx].active = val; persistState(); }

function buildCofreHTML() {
  const client = getClient();
  const list = (client.vault || []).map((v, i) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:12px;border:1px solid #E2E8F0;margin-bottom:8px;">
      <div><strong style="font-size:13px;">${v.label}</strong><span style="display:block;font-size:11px;color:#64748B;">Salvo em ${v.date}</span></div>
      <button onclick="restoreFromVault(${i})" style="padding:7px 12px;border-radius:9px;border:none;background:#0F172A;color:#FFF;font-size:11px;font-weight:700;">Restaurar</button>
    </div>`).join('') || '<p style="font-size:12px;color:#64748B;">Nenhum estudo salvo no cofre deste cliente ainda.</p>';
  return `<div class="panel-box"><strong style="font-size:14px;display:block;margin-bottom:10px;">📂 COFRE DE ESTUDOS (${client.name})</strong>${list}</div>`;
}
function saveStudyToVault() {
  const client = getClient();
  const label = prompt('Nome para guardar este estudo:', `${getTab().title} - ${new Date().toLocaleDateString('pt-BR')}`);
  if (!label) return;
  client.vault.unshift({ label, date: new Date().toLocaleString('pt-BR'), snapshot: JSON.parse(JSON.stringify(client.tabs)) });
  persistState(); alert('Estudo guardado com segurança no cofre!');
}
function restoreFromVault(idx) {
  const client = getClient();
  const item = client.vault[idx];
  if (!item) return;
  client.tabs = JSON.parse(JSON.stringify(item.snapshot));
  client.activeTabId = client.tabs[0].id;
  persistState(); switchMenuSection('cockpit');
}

function buildEscritorioHTML() {
  const o = AppState.office;
  return `
    <div class="panel-box" style="max-width:540px;">
      <strong style="font-size:14px;display:block;margin-bottom:12px;">⚙️ IDENTIDADE DO ESCRITÓRIO (WHITE-LABEL PDF)</strong>
      <label class="field-lbl">Nome do Escritório / Empresa</label><input type="text" value="${o.name}" oninput="AppState.office.name=this.value;persistState();syncHeaderUI();" />
      <div class="grid-2">
        <div><label class="field-lbl">Registro CRC</label><input type="text" value="${o.crc}" oninput="AppState.office.crc=this.value;persistState();" /></div>
        <div><label class="field-lbl">Telefone / WhatsApp</label><input type="text" value="${o.phone}" oninput="AppState.office.phone=this.value;persistState();" /></div>
      </div>
      <label class="field-lbl">Logomarca (Aparece no cabeçalho dos Laudos PDF)</label><input type="file" accept="image/*" onchange="handleLogoUpload(event)" />
    </div>`;
}
function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => { AppState.office.logoDataUrl = ev.target.result; persistState(); renderCurrentSection(); };
  r.readAsDataURL(file);
}

function handleXMLUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const parsed = TaxEngine.parseNFeXML(e.target.result);
    if (!parsed.length) { alert('Nenhum produto encontrado no XML.'); return; }
    const tab = getTab();
    tab.items = AppState.plan === 'free' ? parsed.slice(0, 3) : parsed;
    persistState(); renderCurrentSection();
  };
  reader.readAsText(file);
}

function handleCSVUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const parsed = TaxEngine.parseCSVSheet(e.target.result);
    if (!parsed.length) { alert('Não foi possível ler itens válidos na planilha CSV. Use colunas: Produto;NCM;Custo;Fornecedor'); return; }
    const tab = getTab();
    tab.items = AppState.plan === 'free' ? parsed.slice(0, 3) : parsed;
    persistState(); renderCurrentSection();
  };
  reader.readAsText(file);
}

let shareScope = 'single';
function openShareModal(sc) { shareScope = sc; document.getElementById('share-modal').classList.remove('hidden'); }
function closeShareModal() { document.getElementById('share-modal').classList.add('hidden'); }

function executeShare(fmt) {
  if (fmt !== 'whatsapp' && fmt !== 'copy' && AppState.plan === 'free') { closeShareModal(); openUpgradeModal(); return; }
  const client = getClient();
  const tabs = shareScope === 'bundle' ? client.tabs : [getTab()];
  const textReport = tabs.map(t => {
    const c = TaxEngine.calculatePricing(t);
    return `*${t.title}* (${RegimeLabels[t.regime]})\nCusto Líq: ${fmtBRL(c.totalNetCost)} | Loja: ${fmtBRL(c.channels.loja.price)} | Mkt: ${fmtBRL(c.channels.marketplace.price)} | Lucro: ${fmtBRL(c.channels.loja.profit)}`;
  }).join('\n\n');

  if (fmt === 'whatsapp') window.open(`https://wa.me{encodeURIComponent(`📊 *${AppState.office.name} — Estudo ${client.name}*\n\n` + textReport)}`, '_blank');
  else if (fmt === 'copy') { navigator.clipboard.writeText(`${AppState.office.name} (CRC: ${AppState.office.crc})\nCliente: ${client.name}\n\n` + textReport); alert('Parecer técnico copiado!'); }
  else if (fmt === 'pdf') { closeShareModal(); window.print(); }
  else if (fmt === 'csv') {
    let csv = 'Cliente;Estudo;Regime;Custo;Preco Loja;Preco Marketplace;Lucro\n';
    tabs.forEach(t => { const c = TaxEngine.calculatePricing(t); csv += `${client.name};${t.title};${RegimeLabels[t.regime]};${c.totalNetCost.toFixed(2)};${c.channels.loja.price.toFixed(2)};${c.channels.marketplace.price.toFixed(2)};${c.channels.loja.profit.toFixed(2)}\n`; });
    downloadFile(csv, `precifica-${client.name}.csv`, 'text/csv');
  } else if (fmt === 'xml') {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<PrecificaExport cliente="${client.name}">\n`;
    tabs.forEach(t => { const c = TaxEngine.calculatePricing(t); xml += `  <Estudo nome="${t.title}" regime="${t.regime}"><Custo>${c.totalNetCost.toFixed(2)}</Custo><PrecoLoja>${c.channels.loja.price.toFixed(2)}</PrecoLoja><Lucro>${c.channels.loja.profit.toFixed(2)}</Lucro></Estudo>\n`; });
    xml += `</PrecificaExport>`;
    downloadFile(xml, `precifica-${client.name}.xml`, 'application/xml');
  }
  closeShareModal();
}

function downloadFile(content, filename, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename; a.click();
}

function openUpgradeModal() { document.getElementById('upgrade-modal').classList.remove('hidden'); }
function closeUpgradeModal() { document.getElementById('upgrade-modal').classList.add('hidden'); }
function activateProDemo() {
  AppState.plan = 'pro'; persistState(); syncHeaderUI(); closeUpgradeModal();
  if (!document.getElementById('app-shell').classList.contains('hidden')) renderCurrentSection();
}
