const AppState = {
  plan: 'free', // 'free' ou 'pro'
  viewMode: 'empresario', // 'empresario' ou 'contador'
  tabs: [],
  activeTabId: null
};

const RegimeLabels = {
  simples: 'Simples Nacional',
  hibrido: 'Simples Híbrido',
  presumido: 'Lucro Presumido',
  real: 'Lucro Real'
};

// Login & Navegação Inicial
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
  document.getElementById('plan-badge-home').textContent = isPro ? 'PLANO PRO 👑' : 'PLANO GRATUITO';
  document.getElementById('plan-badge-home').className = isPro
    ? 'px-3 py-1 rounded-full text-xs font-extrabold gold-card'
    : 'px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700';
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
    AppState.tabs = []; // No gratuito mantém 1 aba ativa
  }

  const newTab = {
    id: 'tab_' + Date.now(),
    title: `${RegimeLabels[regime]} #${AppState.tabs.length + 1}`,
    regime,
    rbt12: 360000,
    anexo: 'anexo1',
    folha12: 50000,
    activityType: 'comercio',
    icmsIssRate: 18,
    fixedExpensePct: 12,
    cardFeePct: 3.5,
    mktFeePct: 16,
    mktFixedFee: 6,
    targetMargin: 20,
    useReforma2026: regime === 'hibrido',
    items: [
      { id: 1, name: 'Produto / Insumo Principal', value: 100, supplierRegime: 'real', isInterstate: false, isExempt: false }
    ]
  };

  AppState.tabs.push(newTab);
  AppState.activeTabId = newTab.id;
  document.getElementById('regime-screen').classList.add('hidden');
  document.getElementById('workspace-screen').classList.remove('hidden');
  renderAll();
}

function getActiveTab() {
  return AppState.tabs.find(t => t.id === AppState.activeTabId);
}

function switchTab(id) {
  AppState.activeTabId = id;
  renderAll();
}

function closeTab(id, e) {
  e.stopPropagation();
  AppState.tabs = AppState.tabs.filter(t => t.id !== id);
  if (AppState.tabs.length === 0) {
    showRegimeSelector();
    return;
  }
  if (AppState.activeTabId === id) {
    AppState.activeTabId = AppState.tabs[AppState.tabs.length - 1].id;
  }
  renderAll();
}

function setViewMode(mode) {
  AppState.viewMode = mode;
  document.getElementById('mode-empresario').className = mode === 'empresario'
    ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-sm'
    : 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-500';
  document.getElementById('mode-contador').className = mode === 'contador'
    ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-sm'
    : 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-500';
  renderWorkspace();
}

// Slots Dinâmicos
function addItemSlot() {
  const tab = getActiveTab();
  if (AppState.plan === 'free' && tab.items.length >= 3) {
    openUpgradeModal();
    return;
  }
  tab.items.push({
    id: Date.now(),
    name: `Item / Custo #${tab.items.length + 1}`,
    value: 0,
    supplierRegime: 'simples',
    isInterstate: false,
    isExempt: false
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
  const tab = getActiveTab();
  const item = tab.items.find(i => i.id === itemId);
  if (!item) return;
  item[field] = val;
  renderWorkspace();
}

function updateTabField(field, val) {
  const tab = getActiveTab();
  tab[field] = val;
  renderWorkspace();
}

// Importação XML NF-e
function handleXMLUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const parsedItems = TaxEngine.parseNFeXML(e.target.result);
    if (parsedItems.length === 0) {
      alert('Nenhum produto encontrado neste XML.');
      return;
    }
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
      <div onclick="switchTab('${t.id}')" class="cursor-pointer px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 transition ${active ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600'}">
        <span>${t.title}</span>
        <span onclick="closeTab('${t.id}', event)" class="opacity-60 hover:opacity-100 ml-1">✕</span>
      </div>`;
  }).join('');
  renderWorkspace();
}

function renderWorkspace() {
  const tab = getActiveTab();
  if (!tab) return;
  const calc = TaxEngine.calculatePricing(tab);
  const loja = calc.channels.loja;
  const isLoss = !loja.valid || loja.profit <= 0;

  const itemsHTML = calc.processedItems.map((item) => `
    <div class="p-4 rounded-2xl border border-slate-200 bg-white transition ${item.isExempt ? 'neutral-slot' : ''}">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <input type="text" value="${item.name}" onchange="updateItem(${item.id}, 'name', this.value)"
          class="font-bold text-sm text-slate-800 bg-transparent border-b border-transparent focus:border-slate-400 focus:outline-none flex-1" />
        <div class="flex items-center gap-2">
          <button onclick="updateItem(${item.id}, 'isExempt', ${!item.isExempt})"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold ${item.isExempt ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'}">
            ${item.isExempt ? '⚪ Isento / Sem Imposto' : 'Tributável'}
          </button>
          ${tab.items.length > 1 ? `<button onclick="removeItemSlot(${item.id})" class="text-xs text-red-400 font-bold px-1">✕</button>` : ''}
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label class="block text-[11px] font-semibold text-slate-500 mb-1">Valor de Compra (R$)</label>
          <input type="number" step="0.01" value="${item.value}" oninput="updateItem(${item.id}, 'value', parseFloat(this.value)||0)"
            class="w-full px-3 py-2 rounded-xl bg-teal-50/60 border border-teal-200 text-teal-900 font-bold text-sm" />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-slate-500 mb-1">Fornecedor é:</label>
          <select onchange="updateItem(${item.id}, 'supplierRegime', this.value)"
            class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
            <option value="simples" ${item.supplierRegime === 'simples' ? 'selected' : ''}>Simples Nacional</option>
            <option value="presumido" ${item.supplierRegime === 'presumido' ? 'selected' : ''}>Lucro Presumido</option>
            <option value="real" ${item.supplierRegime === 'real' ? 'selected' : ''}>Lucro Real</option>
          </select>
        </div>
        <div class="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
          <label class="flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer">
            <input type="checkbox" ${item.isInterstate ? 'checked' : ''} onchange="updateItem(${item.id}, 'isInterstate', this.checked)" />
            Interestadual
          </label>
          <span class="text-xs font-extrabold text-teal-700">Líq: ${fmtBRL(item.netCost)}</span>
        </div>
      </div>
      ${item.note ? `<p class="mt-2 text-[11px] font-semibold text-teal-700">${item.note}</p>` : ''}
    </div>
  `).join('');
  const regimeConfigHTML = `
    <div class="bg-white p-5 rounded-3xl border border-slate-200 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-extrabold text-sm text-slate-900 uppercase">Parâmetros: ${RegimeLabels[tab.regime]}</h3>
        <label class="flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl cursor-pointer">
          <input type="checkbox" ${tab.useReforma2026 ? 'checked' : ''} onchange="updateTabField('useReforma2026', this.checked)" />
          Simular Reforma 2026 (CBS/IBS)
        </label>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        ${(tab.regime === 'simples' || tab.regime === 'hibrido') ? `
          <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">Faturamento 12m</label>
          <input type="number" value="${tab.rbt12}" oninput="updateTabField('rbt12', parseFloat(this.value)||0)" class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" /></div>
          <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">Anexo</label>
          <select onchange="updateTabField('anexo', this.value)" class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
            <option value="anexo1" ${tab.anexo==='anexo1'?'selected':''}>Anexo I (Comércio)</option>
            <option value="anexo2" ${tab.anexo==='anexo2'?'selected':''}>Anexo II (Indústria)</option>
            <option value="anexo3" ${tab.anexo==='anexo3'?'selected':''}>Anexo III (Serviço)</option>
            <option value="anexo5" ${tab.anexo==='anexo5'?'selected':''}>Anexo V (Fator R)</option>
          </select></div>
          <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">Folha 12m</label>
          <input type="number" value="${tab.folha12}" oninput="updateTabField('folha12', parseFloat(this.value)||0)" class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" /></div>
        ` : `
          <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">ICMS / ISS (%)</label>
          <input type="number" step="0.1" value="${tab.icmsIssRate}" oninput="updateTabField('icmsIssRate', parseFloat(this.value)||0)" class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" /></div>
        `}
        <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">Desp. Fixas (%)</label>
        <input type="number" step="0.1" value="${tab.fixedExpensePct}" oninput="updateTabField('fixedExpensePct', parseFloat(this.value)||0)" class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" /></div>
        <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">Taxa Cartão (%)</label>
        <input type="number" step="0.1" value="${tab.cardFeePct}" oninput="updateTabField('cardFeePct', parseFloat(this.value)||0)" class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" /></div>
        <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">Comissão Mkt (%)</label>
        <input type="number" step="0.1" value="${tab.mktFeePct}" oninput="updateTabField('mktFeePct', parseFloat(this.value)||0)" class="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" /></div>
        <div><label class="block text-[11px] font-semibold text-slate-500 mb-1">Lucro Desejado (%)</label>
        <input type="number" step="0.5" value="${tab.targetMargin}" oninput="updateTabField('targetMargin', parseFloat(this.value)||0)" class="w-full px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-extrabold" /></div>
      </div>
    </div>`;

  const auditoriaHTML = AppState.viewMode === 'contador' ? `
    <div class="bg-slate-900 text-slate-100 p-5 rounded-3xl space-y-2 text-xs">
      <p class="font-extrabold text-amber-400 uppercase">Memória de Cálculo Auditável</p>
      <div class="flex justify-between"><span>Custo Bruto:</span><span>${fmtBRL(calc.totalBaseCost)}</span></div>
      <div class="flex justify-between text-teal-400"><span>(-) Créditos Recuperados:</span><span>- ${fmtBRL(calc.totalCredits)}</span></div>
      <div class="flex justify-between text-rose-400"><span>(+) DIFAL / Adicionais:</span><span>+ ${fmtBRL(calc.totalExtraTax)}</span></div>
      <div class="flex justify-between font-bold border-t border-slate-700 pt-2"><span>Custo Líquido Contábil:</span><span>${fmtBRL(calc.totalNetCost)}</span></div>
      ${calc.taxBreakdown.map(t => `<div class="flex justify-between text-slate-300"><span>• ${t.label}</span><span>${(t.rate * 100).toFixed(2)}%</span></div>`).join('')}
    </div>` : '';

  document.getElementById('workspace-body').innerHTML = `
    <div class="lg:col-span-7 space-y-4">
      ${regimeConfigHTML}
      ${calc.hasSimplesSupplierWarning ? `<div class="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">⚠️ <strong>Bússola de Compras:</strong> Fornecedor do Simples gera crédito reduzido no Lucro Real.</div>` : ''}
      <div class="space-y-3">${itemsHTML}</div>
      <button onclick="addItemSlot()" class="w-full py-3.5 rounded-2xl border-2 border-dashed border-slate-300 text-slate-600 font-bold text-xs no-print">+ Adicionar Linha de Custo</button>
    </div>
    <div class="lg:col-span-5 space-y-4">
      <div class="${isLoss ? 'loss-card' : 'gold-card'} p-6 rounded-3xl">
        <div class="flex justify-between items-start mb-4">
          <div><span class="text-[11px] font-extrabold uppercase opacity-85">Preço Ideal (Loja / PIX)</span>
          <h2 class="text-4xl font-extrabold mt-1">${loja.valid ? fmtBRL(loja.price) : 'Inviável'}</h2></div>
          <button onclick="openShareModal('single')" class="px-3.5 py-2 rounded-xl bg-white/20 text-white text-xs font-bold no-print">Compartilhar ↗</button>
        </div>
        <div class="grid grid-cols-2 gap-3 pt-4 border-t border-white/20 text-xs">
          <div><span class="opacity-80 block">Lucro Líquido</span><strong class="text-base font-extrabold">${loja.valid ? fmtBRL(loja.profit) : 'Prejuízo'}</strong></div>
          <div><span class="opacity-80 block">Custo Líquido</span><strong class="text-base font-extrabold text-teal-100">${fmtBRL(calc.totalNetCost)}</strong></div>
        </div>
      </div>
      <div class="bg-white p-5 rounded-3xl border border-slate-200 space-y-3">
        <h4 class="text-xs font-extrabold uppercase text-slate-500">Simulador de Canais</h4>
        <div class="flex justify-between items-center p-3 rounded-2xl bg-slate-50">
          <span class="font-bold text-xs text-slate-800">Site / Cartão (+3,5%)</span>
          <span class="font-extrabold text-sm gold-text">${calc.channels.site.valid ? fmtBRL(calc.channels.site.price) : 'Inviável'}</span>
        </div>
        <div class="flex justify-between items-center p-3 rounded-2xl bg-slate-50">
          <span class="font-bold text-xs text-slate-800">Marketplaces (${tab.mktFeePct}% + R$${tab.mktFixedFee})</span>
          <span class="font-extrabold text-sm gold-text">${calc.channels.marketplace.valid ? fmtBRL(calc.channels.marketplace.price) : 'Inviável'}</span>
        </div>
      </div>
      ${auditoriaHTML}
    </div>`;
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
