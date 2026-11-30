const AppState = {
  plan: 'free',
  viewMode: 'empresario',
  tabs: [],
  activeTabId: null
};

const RegimeLabels = {
  simples: 'Simples Nacional',
  hibrido: 'Simples Híbrido',
  presumido: 'Lucro Presumido',
  real: 'Lucro Real'
};

document.getElementById('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  enterDemo('free');
});

function enterDemo(planType) {
  AppState.plan = planType;
  document.getElementById('login-screen').classList.add('hidden');
  updatePlanBadges();
  showRegimeSelector();
}

function logout() {
  AppState.tabs = [];
  AppState.activeTabId = null;
  document.getElementById('workspace-screen').classList.add('hidden');
  document.getElementById('regime-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

function updatePlanBadges() {
  const isPro = AppState.plan === 'pro';
  const badge = document.getElementById('plan-badge-home');
  badge.textContent = isPro ? 'PLANO PRO 👑' : 'PLANO GRATUITO';
  badge.className = isPro ? 'gold-card' : '';
  document.getElementById('drawer-plan-label').textContent = isPro ? 'Plano PRO Ativo 👑' : 'Plano Gratuito (Limitado)';
  document.querySelectorAll('.pro-lock').forEach(el => {
    isPro ? el.classList.add('hidden') : el.classList.remove('hidden');
  });
}

function showRegimeSelector() {
  document.getElementById('workspace-screen').classList.add('hidden');
  document.getElementById('regime-screen').classList.remove('hidden');
}

function selectRegime(regime) {
  if (AppState.plan === 'free' && regime !== 'simples') {
    openUpgradeModal();
    return;
  }
  if (AppState.plan === 'free' && AppState.tabs.length >= 1) {
    AppState.tabs = [];
  }

  const newTab = {
    id: 'tab_' + Date.now(),
    title: `${RegimeLabels[regime]} #${AppState.tabs.length + 1}`,
    regime,
    rbt12: 360000,
    anexo: 'anexo1',
    folha12: 50000,
    icmsIssRate: 18,
    fixedExpensePct: 12,
    cardFeePct: 3.5,
    mktFeePct: 16,
    mktFixedFee: 6,
    targetMargin: 20,
    useReforma2026: regime === 'hibrido',
    items: [
      { id: 1, name: 'Produto / Insumo Principal', ncm: '8471.30.19', value: 100, supplierRegime: 'real', customIcmsCredit: '', mvaPct: 0, isInterstate: false, isExempt: false }
    ]
  };

  AppState.tabs.push(newTab);
  AppState.activeTabId = newTab.id;
  document.getElementById('regime-screen').classList.add('hidden');
  document.getElementById('workspace-screen').classList.remove('hidden');
  renderAll();
}

function getActiveTab() { return AppState.tabs.find(t => t.id === AppState.activeTabId); }
function switchTab(id) { AppState.activeTabId = id; renderAll(); }

function closeTab(id, e) {
  e.stopPropagation();
  AppState.tabs = AppState.tabs.filter(t => t.id !== id);
  if (AppState.tabs.length === 0) { showRegimeSelector(); return; }
  if (AppState.activeTabId === id) AppState.activeTabId = AppState.tabs[AppState.tabs.length - 1].id;
  renderAll();
}

function setViewMode(mode) {
  AppState.viewMode = mode;
  const btnEmp = document.getElementById('mode-empresario');
  const btnCont = document.getElementById('mode-contador');
  if (btnEmp && btnCont) {
    btnEmp.style.background = mode === 'empresario' ? '#FFFFFF' : 'transparent';
    btnEmp.style.color = mode === 'empresario' ? '#0F172A' : '#64748B';
    btnCont.style.background = mode === 'contador' ? '#0F172A' : 'transparent';
    btnCont.style.color = mode === 'contador' ? '#FBBF24' : '#64748B';
  }
  renderWorkspace();
}

function addItemSlot() {
  const tab = getActiveTab();
  if (AppState.plan === 'free' && tab.items.length >= 3) { openUpgradeModal(); return; }
  tab.items.push({
    id: Date.now(), name: `Item / Custo #${tab.items.length + 1}`, ncm: '',
    value: 0, supplierRegime: 'simples', customIcmsCredit: '', mvaPct: 0, isInterstate: false, isExempt: false
  });
  renderWorkspace();
}

function removeItemSlot(itemId) {
  const tab = getActiveTab();
  if (tab.items.length <= 1) return;
  tab.items = tab.items.filter(i => i.id !== itemId);
  renderWorkspace();
}

function updateItem(itemId, field, val) {
  const item = getActiveTab()?.items.find(i => i.id === itemId);
  if (!item) return;
  item[field] = val;
  renderWorkspace();
}

function updateTabField(field, val) {
  const tab = getActiveTab();
  if (!tab) return;
  tab[field] = val;
  renderWorkspace();
}

function handleXMLUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const parsedItems = TaxEngine.parseNFeXML(e.target.result);
    if (parsedItems.length === 0) { alert('Nenhum produto encontrado neste XML.'); return; }
    const tab = getActiveTab();
    tab.items = AppState.plan === 'free' ? parsedItems.slice(0, 3) : parsedItems;
    renderWorkspace();
  };
  reader.readAsText(file);
}
const fmtBRL = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function renderAll() {
  const tabsEl = document.getElementById('tabs-container');
  tabsEl.innerHTML = AppState.tabs.map(t => {
    const active = t.id === AppState.activeTabId;
    return `
      <div onclick="switchTab('${t.id}')" style="background:${active ? '#0F172A' : '#F1F5F9'};color:${active ? '#FFF' : '#475569'};">
        <span>${t.title}</span>
        <span onclick="closeTab('${t.id}', event)" style="margin-left:6px;opacity:0.7;">✕</span>
      </div>`;
  }).join('');
  renderWorkspace();
}

function renderWorkspace() {
  const tab = getActiveTab();
  if (!tab) return;
  const isCont = AppState.viewMode === 'contador';
  const calc = TaxEngine.calculatePricing(tab);
  const loja = calc.channels.loja;
  const isLoss = !loja.valid || loja.profit <= 0;

  const col1HTML = `
    <div class="cockpit-col">
      <div class="panel-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="font-size:12px;color:#0F172A;">1. PARÂMETROS (${RegimeLabels[tab.regime].toUpperCase()})</strong>
        </div>
        <label style="display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;background:#EEF2FF;color:#4338CA;padding:8px 10px;border-radius:10px;margin-bottom:10px;cursor:pointer;">
          <input type="checkbox" style="width:auto;margin:0;" ${tab.useReforma2026 ? 'checked' : ''} onchange="updateTabField('useReforma2026', this.checked)" />
          Simular Reforma 2026 (CBS/IBS)
        </label>

        ${(tab.regime === 'simples' || tab.regime === 'hibrido') ? `
          <div class="grid-2">
            <div><label class="field-lbl">RBT12 (12m)</label><input type="number" value="${tab.rbt12}" oninput="updateTabField('rbt12', parseFloat(this.value)||0)" /></div>
            <div><label class="field-lbl">Folha 12m</label><input type="number" value="${tab.folha12}" oninput="updateTabField('folha12', parseFloat(this.value)||0)" /></div>
          </div>
          <label class="field-lbl">Anexo Simples Nacional</label>
          <select onchange="updateTabField('anexo', this.value)">
            <option value="anexo1" ${tab.anexo==='anexo1'?'selected':''}>Anexo I (Comércio)</option>
            <option value="anexo2" ${tab.anexo==='anexo2'?'selected':''}>Anexo II (Indústria)</option>
            <option value="anexo3" ${tab.anexo==='anexo3'?'selected':''}>Anexo III (Serviço)</option>
            <option value="anexo5" ${tab.anexo==='anexo5'?'selected':''}>Anexo V (Fator R)</option>
          </select>
        ` : `
          <label class="field-lbl">Alíquota ICMS / ISS Saída (%)</label>
          <input type="number" step="0.1" value="${tab.icmsIssRate}" oninput="updateTabField('icmsIssRate', parseFloat(this.value)||0)" />
        `}

        <div class="grid-2">
          <div><label class="field-lbl">Desp. Fixas (%)</label><input type="number" step="0.1" value="${tab.fixedExpensePct}" oninput="updateTabField('fixedExpensePct', parseFloat(this.value)||0)" /></div>
          <div><label class="field-lbl">Taxa Cartão (%)</label><input type="number" step="0.1" value="${tab.cardFeePct}" oninput="updateTabField('cardFeePct', parseFloat(this.value)||0)" /></div>
        </div>
        <div class="grid-2">
          <div><label class="field-lbl">Comissão Mkt (%)</label><input type="number" step="0.1" value="${tab.mktFeePct}" oninput="updateTabField('mktFeePct', parseFloat(this.value)||0)" /></div>
          <div><label class="field-lbl" style="color:#B45309;">Lucro Alvo (%)</label>
          <input type="number" step="0.5" value="${tab.targetMargin}" oninput="updateTabField('targetMargin', parseFloat(this.value)||0)" style="background:#FFFBEB;border-color:#FCD34D;color:#92400E;font-weight:800;" /></div>
        </div>
      </div>
    </div>
  `;

  const itemsHTML = calc.processedItems.map((item) => `
    <div class="${item.isExempt ? 'neutral-slot' : ''}" style="padding:14px;border-radius:16px;border:1px solid #E2E8F0;margin-bottom:10px;background:#FFF;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">
        <input type="text" value="${item.name}" onchange="updateItem(${item.id}, 'name', this.value)" style="font-weight:700;border:none;background:transparent;padding:2px;margin:0;flex:1;" />
        <button onclick="updateItem(${item.id}, 'isExempt', ${!item.isExempt})" style="padding:5px 9px;border-radius:8px;border:none;font-size:10px;font-weight:700;background:${item.isExempt ? '#334155' : '#F1F5F9'};color:${item.isExempt ? '#FFF' : '#475569'};">
          ${item.isExempt ? '⚪ Isento' : 'Tributável'}
        </button>
        ${tab.items.length > 1 ? `<button onclick="removeItemSlot(${item.id})" style="border:none;background:none;color:#EF4444;font-weight:800;">✕</button>` : ''}
      </div>

      <div class="grid-2">
        <div>
          <label class="field-lbl">Custo Compra (R$)</label>
          <input type="number" step="0.01" value="${item.value}" oninput="updateItem(${item.id}, 'value', parseFloat(this.value)||0)" style="background:#F0FDFA;border-color:#99F6E4;color:#0F766E;font-weight:800;" />
        </div>
        <div>
          <label class="field-lbl">Fornecedor</label>
          <select onchange="updateItem(${item.id}, 'supplierRegime', this.value)">
            <option value="simples" ${item.supplierRegime === 'simples' ? 'selected' : ''}>Simples Nacional</option>
            <option value="presumido" ${item.supplierRegime === 'presumido' ? 'selected' : ''}>Lucro Presumido</option>
            <option value="real" ${item.supplierRegime === 'real' ? 'selected' : ''}>Lucro Real</option>
          </select>
        </div>
      </div>

      ${isCont ? `
        <div class="grid-3" style="background:#F8FAFC;padding:8px;border-radius:10px;border:1px dashed #94A3B8;margin-bottom:8px;">
          <div><label class="field-lbl">NCM</label><input type="text" value="${item.ncm || ''}" onchange="updateItem(${item.id}, 'ncm', this.value)" placeholder="0000.00.00" style="margin:0;padding:5px;font-size:11px;" /></div>
          <div><label class="field-lbl">Créd. ICMS (%)</label><input type="number" step="0.1" value="${item.customIcmsCredit}" oninput="updateItem(${item.id}, 'customIcmsCredit', this.value)" placeholder="Auto" style="margin:0;padding:5px;font-size:11px;" /></div>
          <div><label class="field-lbl">MVA / ST (%)</label><input type="number" step="0.1" value="${item.mvaPct || 0}" oninput="updateItem(${item.id}, 'mvaPct', parseFloat(this.value)||0)" style="margin:0;padding:5px;font-size:11px;" /></div>
        </div>
      ` : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;">
        <label style="display:flex;align-items:center;gap:5px;font-weight:600;">
          <input type="checkbox" style="width:auto;margin:0;" ${item.isInterstate ? 'checked' : ''} onchange="updateItem(${item.id}, 'isInterstate', this.checked)" /> Interestadual
        </label>
        <strong style="color:#0D9488;">Líq: ${fmtBRL(item.netCost)}</strong>
      </div>
      ${item.note ? `<p style="margin-top:4px;font-size:10px;font-weight:700;color:#0D9488;">${item.note}</p>` : ''}
    </div>
  `).join('');

  const col2HTML = `
    <div class="cockpit-col">
      <div class="panel-box">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="font-size:12px;">2. COMPOSIÇÃO DE CUSTOS & INSUMOS</strong>
          <span style="font-size:11px;font-weight:700;color:#0D9488;">Total Líq: ${fmtBRL(calc.totalNetCost)}</span>
        </div>
        ${calc.hasSimplesSupplierWarning ? `<div style="padding:8px 10px;border-radius:10px;background:#FFFBEB;border:1px solid #F59E0B;color:#92400E;font-size:11px;font-weight:700;margin-bottom:10px;">⚠️ Fornecedor Simples reduz crédito no Lucro Real.</div>` : ''}
        ${itemsHTML}
        <button onclick="addItemSlot()" style="width:100%;padding:12px;border-radius:12px;border:2px dashed #CBD5E1;background:transparent;color:#475569;font-weight:700;font-size:12px;">
          + Adicionar Linha de Custo
        </button>
      </div>
    </div>
  `;
  const battleList = isCont ? TaxEngine.compareAllRegimes(tab) : [];
  const bestPrice = battleList.filter(b => b.valid).sort((a, b) => a.price - b.price)[0]?.regime;

  const costPct = loja.valid && loja.price > 0 ? Math.min(100, (calc.totalNetCost / loja.price) * 100) : 0;
  const taxPct = loja.valid && loja.price > 0 ? Math.min(100, (loja.taxVal / loja.price) * 100) : 0;
  const profPct = loja.valid && loja.price > 0 ? Math.max(0, 100 - costPct - taxPct) : 0;

  const auditoriaHTML = isCont ? `
    <div class="panel-box" style="background:#0F172A;color:#F8FAFC;border:none;">
      <p style="font-weight:800;color:#FBBF24;font-size:11px;margin-bottom:8px;">⚔️ BATALHA DE REGIMES (MENOR PREÇO)</p>
      <div class="grid-2" style="margin-bottom:12px;">
        ${battleList.map(b => `
          <div style="padding:8px;border-radius:10px;background:${b.regime === bestPrice ? 'rgba(245,158,11,0.22)' : '#1E293B'};border:1px solid ${b.regime === bestPrice ? '#F59E0B' : '#334155'};">
            <span style="font-size:10px;color:#94A3B8;display:block;">${RegimeLabels[b.regime]} ${b.regime === bestPrice ? '🏆' : ''}</span>
            <strong style="font-size:13px;color:${b.regime === bestPrice ? '#FBBF24' : '#FFF'};">${b.valid ? fmtBRL(b.price) : 'Inviável'}</strong>
          </div>
        `).join('')}
      </div>
      <p style="font-weight:800;color:#2DD4BF;font-size:11px;margin-bottom:6px;">📋 MEMÓRIA DE CÁLCULO AUDITÁVEL</p>
      <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span>Custo Bruto:</span><span>${fmtBRL(calc.totalBaseCost)}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#2DD4BF;margin-bottom:4px;"><span>(-) Créditos Entrada:</span><span>- ${fmtBRL(calc.totalCredits)}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#FB7185;margin-bottom:6px;"><span>(+) DIFAL / ST Entrada:</span><span>+ ${fmtBRL(calc.totalExtraTax)}</span></div>
      ${calc.taxBreakdown.map(t => `<div style="display:flex;justify-content:space-between;font-size:11px;color:#CBD5E1;margin-bottom:3px;"><span>• ${t.label}</span><span>${(t.rate * 100).toFixed(2)}%</span></div>`).join('')}
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#FBBF24;border-top:1px solid #334155;padding-top:6px;margin-top:6px;">
        <span>Carga Efetiva / Markup:</span><span>${((calc.exitTaxRate + calc.externalIvaRate) * 100).toFixed(2)}% • ${loja.markup.toFixed(2)}x</span>
      </div>
    </div>` : '';

  const col3HTML = `
    <div class="cockpit-col">
      <div class="panel-box ${isLoss ? 'loss-card' : 'gold-card'}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">
          <div>
            <span style="font-size:10px;font-weight:800;opacity:0.85;">3. PREÇO IDEAL (LOJA / PIX)</span>
            <h2 style="font-size:34px;font-weight:800;margin-top:2px;">${loja.valid ? fmtBRL(loja.price) : 'Inviável'}</h2>
          </div>
          <button onclick="openShareModal('single')" style="padding:8px 13px;border-radius:12px;border:1px solid rgba(255,255,255,0.3);background:rgba(255,255,255,0.18);color:#FFF;font-size:11px;font-weight:700;">Compartilhar ↗</button>
        </div>
        ${loja.valid ? `
          <div style="margin-bottom:14px;">
            <div style="height:8px;width:100%;background:rgba(0,0,0,0.2);border-radius:99px;overflow:hidden;display:flex;">
              <div style="width:${costPct}%;background:#2DD4BF;"></div>
              <div style="width:${taxPct}%;background:#0F172A;"></div>
              <div style="width:${profPct}%;background:#FEF08A;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:10px;margin-top:5px;font-weight:600;">
              <span>● Custo ${costPct.toFixed(0)}%</span><span>● Imposto ${taxPct.toFixed(0)}%</span><span>● Lucro ${profPct.toFixed(0)}%</span>
            </div>
          </div>` : ''}
        <div class="grid-3" style="padding-top:12px;border-top:1px solid rgba(255,255,255,0.25);font-size:11px;">
          <div><span style="opacity:0.85;display:block;">Lucro Líq.</span><strong style="font-size:15px;">${loja.valid ? fmtBRL(loja.profit) : 'Prejuízo'}</strong></div>
          <div><span style="opacity:0.85;display:block;">Impostos</span><strong style="font-size:15px;">${loja.valid ? fmtBRL(loja.taxVal) : '-'}</strong></div>
          <div><span style="opacity:0.85;display:block;">Markup</span><strong style="font-size:15px;">${loja.valid ? loja.markup.toFixed(2) + 'x' : '-'}</strong></div>
        </div>
      </div>
      <div class="panel-box">
        <strong style="display:block;font-size:11px;color:#64748B;margin-bottom:10px;">PREÇO POR CANAL (MESMA MARGEM)</strong>
        <div class="grid-2">
          <div style="padding:12px;border-radius:14px;background:#F8FAFC;border:1px solid #E2E8F0;">
            <span style="font-size:10px;font-weight:700;color:#475569;display:block;margin-bottom:3px;">Site / Cartão (+3,5%)</span>
            <span class="gold-text" style="font-size:16px;">${calc.channels.site.valid ? fmtBRL(calc.channels.site.price) : 'Inviável'}</span>
          </div>
          <div style="padding:12px;border-radius:14px;background:#F8FAFC;border:1px solid #E2E8F0;">
            <span style="font-size:10px;font-weight:700;color:#475569;display:block;margin-bottom:3px;">Marketplace (${tab.mktFeePct}%+R$${tab.mktFixedFee})</span>
            <span class="gold-text" style="font-size:16px;">${calc.channels.marketplace.valid ? fmtBRL(calc.channels.marketplace.price) : 'Inviável'}</span>
          </div>
        </div>
      </div>
      ${auditoriaHTML}
    </div>

    <div class="mobile-floating-bar">
      <div>
        <span style="font-size:10px;color:#94A3B8;display:block;font-weight:700;">PREÇO IDEAL LOJA</span>
        <strong style="font-size:18px;color:#FBBF24;">${loja.valid ? fmtBRL(loja.price) : 'Inviável'}</strong>
      </div>
      <div style="text-align:right;">
        <span style="font-size:10px;color:#94A3B8;display:block;">Lucro: <strong style="color:#2DD4BF;">${loja.valid ? fmtBRL(loja.profit) : '-'}</strong></span>
        <button onclick="openShareModal('single')" style="margin-top:2px;padding:4px 10px;border-radius:8px;border:none;background:#F59E0B;color:#0F172A;font-size:11px;font-weight:800;">Enviar ↗</button>
      </div>
    </div>
  `;

  document.getElementById('workspace-body').innerHTML = col1HTML + col2HTML + col3HTML;
}

function toggleDrawer() {
  const d = document.getElementById('side-drawer');
  const o = document.getElementById('drawer-overlay');
  const isClosed = d.classList.contains('-translate-x-full');
  d.classList.toggle('-translate-x-full', !isClosed);
  o.classList.toggle('hidden', !isClosed);
}

let shareScope = 'single';
function openShareModal(scope) {
  shareScope = scope;
  document.getElementById('share-modal-title').textContent = scope === 'bundle' ? 'Compartilhar Bloco Completo' : 'Compartilhar Estudo';
  document.getElementById('share-modal').classList.remove('hidden');
}
function closeShareModal() { document.getElementById('share-modal').classList.add('hidden'); }
function exportAllTabsBundle() {
  if (AppState.plan === 'free') { openUpgradeModal(); return; }
  openShareModal('bundle');
}

function executeShare(format) {
  if (format !== 'whatsapp' && AppState.plan === 'free') { closeShareModal(); openUpgradeModal(); return; }
  const targetTabs = shareScope === 'bundle' ? AppState.tabs : [getActiveTab()];
  if (format === 'whatsapp') {
    const lines = targetTabs.map(t => {
      const c = TaxEngine.calculatePricing(t);
      return `*${t.title}* (${RegimeLabels[t.regime]})\nCusto: ${fmtBRL(c.totalNetCost)} | Loja: ${fmtBRL(c.channels.loja.price)} | Mkt: ${fmtBRL(c.channels.marketplace.price)} | Lucro: ${fmtBRL(c.channels.loja.profit)}`;
    }).join('\n\n');
    window.open(`https://wa.me{encodeURIComponent('📊 *Estudo PRECIFICA*\n\n' + lines)}`, '_blank');
  } else if (format === 'pdf') {
    closeShareModal(); window.print();
  } else if (format === 'csv') {
    let csv = 'Aba;Regime;Custo;Preco Loja;Preco Site;Preco Marketplace;Lucro\n';
    targetTabs.forEach(t => {
      const c = TaxEngine.calculatePricing(t);
      csv += `${t.title};${RegimeLabels[t.regime]};${c.totalNetCost.toFixed(2)};${c.channels.loja.price.toFixed(2)};${c.channels.site.price.toFixed(2)};${c.channels.marketplace.price.toFixed(2)};${c.channels.loja.profit.toFixed(2)}\n`;
    });
    downloadFile(csv, 'precifica.csv', 'text/csv');
  } else if (format === 'xml') {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<PrecificaExport>\n`;
    targetTabs.forEach(t => {
      const c = TaxEngine.calculatePricing(t);
      xml += `  <Simulacao regime="${t.regime}" nome="${t.title}"><Custo>${c.totalNetCost.toFixed(2)}</Custo><PrecoLoja>${c.channels.loja.price.toFixed(2)}</PrecoLoja><Lucro>${c.channels.loja.profit.toFixed(2)}</Lucro></Simulacao>\n`;
    });
    xml += `</PrecificaExport>`;
    downloadFile(xml, 'precifica.xml', 'application/xml');
  }
  closeShareModal();
}

function downloadFile(content, filename, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
}

function openUpgradeModal() { document.getElementById('upgrade-modal').classList.remove('hidden'); }
function closeUpgradeModal() { document.getElementById('upgrade-modal').classList.add('hidden'); }
function activateProDemo() {
  AppState.plan = 'pro';
  updatePlanBadges();
  closeUpgradeModal();
  if (!document.getElementById('workspace-screen').classList.contains('hidden')) renderAll();
}
