noconst STORAGE_KEY = 'precifica_os_v2026_clean';
const ADMIN_EMAILS = Array.of('gustavo369pereira@gmail.com');
const SUPABASE_URL = 'https://' + 'zhokhxdzrvcbsojgasdd' + '.supabase.co';
const SUPABASE_KEY = 'sb_publishable_0PGrfWaYIzTeqDgEay8EtQ_f_UUe901';

const CloudDB = {
  async auth(mode, email, password) {
    const endpoint = mode === 'signup' ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
    const res = await fetch(SUPABASE_URL + endpoint, {
      method: 'POST',
      headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || data.msg || 'Falha de autenticacao');
    return data;
  },
  async resetPassword(email) {
    const res = await fetch(SUPABASE_URL + '/auth/v1/recover', {
      method: 'POST',
      headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    if (!res.ok) throw new Error('Erro ao solicitar recuperacao');
  },
  async loadWorkspace(email, token) {
    if (!token) return null;
    const res = await fetch(SUPABASE_URL + '/rest/v1/precifica_workspaces?user_email=eq.' + encodeURIComponent(email) + '&select=state_json', {
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + token }
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return (rows && rows.length > 0) ? rows.at(0).state_json : null;
  },
    async saveWorkspace(email, token, stateObj) {
    if (!token || !email) return;
    await fetch(SUPABASE_URL + '/rest/v1/precifica_workspaces?on_conflict=user_email', {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify({ user_email: email, state_json: stateObj, updated_at: new Date().toISOString() })
    });
  },
  async listAllUsers(token) {

    if (!token) return [];
    const res = await fetch(SUPABASE_URL + '/rest/v1/precifica_workspaces?select=user_email,state_json,updated_at&order=updated_at.desc', {
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + token }
    });
    if (!res.ok) return [];
    return await res.json();
  },
  async updateUserPlanCloud(targetEmail, token, newStateJson) {
    if (!token || !targetEmail) return;
    await fetch(SUPABASE_URL + '/rest/v1/precifica_workspaces?user_email=eq.' + encodeURIComponent(targetEmail), {
      method: 'PATCH',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ state_json: newStateJson, updated_at: new Date().toISOString() })
    });
  }

};

const TaxEngine = {
  simplesTables: {
    anexo1: Array.of(
      { max: 180000, aliq: 0.04, ded: 0 },
      { max: 360000, aliq: 0.073, ded: 5940 },
      { max: 720000, aliq: 0.095, ded: 13860 },
      { max: 1800000, aliq: 0.107, ded: 22500 },
      { max: 3600000, aliq: 0.143, ded: 87300 },
      { max: 4800000, aliq: 0.19, ded: 378000 }
    ),
    anexo2: Array.of(
      { max: 180000, aliq: 0.045, ded: 0 },
      { max: 360000, aliq: 0.078, ded: 5940 },
      { max: 720000, aliq: 0.10, ded: 13860 },
      { max: 1800000, aliq: 0.112, ded: 22500 },
      { max: 3600000, aliq: 0.147, ded: 85500 },
      { max: 4800000, aliq: 0.30, ded: 720000 }
    ),
    anexo3: Array.of(
      { max: 180000, aliq: 0.06, ded: 0 },
      { max: 360000, aliq: 0.112, ded: 9360 },
      { max: 720000, aliq: 0.135, ded: 17640 },
      { max: 1800000, aliq: 0.16, ded: 35640 },
      { max: 3600000, aliq: 0.21, ded: 125640 },
      { max: 4800000, aliq: 0.33, ded: 648000 }
    ),
    anexo4: Array.of(
      { max: 180000, aliq: 0.045, ded: 0 },
      { max: 360000, aliq: 0.09, ded: 8100 },
      { max: 720000, aliq: 0.102, ded: 12420 },
      { max: 1800000, aliq: 0.14, ded: 39780 },
      { max: 3600000, aliq: 0.22, ded: 183780 },
      { max: 4800000, aliq: 0.33, ded: 828000 }
    ),
    anexo5: Array.of(
      { max: 180000, aliq: 0.155, ded: 0 },
      { max: 360000, aliq: 0.18, ded: 4500 },
      { max: 720000, aliq: 0.195, ded: 9900 },
      { max: 1800000, aliq: 0.205, ded: 17100 },
      { max: 3600000, aliq: 0.23, ded: 62100 },
      { max: 4800000, aliq: 0.305, ded: 540000 }
    )
  },
   getDefaultTaxParams() {
    return {
      pisCofinsRate: 9.25,
      icmsDefaultCredit: 12.0,
      icmsSimplesCredit: 2.5,
      stInternalRate: 18.0,
      irpjCsllRealRate: 24.0,
      years: {
        y2026: { pisCofinsFactor: 100, icmsIssFactor: 100, cbsRate: 0.9, ibsRate: 0.1, label: 'Teste 1% (CBS 0,9% + IBS 0,1%)' },
        y2027: { pisCofinsFactor: 0, icmsIssFactor: 100, cbsRate: 8.8, ibsRate: 0.1, label: 'CBS Cheia + Extincao PIS/COFINS' },
        y2028: { pisCofinsFactor: 0, icmsIssFactor: 100, cbsRate: 8.8, ibsRate: 0.1, label: 'CBS Cheia + IBS Teste' },
        y2029: { pisCofinsFactor: 0, icmsIssFactor: 90, cbsRate: 8.8, ibsRate: 1.8, label: '90% ICMS/ISS + 10% IBS' },
        y2030: { pisCofinsFactor: 0, icmsIssFactor: 80, cbsRate: 8.8, ibsRate: 3.6, label: '80% ICMS/ISS + 20% IBS' },
        y2031: { pisCofinsFactor: 0, icmsIssFactor: 60, cbsRate: 8.8, ibsRate: 7.2, label: '60% ICMS/ISS + 40% IBS' },
        y2032: { pisCofinsFactor: 0, icmsIssFactor: 20, cbsRate: 8.8, ibsRate: 14.4, label: '20% ICMS/ISS + 80% IBS' },
        y2033: { pisCofinsFactor: 0, icmsIssFactor: 0, cbsRate: 8.8, ibsRate: 17.7, label: '100% IVA Dual (Fim ICMS/ISS)' }
      }
    };
  },
  getEffectiveTaxConfig() {
    const def = this.getDefaultTaxParams();
    const ov = (typeof AppState !== 'undefined' && AppState.taxOverrides) ? AppState.taxOverrides : {};
    return {
      pisCofinsRate: ov.pisCofinsRate !== undefined ? ov.pisCofinsRate : def.pisCofinsRate,
      icmsDefaultCredit: ov.icmsDefaultCredit !== undefined ? ov.icmsDefaultCredit : def.icmsDefaultCredit,
      icmsSimplesCredit: ov.icmsSimplesCredit !== undefined ? ov.icmsSimplesCredit : def.icmsSimplesCredit,
      stInternalRate: ov.stInternalRate !== undefined ? ov.stInternalRate : def.stInternalRate,
      irpjCsllRealRate: ov.irpjCsllRealRate !== undefined ? ov.irpjCsllRealRate : def.irpjCsllRealRate,
      years: Object.assign({}, def.years, ov.years || {})
    };
  },
  getReformaYear(y) {
    const cfg = this.getEffectiveTaxConfig();
    const clamped = Math.min(2033, Math.max(2026, parseInt(y) || 2026));
    const raw = Reflect.get(cfg.years, 'y' + clamped) || cfg.years.y2026;
    return {
      pisCofinsFactor: (raw.pisCofinsFactor || 0) / 100,
      icmsIssFactor: (raw.icmsIssFactor || 0) / 100,
      cbsRate: (raw.cbsRate || 0) / 100,
      ibsRate: (raw.ibsRate || 0) / 100,
      rawCbs: raw.cbsRate,
      rawIbs: raw.ibsRate,
      rawPisFactor: raw.pisCofinsFactor,
      rawIcmsFactor: raw.icmsIssFactor,
      label: raw.label || `Transicao ${clamped}`
    };
  },
  getSimplesEffectiveRate(rbt12, anexo, folha12 = 0) {
    let targetAnexo = anexo;
    const fatorR = rbt12 > 0 ? (folha12 / rbt12) : 0;
    if (anexo === 'anexo5' && fatorR >= 0.28) targetAnexo = 'anexo3';
    const faixas = Reflect.get(this.simplesTables, targetAnexo) || this.simplesTables.anexo1;
    const faixaIdx = faixas.findIndex(x => rbt12 <= x.max);
    const f = faixaIdx >= 0 ? faixas.at(faixaIdx) : faixas.at(-1);
    const dasEfetiva = rbt12 > 0 ? ((rbt12 * f.aliq) - f.ded) / rbt12 : f.aliq;
    const cppExtraRate = (targetAnexo === 'anexo4' && rbt12 > 0) ? ((folha12 * 0.20) / rbt12) : 0;
    return {
      dasOnly: Math.max(0, dasEfetiva),
      cppExtraRate,
      anexoAplicado: targetAnexo,
      faixaNum: (faixaIdx >= 0 ? faixaIdx : 5) + 1
    };
  },
  calculateItemRealCost(item, buyerRegime, year = 2026, useReforma = false) {
    if (item.isExempt) return { baseCost: item.value, credit: 0, extraTax: 0, netCost: item.value };
    const cfg = this.getEffectiveTaxConfig();
    const ref = this.getReformaYear(year);
    let credit = 0, extraTax = 0;
    if (item.mvaPct > 0) {
      extraTax += item.value * (item.mvaPct / 100) * (cfg.stInternalRate / 100) * ref.icmsIssFactor;
    }
    if (buyerRegime === 'real') {
      const icmsRate = (item.customIcmsCredit !== '' && item.customIcmsCredit !== undefined)
        ? (parseFloat(item.customIcmsCredit) / 100)
        : (item.supplierRegime === 'simples' ? (cfg.icmsSimplesCredit / 100) : (cfg.icmsDefaultCredit / 100));
      const pisCofinsRate = item.supplierRegime === 'simples' ? 0 : (cfg.pisCofinsRate / 100);
      credit = item.value * ((icmsRate * ref.icmsIssFactor) + (pisCofinsRate * ref.pisCofinsFactor));
    } else if ((buyerRegime === 'hibrido' || useReforma) && item.supplierRegime !== 'simples') {
      credit = item.value * (ref.cbsRate + ref.ibsRate);
    }
    return { baseCost: item.value, credit, extraTax, netCost: Math.max(0, item.value + extraTax - credit) };
  },
  calculatePricing(state, overrideYear = null) {
    const cfg = this.getEffectiveTaxConfig();
    const rawYear = overrideYear || state.reformaYear || 2026;
    const useRef = state.useReforma2026 || rawYear > 2026 || state.regime === 'hibrido';
    const ref = this.getReformaYear(rawYear);
    let totalNetCost = 0;
    const processedItems = state.items.map(item => {
      const res = this.calculateItemRealCost(item, state.regime, rawYear, useRef);
      totalNetCost += res.netCost;
      return Object.assign({}, item, res);
    });
    let exitTaxRate = 0;
    let externalIvaRate = useRef ? (ref.cbsRate + ref.ibsRate) : 0;
    const taxBreakdown = new Array();

    if (state.regime === 'simples') {
      const sm = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = sm.dasOnly + sm.cppExtraRate;
      taxBreakdown.push({ label: `DAS (${sm.anexoAplicado.toUpperCase()} - Faixa ${sm.faixaNum})`, rate: sm.dasOnly });
      if (sm.cppExtraRate > 0) taxBreakdown.push({ label: 'CPP 20% Anexo IV', rate: sm.cppExtraRate });
    } else if (state.regime === 'hibrido') {
      const sm = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = sm.dasOnly * 0.65;
      externalIvaRate = Math.max(0.085, ref.cbsRate + ref.ibsRate);
      taxBreakdown.push({ label: 'DAS Residual', rate: exitTaxRate });
      taxBreakdown.push({ label: 'CBS + IBS Por Fora', rate: externalIvaRate });
    } else if (state.regime === 'presumido') {
      const isServ = Array.of('anexo3', 'anexo4', 'anexo5').includes(state.anexo);
      const baseP = isServ ? 0.32 : 0.08;
      const irpjCsll = (baseP * 0.15) + (isServ ? 0.0288 : 0.0108);
      const pisCofins = 0.0365 * ref.pisCofinsFactor;
      const icmsIss = ((state.icmsIssRate || 12) / 100) * ref.icmsIssFactor;
      exitTaxRate = irpjCsll + pisCofins + icmsIss;
      taxBreakdown.push({ label: 'IRPJ + CSLL', rate: irpjCsll });
      taxBreakdown.push({ label: 'PIS/COFINS', rate: pisCofins });
      taxBreakdown.push({ label: 'ICMS/ISS', rate: icmsIss });
    } else {
      const pisCofins = (cfg.pisCofinsRate / 100) * ref.pisCofinsFactor;
      const icmsIss = ((state.icmsIssRate || 18) / 100) * ref.icmsIssFactor;
      const irpjCsll = (state.targetMargin / 100) * (cfg.irpjCsllRealRate / 100);
      exitTaxRate = pisCofins + icmsIss + irpjCsll;
      taxBreakdown.push({ label: 'PIS/COFINS Nao-Cumul.', rate: pisCofins });
      taxBreakdown.push({ label: 'ICMS/ISS', rate: icmsIss });
      taxBreakdown.push({ label: 'IRPJ + CSLL Real', rate: irpjCsll });
    }

    const fixedExp = (state.fixedExpensePct || 0) / 100;
    const margin = (state.targetMargin || 0) / 100;
    const fee = (state.cardFeePct || 0) / 100;
    const divisor = 1 - (exitTaxRate + fixedExp + margin + fee);
    const valid = divisor > 0.02;
    const basePrice = valid ? (totalNetCost / divisor) : 0;
    const price = basePrice * (1 + externalIvaRate);
    const profit = valid ? (basePrice * margin) : -totalNetCost;
    const taxVal = valid ? ((basePrice * exitTaxRate) + (basePrice * externalIvaRate)) : 0;
    const markup = (valid && totalNetCost > 0) ? (price / totalNetCost) : 0;
    const base2026 = overrideYear ? null : this.calculatePricing(state, 2026);
    const frozenPrice = base2026 ? base2026.channels.loja.price : price;
    const noRepriceProfit = (frozenPrice / (1 + externalIvaRate)) * (1 - exitTaxRate - fixedExp - fee) - totalNetCost;

    return {
      processedItems,
      totalNetCost,
      taxBreakdown,
      channels: { loja: { valid, price, profit, taxVal, markup, divisor } },
      refLabel: ref.label,
      frozenPrice,
      noRepriceProfit
    };
  },

  compareAllRegimes(state) {
    return Array.of('simples', 'hibrido', 'presumido', 'real').map(r => {
      const sim = this.calculatePricing(Object.assign({}, state, { regime: r }));
      return { regime: r, price: sim.channels.loja.price, valid: sim.channels.loja.valid };
    });
  },
  simulateDateRange(state, y1 = 2026, m1 = 1, y2 = 2026, m2 = 12) {
    const months = Array.of('Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez');
    const calc = this.calculatePricing(state, y1).channels.loja;
    const units = Math.max(1, state.monthlyVolume || 100);
    const out = new Array();
    for (let m = m1; m <= m2; m++) {
      out.push({
        label: `${months.at(m - 1)}/${String(y1).slice(-2)}`,
        revenue: calc.price * units,
        tax: calc.taxVal * units,
        profit: calc.profit * units
      });
    }
    return out;
  },
  parseNFeXML(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const out = new Array();
    doc.querySelectorAll('det').forEach(det => {
      const name = det.querySelector('prod > xProd')?.textContent || 'Item XML';
      const ncm = det.querySelector('prod > NCM')?.textContent || '';
      const val = parseFloat(det.querySelector('prod > vProd')?.textContent || '0');
      out.push({
        id: Date.now() + Math.random(),
        name: name.substring(0, 30),
        ncm,
        value: val,
        supplierRegime: 'real',
        customIcmsCredit: '',
        mvaPct: 0,
        isExempt: false
      });
    });
    return out;
  },
  parseCSVSheet(csvText) {
    const out = new Array();
    csvText.split(/\r?\n/).forEach((line, idx) => {
      const cols = line.split(line.includes(';') ? ';' : ',');
      const v = parseFloat((cols.at(2) || '').replace(/[R$\s.]/g, '').replace(',', '.'));
      if (!isNaN(v)) {
        out.push({
          id: Date.now() + Math.random(),
          name: (cols.at(0) || `Item #${idx + 1}`).substring(0, 30),
          ncm: cols.at(1) || '',
          value: v,
          supplierRegime: 'simples',
          customIcmsCredit: '',
          mvaPct: 0,
          isExempt: false
        });
      }
    });
    return out;
  }
};

const ChartsUI = {
  renderDonut(slices, centerTitle, centerSub) {
    const total = slices.reduce((acc, s) => acc + Math.max(0, s.val), 0) || 1;
    let cumulative = 0;
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const circles = slices.map(s => {
      const pct = Math.max(0, s.val) / total;
      const dash = pct * circumference;
      const offset = -cumulative * circumference;
      cumulative += pct;
      return `<circle r="${radius}" cx="50" cy="50" fill="transparent"
        stroke="${s.color}" stroke-width="13"
        stroke-dasharray="${dash} ${circumference}"
        stroke-dashoffset="${offset}"
        transform="rotate(-90 50 50)" />`;
    }).join('');
    const legend = slices.map(s => {
      const pctStr = ((Math.max(0, s.val) / total) * 100).toFixed(1);
      return `<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:5px;">
        <span style="display:flex;align-items:center;gap:6px;font-weight:600;color:#334155;">
          <i style="width:9px;height:9px;border-radius:99px;background:${s.color};display:inline-block;"></i>
          ${s.label}
        </span>
        <strong style="color:#0F172A;">${pctStr}%</strong>
      </div>`;
    }).join('');
    return `<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
      <div style="position:relative;width:118px;height:118px;">
        <svg viewBox="0 0 100 100" style="width:100%;height:100%;">${circles}</svg>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
          <strong style="font-size:12px;color:#0F172A;">${centerTitle}</strong>
          <span style="font-size:9px;color:#64748B;">${centerSub}</span>
        </div>
      </div>
      <div style="flex:1;min-width:140px;">${legend}</div>
    </div>`;
  },
  renderCleanProjectionChart(series) {
    if (!series || series.length === 0) return '';
    const W = 520, H = 160, padX = 14, padY = 18;
    const maxVal = Math.max(...series.map(s => s.revenue), 1);
    const stepX = series.length > 1 ? (W - padX * 2) / (series.length - 1) : 0;
    const getPt = (idx, val) => {
      const x = (padX + idx * stepX).toFixed(1);
      const y = (H - padY - ((Math.max(0, val) / maxVal) * (H - padY * 2))).toFixed(1);
      return `${x},${y}`;
    };
    const revPts = series.map((s, i) => getPt(i, s.revenue)).join(' ');
    const profPts = series.map((s, i) => getPt(i, s.profit)).join(' ');
    return `<div>
      <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:10px;font-weight:700;">
        <div style="display:flex;gap:12px;">
          <span style="color:#0D9488;">● Receita</span>
          <span style="color:#D97706;">● Lucro Liquido</span>
        </div>
        <span style="color:#64748B;">${series.length} meses</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:155px;display:block;overflow:visible;">
        <line x1="${padX}" y1="${padY}" x2="${W - padX}" y2="${padY}" stroke="#E2E8F0" stroke-dasharray="4" />
        <line x1="${padX}" y1="${H - padY}" x2="${W - padX}" y2="${H - padY}" stroke="#CBD5E1" />
        <polyline fill="none" stroke="#0D9488" stroke-width="2.5" points="${revPts}" />
        <polyline fill="none" stroke="#D97706" stroke-width="3" points="${profPts}" />
      </svg>
      <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;color:#64748B;margin-top:4px;">
        <span>${series.at(0).label}</span>
        <span>${series.at(-1).label}</span>
      </div>
    </div>`;
  },
  renderOfficeLetterhead(office, client, tabTitle) {
    const logoHTML = office.logoDataUrl
      ? `<img src="${office.logoDataUrl}" style="height:44px;max-width:130px;object-fit:contain;" />`
      : `<img src="icon-512.png" style="width:40px;height:40px;border-radius:10px;object-fit:cover;" />`;
    return `<div class="panel-box" style="border-left:4px solid #D97706;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <div style="display:flex;align-items:center;gap:10px;">
        ${logoHTML}
        <div>
          <strong style="font-size:13px;color:#0F172A;display:block;">${office.name || 'Escritorio Contabil'}</strong>
          <span style="font-size:11px;color:#64748B;">CRC: ${office.crc || '-'} • ${office.phone || ''}</span>
        </div>
      </div>
      <div style="text-align:right;">
        <span style="font-size:9px;font-weight:800;color:#B45309;text-transform:uppercase;">Parecer Tecnico</span>
        <strong style="font-size:12px;display:block;color:#0F172A;">Cliente: ${client.name}</strong>
        <span style="font-size:10px;color:#64748B;">CNPJ: ${client.cnpj || '-'} • ${tabTitle}</span>
      </div>
    </div>`;
  }
};

const defaultClient = () => ({
  id: 'cli_' + Date.now(),
  name: 'Empresa Modelo Ltda',
  cnpj: '12.345.678/0001-99',
  uf: 'MT',
  activeTabId: 'tab_1',
  tabs: Array.of({
    id: 'tab_1',
    title: 'Simples Nacional #1',
    regime: 'simples',
    rbt12: 360000,
    anexo: 'anexo1',
    folha12: 50000,
    icmsIssRate: 18,
    fixedExpensePct: 12,
    cardFeePct: 3.5,
    mktFeePct: 16,
    mktFixedFee: 6,
    targetMargin: 20,
    monthlyVolume: 150,
    annualGrowthPct: 18,
    reformaYear: 2026,
    useReforma2026: false,
    dateFilter: { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2026' },
    items: Array.of({
      id: 1,
      name: 'Produto Principal',
      ncm: '8471.30.19',
      value: 100,
      supplierRegime: 'real',
      customIcmsCredit: '',
      mvaPct: 0,
      isInterstate: false,
      isExempt: false
    })
  }),
  payments: Array.of(
    { id: 'pix', name: 'PIX / Dinheiro', fee: 0, active: true },
    { id: 'deb', name: 'Cartao de Debito', fee: 1.49, active: true },
    { id: 'cred1', name: 'Credito a Vista', fee: 3.5, active: true },
    { id: 'cred12', name: 'Credito Parcelado 12x', fee: 11.9, active: true },
    { id: 'mkt', name: 'Marketplaces', fee: 16.0, active: true }
  ),
  vault: new Array()
});

let authMode = 'login';
let AppState = {
  userEmail: '',
  accessToken: '',
  isAdmin: false,
  planMode: 'free',
  expiresAt: null,
  section: 'cockpit',
  forceSheet: false,
  searchQuery: '',
  expandedItemId: 1,
  mobileParamsOpen: false,
  periodDrawerOpen: false,
  office: { name: 'Contabilidade Elite', crc: 'MT-012345/O', phone: '(65) 99999-0000', logoDataUrl: '' },
  clients: Array.of(defaultClient()),
  activeClientId: null,
  adminConfig: {
    salesEnabled: true,
    pausedMessage: 'Assinaturas pausadas.',
    checkoutUrl: '',
    subscribers: Array.of(
      { id: 'u1', name: 'Escritorio Silva', email: 'silva@contabil.com.br', planMode: 'premium_recorrente', expiresAt: null },
      { id: 'u2', name: 'Comercial Centro-Oeste', email: 'financeiro@centrooeste.com.br', planMode: 'premium_avulso', expiresAt: Date.now() + (30 * 86400000) }
    ),
    systemLogs: Array.of({ type: 'info', msg: 'Motor Tributario 2026 operando online.' })
  }
};
AppState.activeClientId = AppState.clients.at(0).id;

const RegimeLabels = {
  simples: 'Simples Nacional',
  hibrido: 'Simples Hibrido',
  presumido: 'Lucro Presumido',
  real: 'Lucro Real'
};
const fmtBRL = (v) => (isNaN(v) ? 0 : v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function setAuthMode(mode) {
  authMode = mode;
  document.getElementById('tab-auth-login').classList.toggle('active', mode === 'login');
  document.getElementById('tab-auth-signup').classList.toggle('active', mode === 'signup');
  document.getElementById('auth-submit-btn').textContent = mode === 'login' ? 'Acessar Plataforma' : 'Criar Conta & Definir Senha';
}

async function handleForgotPassword() {
  const email = (document.getElementById('login-email').value || '').trim();
  if (!email) { alert('Digite seu e-mail primeiro.'); return; }
  try {
    await CloudDB.resetPassword(email);
    alert('Link de redefinicao enviado para ' + email);
  } catch (err) {
    alert(err.message);
  }
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.clients && p.clients.length > 0) AppState = Object.assign({}, AppState, p);
    }
  } catch (e) {}
}

async function persistState() {
  const dot = document.getElementById('autosave-dot');
  const txt = document.getElementById('autosave-text');
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState));
    if (AppState.userEmail && AppState.accessToken) {
      await CloudDB.saveWorkspace(AppState.userEmail, AppState.accessToken, AppState);
    }
    if (dot) dot.classList.remove('error');
    if (txt) txt.textContent = 'Auto-Save Ativo';
  } catch (e) {
    if (dot) dot.classList.add('error');
    if (txt) txt.textContent = 'Erro ao Salvar';
  }
}
loadSavedState();
function getClient() {
  return AppState.clients.find(c => c.id === AppState.activeClientId) || AppState.clients.at(0);
}

function getTab() {
  const c = getClient();
  return c.tabs.find(t => t.id === c.activeTabId) || c.tabs.at(0);
}

function getRemainingDays(exp) {
  return exp ? Math.max(0, Math.ceil((exp - Date.now()) / 86400000)) : 0;
}

function isUserPro() {
  if (AppState.isAdmin || AppState.planMode === 'premium_recorrente') return true;
  return AppState.planMode === 'premium_avulso' && getRemainingDays(AppState.expiresAt) > 0;
}

function getPlanLabelText() {
  if (AppState.isAdmin) return 'ADM PRO';
  if (AppState.planMode === 'premium_recorrente') return 'PREMIUM';
  if (AppState.planMode === 'premium_avulso') {
    const d = getRemainingDays(AppState.expiresAt);
    return d > 0 ? `PREMIUM ${d}d` : 'GRATUITO';
  }
  return 'GRATUITO';
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('auth-submit-btn');
  const email = (document.getElementById('login-email').value || '').trim().toLowerCase();
  const pass = document.getElementById('login-pass').value;
  if (!email || !pass) return;
  const oldLabel = btn.textContent;
  btn.textContent = 'Conectando...';
  btn.disabled = true;

  try {
    const authData = await CloudDB.auth(authMode, email, pass);
    const token = authData.access_token || '';
    if (authMode === 'signup' && !token) {
      alert('Conta criada! Verifique seu e-mail ou faca login.');
      setAuthMode('login');
      return;
    }
    const cloudState = await CloudDB.loadWorkspace(email, token);
    if (cloudState && cloudState.clients && cloudState.clients.length > 0) {
      AppState = Object.assign({}, AppState, cloudState);
    }
    AppState.userEmail = email;
    AppState.accessToken = token;
    const isAdm = ADMIN_EMAILS.map(x => x.toLowerCase()).includes(email);
    AppState.isAdmin = isAdm;
    if (isAdm) {
      AppState.planMode = 'premium_recorrente';
    } else {
      const sub = AppState.adminConfig.subscribers.find(s => s.email.toLowerCase() === email);
      if (sub) {
        AppState.planMode = sub.planMode;
        AppState.expiresAt = sub.expiresAt;
      } else {
        AppState.planMode = 'free';
        AppState.expiresAt = null;
        AppState.adminConfig.subscribers.push({
          id: 'u_' + Date.now(),
          name: email.split('@').at(0),
          email,
          planMode: 'free',
          expiresAt: null
        });
      }
    }
    persistState();
    document.getElementById('login-screen').classList.add('hidden');
    syncHeaderUI();
    showRegimeSelector();
  } catch (err) {
    alert('Erro de acesso: ' + err.message);
  } finally {
    btn.textContent = oldLabel;
    btn.disabled = false;
  }
});

function enterDemo(mode) {
  AppState.isAdmin = false;
  AppState.planMode = mode;
  AppState.expiresAt = null;
  persistState();
  document.getElementById('login-screen').classList.add('hidden');
  syncHeaderUI();
  showRegimeSelector();
}

function logout() {
  AppState.userEmail = '';
  AppState.accessToken = '';
  persistState();
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('regime-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

function toggleClientDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('client-dropdown-menu');
  if (!menu.classList.contains('hidden')) { menu.classList.add('hidden'); return; }
  const itemsHTML = AppState.clients.map(c => {
    const active = c.id === AppState.activeClientId;
    return `<div onclick="selectClient('${c.id}')" style="padding:8px 10px;border-radius:9px;cursor:pointer;font-size:12px;font-weight:${active?'800':'600'};background:${active?'#FEF3C7':'transparent'};display:flex;justify-content:space-between;">
      <span>${c.name}</span><span>${active?'✓':''}</span>
    </div>`;
  }).join('');
  menu.innerHTML = itemsHTML + `<div onclick="document.getElementById('client-dropdown-menu').classList.add('hidden');switchMenuSection('clientes')" style="padding:8px 10px;border-top:1px solid #E2E8F0;margin-top:4px;font-size:11px;font-weight:800;color:#B45309;cursor:pointer;">+ Gerenciar Clientes</div>`;
  menu.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('client-dropdown-menu');
  const btn = document.getElementById('client-dropdown-btn');
  if (menu && !menu.classList.contains('hidden') && !menu.contains(e.target) && !btn.contains(e.target)) {
    menu.classList.add('hidden');
  }
  if (AppState.expandedItemId && !e.target.closest('.ledger-row') && !e.target.closest('.add-item-trigger')) {
    AppState.expandedItemId = null;
    if (AppState.section === 'cockpit') renderCurrentSection();
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveStudyToVault(); }
  if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); addItemSlot(true); }
});

function syncHeaderUI() {
  const pro = isUserPro(), label = getPlanLabelText();
  const bHome = document.getElementById('plan-badge-home');
  if (bHome) { bHome.textContent = label; bHome.className = pro ? 'gold-card' : ''; }
  const tPill = document.getElementById('topbar-plan-pill');
  if (tPill) { tPill.textContent = label; tPill.className = pro ? 'gold-card' : ''; }
  document.getElementById('sidebar-plan-tag').textContent = label;
  document.getElementById('sidebar-office-name').textContent = AppState.office.name || 'Meu Escritorio';
  document.getElementById('active-client-badge').textContent = getClient().name;
  const admGroup = document.getElementById('admin-menu-group');
  if (admGroup) AppState.isAdmin ? admGroup.classList.remove('hidden') : admGroup.classList.add('hidden');
  const img = document.getElementById('sidebar-logo-img'), fb = document.getElementById('sidebar-logo-fallback');
  if (AppState.office.logoDataUrl) {
    img.src = AppState.office.logoDataUrl;
    img.classList.remove('hidden');
    fb.classList.add('hidden');
  } else {
    img.classList.add('hidden');
    fb.classList.remove('hidden');
  }
  document.querySelectorAll('.pro-lock').forEach(el => pro ? el.classList.add('hidden') : el.classList.remove('hidden'));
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
  if (!isUserPro() && regime !== 'simples') { openUpgradeModal(); return; }
  const client = getClient();
  if (!isUserPro()) client.tabs = new Array();
  const newId = Date.now();
  const newTab = {
    id: 'tab_' + newId,
    title: `${Reflect.get(RegimeLabels, regime)} #${client.tabs.length + 1}`,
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
    monthlyVolume: 150,
    annualGrowthPct: 18,
    reformaYear: 2026,
    useReforma2026: regime === 'hibrido',
    dateFilter: { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2026' },
    items: Array.of({
      id: newId,
      name: 'Produto Principal',
      ncm: '8471.30.19',
      value: 100,
      supplierRegime: 'real',
      customIcmsCredit: '',
      mvaPct: 0,
      isInterstate: false,
      isExempt: false
    })
  };
  client.tabs.push(newTab);
  client.activeTabId = newTab.id;
  AppState.expandedItemId = newId;
  persistState();
  AppState.section = 'cockpit';
  openWorkspaceDirect();
}
function toggleMobileNav() {
  document.getElementById('sidebar-nav').classList.toggle('open');
  document.getElementById('mobile-nav-overlay').classList.toggle('hidden');
}

async function switchMenuSection(sec) {
  AppState.section = sec;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('nav-' + sec)?.classList.add('active');
  document.getElementById('cockpit-subbar').style.display = (sec === 'cockpit') ? 'flex' : 'none';
  if (window.innerWidth < 1024) {
    document.getElementById('sidebar-nav').classList.remove('open');
    document.getElementById('mobile-nav-overlay').classList.add('hidden');
  }
  if (sec === 'admin' && AppState.isAdmin && AppState.accessToken) {
    const cloudRows = await CloudDB.listAllUsers(AppState.accessToken);
    if (cloudRows && cloudRows.length > 0) {
      AppState.adminConfig.subscribers = cloudRows.map((r, idx) => {
        const st = r.state_json || {};
        return {
          id: 'cloud_' + idx,
          name: (st.office && st.office.name) ? st.office.name : r.user_email.split('@').at(0),
          email: r.user_email,
          planMode: st.planMode || 'free',
          expiresAt: st.expiresAt || null,
          rawState: st
        };
      });
    }
  }
  renderCurrentSection();
}

function toggleSheetForceMode() {
  AppState.forceSheet = !AppState.forceSheet;
  const btn = document.getElementById('btn-sheet-toggle');
  if (btn) {
    btn.style.background = AppState.forceSheet ? '#0F172A' : '#FFF';
    btn.style.color = AppState.forceSheet ? '#FBBF24' : '#0F172A';
  }
  renderCurrentSection();
}

function openSaveAsModal() {
  if (window.innerWidth < 1024) {
    document.getElementById('sidebar-nav').classList.remove('open');
    document.getElementById('mobile-nav-overlay').classList.add('hidden');
  }
  document.getElementById('saveas-modal').classList.remove('hidden');
}

function closeSaveAsModal() {
  document.getElementById('saveas-modal').classList.add('hidden');
}

function renderCurrentSection() {
  syncHeaderUI();
  renderTabsBar();
  const c = document.getElementById('view-container');
  const s = AppState.section;
  if (s === 'admin' && AppState.isAdmin) c.innerHTML = buildAdminHTML();
  else if (s === 'cockpit') c.innerHTML = buildCockpitHTML();
  else if (s === 'visao360') c.innerHTML = buildVisao360HTML();
  else if (s === 'reforma') c.innerHTML = buildReformaHTML();
  else if (s === 'calculadoras') c.innerHTML = buildCalculadorasHTML();
  else if (s === 'clientes') c.innerHTML = buildClientesHTML();
  else if (s === 'pagamentos') c.innerHTML = buildPagamentosHTML();
  else if (s === 'cofre') c.innerHTML = buildCofreHTML();
  else if (s === 'escritorio') c.innerHTML = buildEscritorioHTML();
}

function renderTabsBar() {
  const client = getClient();
  const el = document.getElementById('tabs-container');
  if (!el) return;
  el.innerHTML = client.tabs.map(t => {
    const active = t.id === client.activeTabId;
    return `<div onclick="switchTab('${t.id}')" style="background:${active?'#0F172A':'#F1F5F9'};color:${active?'#FFF':'#475569'};">
      ${t.title} <span onclick="closeTab('${t.id}',event)" style="margin-left:6px;opacity:0.7;">✕</span>
    </div>`;
  }).join('');
}

function switchTab(id) {
  getClient().activeTabId = id;
  persistState();
  renderCurrentSection();
}

function closeTab(id, e) {
  e.stopPropagation();
  const c = getClient();
  c.tabs = c.tabs.filter(t => t.id !== id);
  if (c.tabs.length === 0) { showRegimeSelector(); return; }
  c.activeTabId = c.tabs.at(-1).id;
  persistState();
  renderCurrentSection();
}

function restoreActiveInputFocus(tagName, attrMatch, cursorPos) {
  if (!attrMatch) return;
  const el = document.querySelector(`${tagName}[oninput*="${attrMatch}"]`);
  if (el) {
    el.focus();
    try {
      if (typeof cursorPos === 'number') el.setSelectionRange(cursorPos, cursorPos);
    } catch (e) {}
  }
}

function updateTab(field, val) {
  const active = document.activeElement;
  const cursorPos = (active && typeof active.selectionStart === 'number') ? active.selectionStart : null;
  Reflect.set(getTab(), field, val);
  persistState();
  renderCurrentSection();
  restoreActiveInputFocus('input', `updateTab('${field}'`, cursorPos);
}

function updateItem(id, field, val) {
  const active = document.activeElement;
  const cursorPos = (active && typeof active.selectionStart === 'number') ? active.selectionStart : null;
  const it = getTab().items.find(i => i.id === id);
  if (it) {
    Reflect.set(it, field, val);
    persistState();
    renderCurrentSection();
    restoreActiveInputFocus('input', `updateItem(${id},'${field}'`, cursorPos);
  }
}


function addItemSlot(focusNew = false) {
  const t = getTab();
  if (!isUserPro() && t.items.length >= 3) { openUpgradeModal(); return; }
  const newId = Date.now();
  t.items.push({
    id: newId,
    name: `Insumo #${t.items.length + 1}`,
    ncm: '',
    value: 0,
    supplierRegime: 'simples',
    customIcmsCredit: '',
    mvaPct: 0,
    isInterstate: false,
    isExempt: false
  });
  AppState.expandedItemId = newId;
  persistState();
  renderCurrentSection();
  if (focusNew) {
    setTimeout(() => { document.getElementById('inp-name-' + newId)?.focus(); }, 40);
  }
}

function removeItemSlot(id) {
  const t = getTab();
  if (t.items.length > 1) {
    t.items = t.items.filter(i => i.id !== id);
    persistState();
    renderCurrentSection();
  }
}

function toggleExpandItem(id, e) {
  if (e) e.stopPropagation();
  AppState.expandedItemId = (AppState.expandedItemId === id) ? null : id;
  renderCurrentSection();
}

function handleSheetEnter(e, id, isLast) {
  if (e.key === 'Enter') {
    e.preventDefault();
    if (isLast) {
      addItemSlot(true);
    } else {
      const list = getTab().items;
      const idx = list.findIndex(x => x.id === id);
      if (idx >= 0 && idx < list.length - 1) {
        document.getElementById('inp-name-' + list.at(idx + 1).id)?.focus();
      }
    }
  }
}
function handleSearchInput(val) {
  AppState.searchQuery = val;
  renderCurrentSection();
  const inp = document.getElementById('cockpit-search-inp');
  if (inp) {
    inp.focus();
    inp.setSelectionRange(val.length, val.length);
  }
}

function buildCockpitHTML() {
  const client = getClient(), tab = getTab();
  const calc = TaxEngine.calculatePricing(tab);
  const loja = calc.channels.loja;
  const isLoss = !loja.valid || loja.profit <= 0;
  const battle = TaxEngine.compareAllRegimes(tab);
  const bestReg = battle.filter(b => b.valid).sort((a, b) => a.price - b.price).at(0)?.regime;
  const q = (AppState.searchQuery || '').toLowerCase().trim();
  const baseList = q
    ? calc.processedItems.filter(it => it.name.toLowerCase().includes(q) || (it.ncm || '').toLowerCase().includes(q))
    : calc.processedItems;

  const sortMode = AppState.sortMode || 'original';
  let filtered = baseList.slice();
  if (sortMode === 'tax') {
    filtered.sort((a, b) => Number(Boolean(a.isExempt)) - Number(Boolean(b.isExempt)));
  } else if (sortMode === 'price_desc') {
    filtered.sort((a, b) => (b.netCost || 0) - (a.netCost || 0));
  } else if (sortMode === 'price_asc') {
    filtered.sort((a, b) => (a.netCost || 0) - (b.netCost || 0));
  }

  const isDesktopOrSheet = window.innerWidth >= 1024 || AppState.forceSheet;

  const simplesInputs = `
    <div><label class="field-lbl">RBT12</label><input type="number" value="${tab.rbt12}" oninput="updateTab('rbt12',parseFloat(this.value)||0)" /></div>
    <div><label class="field-lbl">Folha 12m</label><input type="number" value="${tab.folha12}" oninput="updateTab('folha12',parseFloat(this.value)||0)" /></div>
    <div><label class="field-lbl">Anexo</label>
      <select onchange="updateTab('anexo',this.value)">
        <option value="anexo1" ${tab.anexo==='anexo1'?'selected':''}>Anexo I</option>
        <option value="anexo2" ${tab.anexo==='anexo2'?'selected':''}>Anexo II</option>
        <option value="anexo3" ${tab.anexo==='anexo3'?'selected':''}>Anexo III</option>
        <option value="anexo4" ${tab.anexo==='anexo4'?'selected':''}>Anexo IV</option>
        <option value="anexo5" ${tab.anexo==='anexo5'?'selected':''}>Anexo V</option>
      </select>
    </div>`;

  const generalInputs = `<div><label class="field-lbl">ICMS/ISS %</label><input type="number" step="0.1" value="${tab.icmsIssRate}" oninput="updateTab('icmsIssRate',parseFloat(this.value)||0)" /></div>`;

  const paramsBar = `<div class="panel-box" style="padding:10px 14px;">
    <div style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;" onclick="AppState.mobileParamsOpen=!AppState.mobileParamsOpen;renderCurrentSection();">
      <strong style="font-size:11px;color:#0F172A;">PARAMETROS: ${Reflect.get(RegimeLabels, tab.regime).toUpperCase()} • MARGEM ${tab.targetMargin}%</strong>
      <span class="mobile-only" style="font-size:11px;font-weight:800;color:#B45309;">${AppState.mobileParamsOpen ? 'Recolher' : 'Ajustar'}</span>
    </div>
    <div class="${(!isDesktopOrSheet && !AppState.mobileParamsOpen) ? 'hidden' : ''}" style="margin-top:8px;display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px;">
      ${(tab.regime === 'simples' || tab.regime === 'hibrido') ? simplesInputs : generalInputs}
      <div><label class="field-lbl">Fixas %</label><input type="number" step="0.1" value="${tab.fixedExpensePct}" oninput="updateTab('fixedExpensePct',parseFloat(this.value)||0)" /></div>
      <div><label class="field-lbl">Cartao %</label><input type="number" step="0.1" value="${tab.cardFeePct}" oninput="updateTab('cardFeePct',parseFloat(this.value)||0)" /></div>
      <div><label class="field-lbl">Vol. Mes</label><input type="number" value="${tab.monthlyVolume}" oninput="updateTab('monthlyVolume',parseInt(this.value)||1)" /></div>
      <div><label class="field-lbl" style="color:#B45309;">Lucro %</label><input type="number" step="0.5" value="${tab.targetMargin}" oninput="updateTab('targetMargin',parseFloat(this.value)||0)" style="background:#FFFBEB;border-color:#FCD34D;" /></div>
    </div>
  </div>`;

  const searchBar = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
    <div style="flex:1;min-width:165px;">
      <input id="cockpit-search-inp" type="text" value="${AppState.searchQuery}" oninput="handleSearchInput(this.value)" placeholder="Buscar insumo por nome ou NCM..." style="background:#FFF;" />
    </div>
    <div style="width:165px;">
      <select onchange="AppState.sortMode=this.value;renderCurrentSection();" style="background:${sortMode !== 'original' ? '#FEF3C7' : '#FFF'};border-color:${sortMode !== 'original' ? '#D97706' : '#CBD5E1'};font-size:11px;font-weight:800;padding:7px 8px;">
        <option value="original" ${sortMode === 'original' ? 'selected' : ''}>Ordem Original</option>
        <option value="tax" ${sortMode === 'tax' ? 'selected' : ''}>Trib. -> Isentos</option>
        <option value="price_desc" ${sortMode === 'price_desc' ? 'selected' : ''}>Maior Custo</option>
        <option value="price_asc" ${sortMode === 'price_asc' ? 'selected' : ''}>Menor Custo</option>
      </select>
    </div>
    <span style="font-size:11px;font-weight:800;color:#0D9488;">${filtered.length} itens • Custo Liq: ${fmtBRL(calc.totalNetCost)}</span>
  </div>`;


  const desktopRows = filtered.map((it, idx) => `
    <tr class="${it.isExempt ? 'neutral-row' : ''}">
      <td style="font-weight:700;color:#64748B;width:28px;">${idx + 1}</td>
      <td><input id="inp-name-${it.id}" type="text" value="${it.name}" onchange="updateItem(${it.id},'name',this.value)" /></td>
      <td style="width:95px;"><input type="text" value="${it.ncm || ''}" onchange="updateItem(${it.id},'ncm',this.value)" /></td>
      <td style="width:105px;"><input type="number" step="0.01" value="${it.value}" oninput="updateItem(${it.id},'value',parseFloat(this.value)||0)" style="color:#0F766E;font-weight:800;" /></td>
      <td style="width:110px;">
        <select onchange="updateItem(${it.id},'supplierRegime',this.value)">
          <option value="simples" ${it.supplierRegime === 'simples' ? 'selected' : ''}>Simples</option>
          <option value="presumido" ${it.supplierRegime === 'presumido' ? 'selected' : ''}>Presumido</option>
          <option value="real" ${it.supplierRegime === 'real' ? 'selected' : ''}>Lucro Real</option>
        </select>
      </td>
      <td style="width:75px;"><input type="number" value="${it.customIcmsCredit}" oninput="updateItem(${it.id},'customIcmsCredit',this.value)" placeholder="Auto" /></td>
      <td style="width:75px;"><input type="number" value="${it.mvaPct || 0}" onkeydown="handleSheetEnter(event,${it.id},${idx === filtered.length - 1})" oninput="updateItem(${it.id},'mvaPct',parseFloat(this.value)||0)" /></td>
      <td style="font-weight:800;color:#0D9488;white-space:nowrap;">${fmtBRL(it.netCost)}</td>
      <td style="white-space:nowrap;">
        <button type="button" onclick="updateItem(${it.id},'isExempt',${!it.isExempt})" style="padding:4px 7px;border-radius:6px;border:none;font-size:10px;font-weight:800;background:${it.isExempt ? '#334155' : '#E2E8F0'};color:${it.isExempt ? '#FFF' : '#334155'};">
          ${it.isExempt ? 'Isento' : 'Trib'}
        </button>
        ${tab.items.length > 1 ? `<button type="button" onclick="removeItemSlot(${it.id})" style="border:none;background:none;color:#EF4444;font-weight:800;margin-left:4px;">X</button>` : ''}
      </td>
    </tr>`).join('');

  const mobileRows = filtered.map((it, idx) => {
    const open = AppState.expandedItemId === it.id;
    const expandedHTML = open ? `
      <div class="ledger-expanded" onclick="event.stopPropagation()">
        <div class="grid-2" style="margin-bottom:6px;">
          <div><label class="field-lbl">Nome</label><input id="inp-name-${it.id}" type="text" value="${it.name}" onchange="updateItem(${it.id},'name',this.value)" /></div>
          <div><label class="field-lbl">NCM</label><input type="text" value="${it.ncm || ''}" onchange="updateItem(${it.id},'ncm',this.value)" /></div>
        </div>
        <div class="grid-2" style="margin-bottom:6px;">
          <div><label class="field-lbl">Custo (R$)</label><input type="number" step="0.01" value="${it.value}" oninput="updateItem(${it.id},'value',parseFloat(this.value)||0)" /></div>
          <div><label class="field-lbl">Fornecedor</label>
            <select onchange="updateItem(${it.id},'supplierRegime',this.value)">
              <option value="simples" ${it.supplierRegime === 'simples' ? 'selected' : ''}>Simples</option>
              <option value="presumido" ${it.supplierRegime === 'presumido' ? 'selected' : ''}>Presumido</option>
              <option value="real" ${it.supplierRegime === 'real' ? 'selected' : ''}>Lucro Real</option>
            </select>
          </div>
        </div>
        <div class="grid-2" style="margin-bottom:8px;">
          <div><label class="field-lbl">ICMS %</label><input type="number" value="${it.customIcmsCredit}" oninput="updateItem(${it.id},'customIcmsCredit',this.value)" placeholder="Auto" /></div>
          <div><label class="field-lbl">MVA/ST %</label><input type="number" value="${it.mvaPct || 0}" oninput="updateItem(${it.id},'mvaPct',parseFloat(this.value)||0)" /></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <button type="button" onclick="updateItem(${it.id},'isExempt',${!it.isExempt})" style="padding:6px 10px;border-radius:8px;border:none;font-size:11px;font-weight:700;background:#E2E8F0;">${it.isExempt ? 'Isento' : 'Tributado'}</button>
          <div style="display:flex;gap:6px;">
            ${tab.items.length > 1 ? `<button type="button" onclick="removeItemSlot(${it.id})" style="padding:6px 10px;border-radius:8px;border:none;background:#FEE2E2;color:#DC2626;font-size:11px;font-weight:700;">Excluir</button>` : ''}
            <button type="button" onclick="addItemSlot(true)" class="gold-card add-item-trigger" style="padding:6px 12px;border-radius:8px;font-size:11px;font-weight:800;">Proximo</button>
          </div>
        </div>
      </div>` : '';

    return `<div class="ledger-row ${it.isExempt ? 'neutral-row' : ''}">
      <div class="ledger-summary" onclick="toggleExpandItem(${it.id}, event)">
        <div style="overflow:hidden;flex:1;">
          <span class="ledger-summary-title">#${idx + 1} • ${it.name}</span>
          <span class="ledger-summary-sub">Base: ${fmtBRL(it.value)} ${it.ncm ? '• NCM ' + it.ncm : ''}</span>
        </div>
        <div style="text-align:right;white-space:nowrap;">
          <strong style="font-size:12.5px;color:#0D9488;">${fmtBRL(it.netCost)}</strong>
          <span style="font-size:10px;color:#64748B;display:block;">${open ? 'Recolher' : 'Editar'}</span>
        </div>
      </div>
      ${expandedHTML}
    </div>`;
  }).join('');

  const itemsView = isDesktopOrSheet
    ? `<div class="sheet-table-wrap"><table class="pro-sheet"><thead><tr><th>#</th><th>Produto / Insumo</th><th>NCM</th><th>Custo (R$)</th><th>Fornecedor</th><th>ICMS%</th><th>MVA%</th><th>Liq. Real</th><th>Acao</th></tr></thead><tbody>${desktopRows}</tbody></table></div>`
    : `<div class="ledger-wrap">${mobileRows}</div>`;

  const battleHTML = battle.map(b => `
    <div style="padding:7px;border-radius:9px;background:${b.regime === bestReg ? 'rgba(217,119,6,0.25)' : '#1E293B'};border:1px solid ${b.regime === bestReg ? '#D97706' : '#334155'};">
      <span style="font-size:9px;color:#94A3B8;display:block;">${Reflect.get(RegimeLabels, b.regime)}</span>
      <strong style="font-size:12px;color:${b.regime === bestReg ? '#FBBF24' : '#FFF'};">${b.valid ? fmtBRL(b.price) : 'Inviavel'}</strong>
    </div>`).join('');

  const taxRowsHTML = calc.taxBreakdown.map(t => `
    <div style="display:flex;justify-content:space-between;font-size:11px;color:#CBD5E1;">
      <span>• ${t.label}</span><span>${(t.rate * 100).toFixed(2)}%</span>
    </div>`).join('');

  return `${ChartsUI.renderOfficeLetterhead(AppState.office, client, tab.title)}
    ${paramsBar}
    <div class="sheet-layout ${AppState.forceSheet ? '' : 'auto-responsive'}">
      <div>
        ${searchBar}
        ${itemsView}
        <button type="button" onclick="addItemSlot(true)" class="add-item-trigger" style="width:100%;margin-top:8px;padding:10px;border-radius:12px;border:2px dashed #CBD5E1;background:#FFF;font-weight:800;font-size:12px;color:#334155;cursor:pointer;">+ Adicionar Insumo (Enter)</button>
      </div>
      <div>
        <div class="panel-box ${isLoss ? 'loss-card' : 'gold-card'}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">
            <div>
              <span style="font-size:10px;font-weight:800;opacity:0.85;">PRECO IDEAL DE VENDA</span>
              <h2 style="font-size:28px;font-weight:800;">${loja.valid ? fmtBRL(loja.price) : 'Inviavel'}</h2>
            </div>
            <button type="button" onclick="openShareModal('single')" style="padding:7px 11px;border-radius:10px;border:1px solid rgba(255,255,255,0.3);background:rgba(255,255,255,0.2);color:#FFF;font-size:11px;font-weight:700;">Exportar</button>
          </div>
          <div class="grid-3" style="padding-top:8px;border-top:1px solid rgba(255,255,255,0.25);font-size:11px;">
            <div><span>Lucro Liq.</span><strong>${loja.valid ? fmtBRL(loja.profit) : '-'}</strong></div>
            <div><span>Tributos</span><strong>${loja.valid ? fmtBRL(loja.taxVal) : '-'}</strong></div>
            <div><span>Markup</span><strong>${loja.valid ? loja.markup.toFixed(2) + 'x' : '-'}</strong></div>
          </div>
        </div>
        <div class="panel-box" style="background:#0F172A;color:#F8FAFC;border:none;">
          <p style="font-size:10px;font-weight:800;color:#FBBF24;margin-bottom:6px;">BATALHA DOS 4 REGIMES</p>
          <div class="grid-2" style="margin-bottom:10px;">${battleHTML}</div>
          <p style="font-size:10px;font-weight:800;color:#2DD4BF;margin-bottom:4px;">MEMORIA DE CALCULO</p>
          ${taxRowsHTML}
        </div>
      </div>
    </div>
    <div class="mobile-floating-bar">
      <div>
        <span style="font-size:9px;opacity:0.9;display:block;">PRECO IDEAL • LUCRO ${loja.valid ? fmtBRL(loja.profit) : '-'}</span>
        <strong style="font-size:17px;">${loja.valid ? fmtBRL(loja.price) : 'Inviavel'}</strong>
      </div>
      <button type="button" onclick="openShareModal('single')" style="padding:7px 13px;border-radius:10px;border:none;background:#FFF;color:#0F172A;font-size:11px;font-weight:800;">Exportar</button>
    </div>`;
}
function adminToggleSales(e) {
  AppState.adminConfig.salesEnabled = e;
  persistState();
  renderCurrentSection();
}

async function adminGrantDays(subId, d) {
  const s = AppState.adminConfig.subscribers.find(x => x.id === subId);
  if (!s) return;
  const b = (s.expiresAt && s.expiresAt > Date.now()) ? s.expiresAt : Date.now();
  s.planMode = 'premium_avulso';
  s.expiresAt = b + (d * 86400000);
  if (s.rawState) {
    s.rawState.planMode = 'premium_avulso';
    s.rawState.expiresAt = s.expiresAt;
    await CloudDB.updateUserPlanCloud(s.email, AppState.accessToken, s.rawState);
  }
  if (s.email.toLowerCase() === AppState.userEmail) {
    AppState.planMode = 'premium_avulso';
    AppState.expiresAt = s.expiresAt;
  }
  persistState();
  renderCurrentSection();
}

async function adminRevokeAccess(subId) {
  const s = AppState.adminConfig.subscribers.find(x => x.id === subId);
  if (s) {
    s.planMode = 'free';
    s.expiresAt = null;
    if (s.rawState) {
      s.rawState.planMode = 'free';
      s.rawState.expiresAt = null;
      await CloudDB.updateUserPlanCloud(s.email, AppState.accessToken, s.rawState);
    }
    persistState();
    renderCurrentSection();
  }
}


function buildAdminHTML() {
  const cfg = AppState.adminConfig;
  const subs = cfg.subscribers;
  const totalPrem = subs.filter(s => s.planMode !== 'free').length;
  const expSoon = subs.filter(s => s.planMode === 'premium_avulso' && getRemainingDays(s.expiresAt) <= 15).length;

  const rows = subs.map(s => {
    const d = getRemainingDays(s.expiresAt);
    const badge = s.planMode === 'premium_recorrente'
      ? '<span style="padding:3px 8px;border-radius:99px;background:#FEF3C7;color:#92400E;font-size:10px;font-weight:800;">PREMIUM</span>'
      : (s.planMode === 'premium_avulso' && d > 0
        ? `<span style="padding:3px 8px;border-radius:99px;background:#DBEAFE;color:#1E40AF;font-size:10px;font-weight:800;">PREMIUM ${d}d</span>`
        : '<span style="padding:3px 8px;border-radius:99px;background:#F1F5F9;color:#475569;font-size:10px;font-weight:700;">GRATUITO</span>');

    return `<div style="padding:10px;border-radius:12px;border:1px solid #E2E8F0;margin-bottom:8px;background:#F8FAFC;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <div>
          <strong style="font-size:12px;">${s.name}</strong>
          <span style="display:block;font-size:10px;color:#64748B;">${s.email}</span>
        </div>
        ${badge}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button type="button" onclick="adminGrantDays('${s.id}',30)" style="padding:5px 9px;border-radius:7px;border:none;background:#0D9488;color:#FFF;font-size:10px;font-weight:800;">+30d</button>
        <button type="button" onclick="adminGrantDays('${s.id}',180)" style="padding:5px 9px;border-radius:7px;border:none;background:#0F172A;color:#FFF;font-size:10px;font-weight:800;">+180d</button>
        <button type="button" onclick="adminGrantDays('${s.id}',365)" class="gold-card" style="padding:5px 9px;border-radius:7px;font-size:10px;font-weight:800;">+365d</button>
        <button type="button" onclick="adminRevokeAccess('${s.id}')" style="padding:5px 9px;border-radius:7px;border:1px solid #FECACA;background:#FEF2F2;color:#DC2626;font-size:10px;font-weight:700;">Zerar</button>
      </div>
    </div>`;
  }).join('');

  const logs = cfg.systemLogs.map(l => `
    <div style="padding:8px 10px;border-radius:9px;margin-bottom:5px;font-size:11px;font-weight:600;background:#F8FAFC;border-left:3px solid #D97706;">
      ${l.msg}
    </div>`).join('');

  return `<div class="grid-3" style="margin-bottom:12px;">
    <div class="panel-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="font-size:11px;">1. VENDAS</strong>
        <label class="switch"><input type="checkbox" ${cfg.salesEnabled ? 'checked' : ''} onchange="adminToggleSales(this.checked)"><span class="slider"></span></label>
      </div>
      <p style="font-size:11px;font-weight:700;color:${cfg.salesEnabled ? '#0D9488' : '#DC2626'};">${cfg.salesEnabled ? 'Checkout Ativo' : 'Vendas Pausadas'}</p>
    </div>
    <div class="panel-box gold-card">
      <strong style="font-size:11px;display:block;margin-bottom:6px;">2. RADAR</strong>
      <div class="grid-3">
        <div><span style="font-size:9px;">Total</span><strong>${subs.length}</strong></div>
        <div><span style="font-size:9px;">PRO</span><strong>${totalPrem}</strong></div>
        <div><span style="font-size:9px;">Venc.</span><strong>${expSoon}</strong></div>
      </div>
    </div>
    <div class="panel-box">
      <strong style="font-size:11px;display:block;margin-bottom:6px;">ALERTAS</strong>
      ${logs}
    </div>
  </div>
  <div class="panel-box">
    <strong style="font-size:12px;display:block;margin-bottom:8px;">3. GESTAO DE CADASTROS & TEMPO CUMULATIVO</strong>
    ${rows}
  </div>`;
}

function parseMonthInput(val, def) {
  if (!val) return def;
  const s = String(val).toLowerCase().trim();
  const n = parseInt(s);
  if (!isNaN(n) && n >= 1 && n <= 12) return n;
  const m = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  return Reflect.get(m, s.slice(0, 3)) || def;
}

function togglePeriodDrawer() {
  AppState.periodDrawerOpen = !AppState.periodDrawerOpen;
  renderCurrentSection();
}

function applyCustomPeriod() {
  getTab().dateFilter = {
    active: true,
    fromMonth: document.getElementById('df-from-month')?.value || '',
    fromYear: document.getElementById('df-from-year')?.value || '2026',
    toMonth: document.getElementById('df-to-month')?.value || '',
    toYear: document.getElementById('df-to-year')?.value || '2026'
  };
  AppState.periodDrawerOpen = false;
  persistState();
  renderCurrentSection();
}

function resetSmartPeriod() {
  getTab().dateFilter = { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2026' };
  AppState.periodDrawerOpen = false;
  persistState();
  renderCurrentSection();
}

function buildVisao360HTML() {
  const client = getClient(), tab = getTab();
  const df = tab.dateFilter || { active: false, fromMonth: '', fromYear: '2026', toMonth: '', toYear: '2026' };
  const sY = df.active ? (parseInt(df.fromYear) || 2026) : 2026;
  const sM = df.active ? parseMonthInput(df.fromMonth, 1) : 1;
  const eY = df.active ? (parseInt(df.toYear) || sY) : 2026;
  const eM = df.active ? parseMonthInput(df.toMonth, 12) : 12;
  const series = TaxEngine.simulateDateRange(tab, sY, sM, eY, eM);
  const sum = (a, k) => a.reduce((x, y) => x + Reflect.get(y, k), 0);
  const rev = sum(series, 'revenue'), tax = sum(series, 'tax'), prof = sum(series, 'profit');
  const pill = df.active ? `${String(sM).padStart(2, '0')}/${sY} -> ${String(eM).padStart(2, '0')}/${eY}` : 'Ano Atual 2026';

  const drawerHTML = AppState.periodDrawerOpen ? `
    <div style="padding:10px;border-radius:12px;background:#F8FAFC;border:1px solid #CBD5E1;margin-bottom:10px;">
      <div class="grid-2">
        <div><label class="field-lbl">De: Mes</label><input list="months-list" id="df-from-month" value="${df.fromMonth}" placeholder="Jan" /></div>
        <div><label class="field-lbl">De: Ano *</label><input list="years-list" id="df-from-year" value="${df.fromYear}" placeholder="2026" /></div>
      </div>
      <div class="grid-2">
        <div><label class="field-lbl">Ate: Mes</label><input list="months-list" id="df-to-month" value="${df.toMonth}" placeholder="Dez" /></div>
        <div><label class="field-lbl">Ate: Ano **</label><input list="years-list" id="df-to-year" value="${df.toYear}" placeholder="2026" /></div>
      </div>
      <button type="button" onclick="applyCustomPeriod()" class="gold-card" style="width:100%;padding:8px;border-radius:8px;font-size:11px;font-weight:800;">Aplicar Amostragem</button>
    </div>` : '';

  return `${ChartsUI.renderOfficeLetterhead(AppState.office, client, `Visao 360 • ${pill}`)}
    <div class="grid-4" style="margin-bottom:12px;">
      <div class="panel-box"><label class="field-lbl">Receita (${series.length}m)</label><strong style="font-size:17px;">${fmtBRL(rev)}</strong></div>
      <div class="panel-box gold-card"><label class="field-lbl" style="color:#FEF3C7;">Lucro Liquido</label><strong style="font-size:17px;">${fmtBRL(prof)}</strong></div>
      <div class="panel-box"><label class="field-lbl">Tributos</label><strong style="font-size:17px;color:#DC2626;">${fmtBRL(tax)}</strong></div>
      <div class="panel-box"><label class="field-lbl">Media Mensal</label><strong style="font-size:17px;color:#0D9488;">${fmtBRL(prof / (series.length || 1))}</strong></div>
    </div>
    <div class="grid-2">
      <div class="panel-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
          <strong style="font-size:12px;">EVOLUCAO MENSAL</strong>
          <div style="display:flex;gap:5px;">
            ${df.active ? `<button type="button" onclick="resetSmartPeriod()" style="padding:5px 8px;border-radius:8px;border:1px solid #CBD5E1;background:#FFF;font-size:10px;font-weight:800;">↺ 2026</button>` : ''}
            <button type="button" onclick="togglePeriodDrawer()" style="padding:5px 9px;border-radius:8px;border:1px solid #CBD5E1;background:#F8FAFC;font-size:10px;font-weight:800;">Periodo: ${pill}</button>
          </div>
        </div>
        ${drawerHTML}
        ${ChartsUI.renderCleanProjectionChart(series)}
      </div>
      <div class="panel-box">
        <strong style="font-size:12px;display:block;margin-bottom:10px;">COMPOSICAO</strong>
        ${ChartsUI.renderDonut(Array.of(
          { label: 'Custos', val: Math.max(0, rev - tax - prof), color: '#0D9488' },
          { label: 'Impostos', val: tax, color: '#334155' },
          { label: 'Lucro', val: Math.max(0, prof), color: '#D97706' }
        ), fmtBRL(rev), `${series.length}m`)}
      </div>
    </div>`;
}
function updateTaxGlobalParam(key, val) {
  if (!AppState.taxOverrides) AppState.taxOverrides = {};
  Reflect.set(AppState.taxOverrides, key, val);
  persistState();
  renderCurrentSection();
}

function updateTaxYearParam(year, field, val) {
  if (!AppState.taxOverrides) AppState.taxOverrides = {};
  if (!AppState.taxOverrides.years) AppState.taxOverrides.years = {};
  const defYear = Reflect.get(TaxEngine.getDefaultTaxParams().years, 'y' + year);
  const curYear = Reflect.get(AppState.taxOverrides.years, 'y' + year) || Object.assign({}, defYear);
  Reflect.set(curYear, field, val);
  Reflect.set(AppState.taxOverrides.years, 'y' + year, curYear);
  persistState();
  renderCurrentSection();
}

function resetTaxParamsToLegal() {
  if (!confirm('Restaurar todas as aliquotas para o padrao legal oficial (EC 132/2023)?')) return;
  AppState.taxOverrides = {};
  persistState();
  renderCurrentSection();
}

function buildReformaHTML() {
  const tab = getTab();
  const years = Array.from({ length: 8 }, (_, i) => 2026 + i);
  const curYear = tab.reformaYear || 2026;
  const firstIt = tab.items.at(0);
  const calc = TaxEngine.calculatePricing(tab, curYear);
  const loja = calc.channels.loja;
  const cfg = TaxEngine.getEffectiveTaxConfig();
  const ref = TaxEngine.getReformaYear(curYear);

  const yearPills = years.map(y => `
    <button type="button" onclick="updateTab('reformaYear', ${y})"
      style="padding:7px 12px;border-radius:10px;border:none;font-size:11px;font-weight:800;background:${y === curYear ? '#D97706' : '#F1F5F9'};color:${y === curYear ? '#FFF' : '#334155'};">
      ${y}
    </button>`).join('');

  const taxRows = calc.taxBreakdown.map(t => `
    <div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid #F1F5F9;">
      <span>${t.label}</span><strong>${(t.rate * 100).toFixed(2)}%</strong>
    </div>`).join('');

  return `<div class="panel-box">
      <strong style="font-size:13px;display:block;margin-bottom:8px;">SIMULADOR DA REFORMA TRIBUTARIA (2026-2033)</strong>
      <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;">${yearPills}</div>
      <p style="font-size:11px;font-weight:700;color:#4338CA;margin-bottom:10px;">Fase ${curYear}: ${calc.refLabel}</p>
      <div class="grid-3" style="background:#F8FAFC;padding:10px;border-radius:12px;">
        <div><label class="field-lbl">Custo Base Item #1 (R$)</label><input type="number" value="${firstIt ? firstIt.value : 100}" oninput="if(getTab().items.at(0))updateItem(getTab().items.at(0).id,'value',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">Margem Alvo (%)</label><input type="number" value="${tab.targetMargin}" oninput="updateTab('targetMargin',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">ICMS / ISS (%)</label><input type="number" value="${tab.icmsIssRate}" oninput="updateTab('icmsIssRate',parseFloat(this.value)||0)" /></div>
      </div>
    </div>
    <div class="grid-3">
      <div class="panel-box"><label class="field-lbl">Preco Base (2026)</label><strong style="font-size:19px;">${fmtBRL(calc.frozenPrice)}</strong></div>
      <div class="panel-box gold-card"><label class="field-lbl" style="color:#FEF3C7;">Novo Preco Ideal (${curYear})</label><strong style="font-size:19px;">${fmtBRL(loja.price)}</strong></div>
      <div class="panel-box ${calc.noRepriceProfit < loja.profit ? 'loss-card' : ''}"><label class="field-lbl" style="color:#FFF;">Lucro SEM Re-precificar</label><strong style="font-size:19px;">${fmtBRL(calc.noRepriceProfit)}</strong></div>
    </div>
    <div class="panel-box">
      <strong style="font-size:12px;display:block;margin-bottom:8px;">INDICES & TRIBUTOS (${curYear})</strong>
      <div class="grid-3" style="margin-bottom:10px;background:#F8FAFC;padding:10px;border-radius:12px;">
        <div><label class="field-lbl">Divisor</label><strong>${loja.divisor.toFixed(4)}</strong></div>
        <div><label class="field-lbl">Multiplicador</label><strong>${loja.markup.toFixed(2)}x</strong></div>
        <div><label class="field-lbl">Mark-Up %</label><strong>${((loja.markup - 1) * 100).toFixed(1)}%</strong></div>
      </div>
      ${taxRows}
    </div>
    <div class="panel-box" style="border-left:4px solid #0D9488;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          <strong style="font-size:13px;display:block;color:#0F172A;">PARAMETROS LEGAIS & NCM EDITAVEIS (AJUSTE DE PORTARIAS)</strong>
          <span style="font-size:11px;color:#64748B;">Altere abaixo caso o Governo publique novas aliquotas — atualiza toda a planilha na hora.</span>
        </div>
        <button type="button" onclick="resetTaxParamsToLegal()" style="padding:6px 11px;border-radius:9px;border:1px solid #CBD5E1;background:#F8FAFC;font-size:11px;font-weight:800;cursor:pointer;">↺ Restaurar Padrao Legal</button>
      </div>
      <p style="font-size:10px;font-weight:800;color:#B45309;margin-bottom:6px;">REGRAS DE TRANSICAO DO ANO ${curYear}</p>
      <div class="grid-4" style="margin-bottom:12px;">
        <div><label class="field-lbl">CBS ${curYear} (%)</label><input type="number" step="0.1" value="${ref.rawCbs}" onchange="updateTaxYearParam(${curYear},'cbsRate',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">IBS ${curYear} (%)</label><input type="number" step="0.1" value="${ref.rawIbs}" onchange="updateTaxYearParam(${curYear},'ibsRate',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">Fator PIS/COFINS (%)</label><input type="number" step="1" value="${ref.rawPisFactor}" onchange="updateTaxYearParam(${curYear},'pisCofinsFactor',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">Fator ICMS/ISS (%)</label><input type="number" step="1" value="${ref.rawIcmsFactor}" onchange="updateTaxYearParam(${curYear},'icmsIssFactor',parseFloat(this.value)||0)" /></div>
      </div>
      <p style="font-size:10px;font-weight:800;color:#0F766E;margin-bottom:6px;">ALIQUOTAS GERAIS DE NCM, CREDITOS & ST</p>
      <div class="grid-4">
        <div><label class="field-lbl">PIS/COFINS Real (%)</label><input type="number" step="0.01" value="${cfg.pisCofinsRate}" onchange="updateTaxGlobalParam('pisCofinsRate',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">Cred. ICMS Padrao (%)</label><input type="number" step="0.1" value="${cfg.icmsDefaultCredit}" onchange="updateTaxGlobalParam('icmsDefaultCredit',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">Cred. ICMS Simples (%)</label><input type="number" step="0.1" value="${cfg.icmsSimplesCredit}" onchange="updateTaxGlobalParam('icmsSimplesCredit',parseFloat(this.value)||0)" /></div>
        <div><label class="field-lbl">Aliq. Interna ST/MVA (%)</label><input type="number" step="0.1" value="${cfg.stInternalRate}" onchange="updateTaxGlobalParam('stInternalRate',parseFloat(this.value)||0)" /></div>
      </div>
    </div>`;
}


function buildCalculadorasHTML() {
  return `<div class="grid-2">
    <div class="panel-box">
      <strong style="font-size:13px;display:block;margin-bottom:8px;">Calculadora DIFAL</strong>
      <label class="field-lbl">Valor Operacao (R$)</label>
      <input type="number" id="calc-difal-val" value="1000" oninput="runQuickCalcs()" />
      <div class="grid-2">
        <div><label class="field-lbl">Aliq. Inter %</label><input type="number" id="calc-difal-inter" value="7" oninput="runQuickCalcs()" /></div>
        <div><label class="field-lbl">Aliq. Interna %</label><input type="number" id="calc-difal-intra" value="17" oninput="runQuickCalcs()" /></div>
      </div>
      <div style="padding:10px;border-radius:10px;background:#F0FDFA;font-size:12px;font-weight:800;color:#0F766E;" id="res-difal">DIFAL Estimado: R$ 100,00</div>
    </div>
    <div class="panel-box">
      <strong style="font-size:13px;display:block;margin-bottom:8px;">Markup Reverso</strong>
      <label class="field-lbl">Preco Praticado (R$)</label>
      <input type="number" id="calc-rev-price" value="200" oninput="runQuickCalcs()" />
      <label class="field-lbl">Custo + Impostos (R$)</label>
      <input type="number" id="calc-rev-cost" value="145" oninput="runQuickCalcs()" />
      <div style="padding:10px;border-radius:10px;background:#FFFBEB;font-size:12px;font-weight:800;color:#B45309;" id="res-rev">Margem Liquida: 27,50% (R$ 55,00)</div>
    </div>
  </div>`;
}

function runQuickCalcs() {
  const v = parseFloat(document.getElementById('calc-difal-val')?.value) || 0;
  const inter = parseFloat(document.getElementById('calc-difal-inter')?.value) || 0;
  const intra = parseFloat(document.getElementById('calc-difal-intra')?.value) || 0;
  const elD = document.getElementById('res-difal');
  if (elD) elD.textContent = `DIFAL Estimado: ${fmtBRL(Math.max(0, v * ((intra - inter) / 100)))}`;
  const p = parseFloat(document.getElementById('calc-rev-price')?.value) || 0;
  const c = parseFloat(document.getElementById('calc-rev-cost')?.value) || 0;
  const elR = document.getElementById('res-rev');
  if (elR) elR.textContent = `Margem Liquida: ${(p > 0 ? ((p - c) / p) * 100 : 0).toFixed(2)}% (${fmtBRL(p - c)})`;
}

function buildClientesHTML() {
  const list = AppState.clients.map(c => {
    const active = c.id === AppState.activeClientId;
    const delBtn = AppState.clients.length > 1
      ? `<button type="button" onclick="deleteClient('${c.id}')" style="padding:7px 10px;border-radius:9px;border:none;background:#FEE2E2;color:#DC2626;font-size:11px;font-weight:700;">X</button>`
      : '';
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:12px;border:1px solid ${active ? '#D97706' : '#E2E8F0'};background:${active ? '#FFFBEB' : '#FFF'};margin-bottom:8px;">
      <div>
        <strong style="font-size:13px;">${c.name}</strong>
        <span style="display:block;font-size:11px;color:#64748B;">CNPJ: ${c.cnpj || '-'} • UF: ${c.uf}</span>
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" onclick="selectClient('${c.id}')" style="padding:7px 12px;border-radius:9px;border:none;background:#0F172A;color:#FFF;font-size:11px;font-weight:700;">
          ${active ? 'Ativo ✓' : 'Abrir'}
        </button>
        ${delBtn}
      </div>
    </div>`;
  }).join('');

  return `<div class="panel-box">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="font-size:14px;">CARTEIRA MULTI-EMPRESAS (${AppState.clients.length})</strong>
      <button type="button" onclick="switchMenuSection('cockpit')" style="padding:6px 11px;border-radius:9px;border:1px solid #CBD5E1;background:#F8FAFC;font-size:11px;font-weight:800;cursor:pointer;">← Voltar a Operacao</button>
    </div>
    <div class="grid-3" style="margin-bottom:10px;">
      <input type="text" id="new-cli-name" placeholder="Razao Social" />
      <input type="text" id="new-cli-cnpj" placeholder="CNPJ" />
      <button type="button" onclick="addNewClient()" class="gold-card" style="border-radius:9px;font-weight:800;font-size:12px;margin-bottom:4px;">+ Cadastrar</button>
    </div>
    ${list}
  </div>`;
}

function addNewClient() {
  if (!isUserPro() && AppState.clients.length >= 1) { openUpgradeModal(); return; }
  const name = document.getElementById('new-cli-name').value.trim();
  const cnpj = document.getElementById('new-cli-cnpj').value.trim();
  if (!name) return;
  const nc = defaultClient();
  nc.name = name;
  nc.cnpj = cnpj;
  AppState.clients.push(nc);
  AppState.activeClientId = nc.id;
  persistState();
  switchMenuSection('cockpit');
}

function selectClient(id) {
  AppState.activeClientId = id;
  document.getElementById('client-dropdown-menu')?.classList.add('hidden');
  persistState();
  switchMenuSection('cockpit');
}

function deleteClient(id) {
  if (AppState.clients.length <= 1) { alert('Mantenha pelo menos 1 empresa cadastrada.'); return; }
  const target = AppState.clients.find(c => c.id === id);
  if (!target || !confirm('Excluir a empresa "' + target.name + '" e todos os seus estudos?')) return;
  AppState.clients = AppState.clients.filter(c => c.id !== id);
  if (AppState.activeClientId === id) {
    AppState.activeClientId = AppState.clients.at(0).id;
  }
  persistState();
  renderCurrentSection();
}

function buildPagamentosHTML() {
  const client = getClient();
  const rows = client.payments.map((p, idx) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-bottom:1px solid #F1F5F9;">
      <div>
        <strong style="font-size:13px;display:block;">${p.name}</strong>
        <span style="font-size:11px;color:#64748B;">Taxa: </span>
        <input type="number" step="0.1" value="${p.fee}" onchange="updatePayFee(${idx}, parseFloat(this.value)||0)" style="width:70px;display:inline-block;padding:4px;margin:0;" /> %
      </div>
      <label class="switch"><input type="checkbox" ${p.active ? 'checked' : ''} onchange="togglePayActive(${idx}, this.checked)"><span class="slider"></span></label>
    </div>`).join('');
  return `<div class="panel-box"><strong style="font-size:14px;display:block;margin-bottom:8px;">MEIOS DE RECEBIMENTO (${client.name})</strong>${rows}</div>`;
}

function updatePayFee(idx, val) {
  const c = getClient();
  c.payments.at(idx).fee = val;
  if (c.payments.at(idx).id === 'cred1') getTab().cardFeePct = val;
  if (c.payments.at(idx).id === 'mkt') getTab().mktFeePct = val;
  persistState();
}

function togglePayActive(idx, val) {
  getClient().payments.at(idx).active = val;
  persistState();
}

function buildCofreHTML() {
  const client = getClient();
  const list = (client.vault || []).map((v, i) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:12px;border:1px solid #E2E8F0;margin-bottom:8px;">
      <div><strong style="font-size:13px;">${v.label}</strong><span style="display:block;font-size:11px;color:#64748B;">Salvo em ${v.date}</span></div>
      <div style="display:flex;gap:6px;">
        <button type="button" onclick="restoreFromVault(${i})" style="padding:7px 12px;border-radius:9px;border:none;background:#0F172A;color:#FFF;font-size:11px;font-weight:700;">Abrir</button>
        <button type="button" onclick="deleteFromVault(${i})" style="padding:7px 10px;border-radius:9px;border:none;background:#FEE2E2;color:#DC2626;font-size:11px;font-weight:700;">X</button>
      </div>
    </div>`).join('') || '<p style="font-size:12px;color:#64748B;">Nenhum arquivo salvo ainda. Abra o menu -> "Salvar como" para guardar um estudo.</p>';
  return `<div class="panel-box"><strong style="font-size:14px;display:block;margin-bottom:10px;">ARQUIVOS SALVOS (${client.name})</strong>${list}</div>`;
}

function saveStudyToVault() {
  const client = getClient();
  const label = prompt('Nome do arquivo para salvar:', `${getTab().title} - ${new Date().toLocaleDateString('pt-BR')}`);
  if (!label) return;
  client.vault.unshift({ label, date: new Date().toLocaleString('pt-BR'), snapshot: JSON.parse(JSON.stringify(client.tabs)) });
  persistState();
  alert('Arquivo salvo com sucesso!');
}

function restoreFromVault(idx) {
  const client = getClient();
  const item = client.vault.at(idx);
  if (!item) return;
  client.tabs = JSON.parse(JSON.stringify(item.snapshot));
  client.activeTabId = client.tabs.at(0).id;
  persistState();
  switchMenuSection('cockpit');
}

function deleteFromVault(idx) {
  const client = getClient();
  client.vault.splice(idx, 1);
  persistState();
  renderCurrentSection();
}

function buildEscritorioHTML() {
  const o = AppState.office;
  return `<div class="panel-box" style="max-width:540px;">
    <strong style="font-size:14px;display:block;margin-bottom:12px;">IDENTIDADE DO ESCRITORIO</strong>
    <label class="field-lbl">Nome</label>
    <input type="text" value="${o.name}" oninput="AppState.office.name=this.value;persistState();syncHeaderUI();" />
    <div class="grid-2">
      <div><label class="field-lbl">CRC</label><input type="text" value="${o.crc}" oninput="AppState.office.crc=this.value;persistState();" /></div>
      <div><label class="field-lbl">Telefone</label><input type="text" value="${o.phone}" oninput="AppState.office.phone=this.value;persistState();" /></div>
    </div>
    <label class="field-lbl">Logomarca</label>
    <input type="file" accept="image/*" onchange="handleLogoUpload(event)" />
  </div>`;
}

function handleLogoUpload(e) {
  const file = e.target.files?.item(0);
  if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => { AppState.office.logoDataUrl = ev.target.result; persistState(); renderCurrentSection(); };
  r.readAsDataURL(file);
}

function handleXMLUpload(event) {
  const file = event.target.files?.item(0);
  if (!file) return;
  const r = new FileReader();
  r.onload = (e) => {
    const p = TaxEngine.parseNFeXML(e.target.result);
    if (!p.length) { alert('XML vazio.'); return; }
    getTab().items = !isUserPro() ? p.slice(0, 3) : p;
    persistState();
    renderCurrentSection();
  };
  r.readAsText(file);
}

function handleCSVUpload(event) {
  const file = event.target.files?.item(0);
  if (!file) return;
  const r = new FileReader();
  r.onload = (e) => {
    const p = TaxEngine.parseCSVSheet(e.target.result);
    if (!p.length) { alert('CSV invalido.'); return; }
    getTab().items = !isUserPro() ? p.slice(0, 3) : p;
    persistState();
    renderCurrentSection();
  };
  r.readAsText(file);
}
let shareScope = 'single', deferredInstallPrompt = null;
function openShareModal(sc) { shareScope = sc; document.getElementById('share-modal').classList.remove('hidden'); }
function closeShareModal() { document.getElementById('share-modal').classList.add('hidden'); }

function executeShare(fmt) {
  if (fmt !== 'whatsapp' && fmt !== 'copy' && !isUserPro()) { closeShareModal(); openUpgradeModal(); return; }
  const client = getClient();
  const tabs = shareScope === 'bundle' ? client.tabs : Array.of(getTab());
  const textReport = tabs.map(t => {
    const c = TaxEngine.calculatePricing(t);
    return `*${t.title}* (${Reflect.get(RegimeLabels, t.regime)})\nCusto: ${fmtBRL(c.totalNetCost)} | Loja: ${fmtBRL(c.channels.loja.price)} | Lucro: ${fmtBRL(c.channels.loja.profit)}`;
  }).join('\n\n');

    if (fmt === 'whatsapp') {
    const waBase = 'https://wa.me' + '/?text=';
    window.open(waBase + encodeURIComponent(AppState.office.name + ' - ' + client.name + '\n\n' + textReport), '_blank');
  }
 else if (fmt === 'copy') {
    navigator.clipboard.writeText(`${AppState.office.name} (CRC: ${AppState.office.crc})\nCliente: ${client.name}\n\n` + textReport);
    alert('Parecer copiado!');
  } else if (fmt === 'pdf') {
    closeShareModal();
    window.print();
  } else if (fmt === 'csv') {
    let csv = 'Cliente;Estudo;Custo;Preco Loja;Lucro\n';
    tabs.forEach(t => {
      const c = TaxEngine.calculatePricing(t);
      csv += `${client.name};${t.title};${c.totalNetCost.toFixed(2)};${c.channels.loja.price.toFixed(2)};${c.channels.loja.profit.toFixed(2)}\n`;
    });
    downloadFile(csv, `precifica-${client.name}.csv`, 'text/csv');
  } else if (fmt === 'xml') {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<PrecificaExport cliente="${client.name}">\n`;
    tabs.forEach(t => {
      const c = TaxEngine.calculatePricing(t);
      xml += `  <Estudo nome="${t.title}"><Custo>${c.totalNetCost.toFixed(2)}</Custo><PrecoLoja>${c.channels.loja.price.toFixed(2)}</PrecoLoja></Estudo>\n`;
    });
    xml += `</PrecificaExport>`;
    downloadFile(xml, `precifica-${client.name}.xml`, 'application/xml');
  }
  closeShareModal();
}

function downloadFile(content, filename, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(Array.of(content), { type }));
  a.download = filename;
  a.click();
}

function openUpgradeModal() {
  const cfg = AppState.adminConfig;
  const box = document.getElementById('upgrade-actions-box');
  if (!cfg.salesEnabled) {
    document.getElementById('upgrade-modal-title').textContent = 'Assinaturas Pausadas';
    document.getElementById('upgrade-modal-desc').textContent = cfg.pausedMessage;
    box.classList.add('hidden');
  } else {
    document.getElementById('upgrade-modal-title').textContent = 'Plano Premium Ilimitado';
    document.getElementById('upgrade-modal-desc').textContent = 'Carteira 100+ empresas, Simples Hibrido, Presumido, Lucro Real, Reforma 2026-2033 e Laudo PDF com sua Logomarca.';
    box.classList.remove('hidden');
  }
  document.getElementById('upgrade-modal').classList.remove('hidden');
}

function closeUpgradeModal() { document.getElementById('upgrade-modal').classList.add('hidden'); }

function activatePlanDemo(mode, days) {
  AppState.planMode = mode;
  if (mode === 'premium_avulso') {
    const base = (AppState.expiresAt && AppState.expiresAt > Date.now()) ? AppState.expiresAt : Date.now();
    AppState.expiresAt = base + (days * 86400000);
  } else {
    AppState.expiresAt = null;
  }
  persistState();
  syncHeaderUI();
  closeUpgradeModal();
  if (!document.getElementById('app-shell').classList.contains('hidden')) renderCurrentSection();
}

function openLegalModal(type) {
  const map = {
    termos: { title: 'Termos de Uso & Isencao Tecnica', body: 'O PRECIFICA e uma plataforma de simulacao matematica e apoio a gestao tributaria.' },
    privacidade: { title: 'Politica de Privacidade (LGPD)', body: 'Dados cadastrais, XMLs e estudos sao armazenados de forma isolada por conta.' },
    reembolso: { title: 'Assinatura, Renovacao & Reembolso', body: 'Assinaturas via Cartao possuem renovacao mensal. PIX concede acesso pelo periodo contratado (30, 180 ou 365 dias).' },
    suporte: { title: 'Suporte Oficial PRECIFICA', body: 'Atendimento tecnico para escritorios e empresas de segunda a sexta-feira.' }
  };
  const info = Reflect.get(map, type) || map.termos;
  document.getElementById('legal-modal-title').textContent = info.title;
  document.getElementById('legal-modal-body').textContent = info.body;
  document.getElementById('legal-modal').classList.remove('hidden');
}

function closeLegalModal() { document.getElementById('legal-modal').classList.add('hidden'); }

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById('btn-install-app')?.classList.remove('hidden');
  document.getElementById('sidebar-install-btn')?.classList.remove('hidden');
});

async function installPWA() {
  if (!deferredInstallPrompt) {
    alert('No Chrome toque em Instalar aplicativo; no Safari em Tela de Inicio.');
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById('btn-install-app')?.classList.add('hidden');
  document.getElementById('sidebar-install-btn')?.classList.add('hidden');
}

(function handlePasswordRecoveryReturn() {
  const hash = window.location.hash || '';
  if (!hash.includes('type=recovery')) return;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const token = params.get('access_token');
  if (!token) return;
  const newPass = prompt('Digite sua nova senha (minimo 6 caracteres):');
  if (!newPass || newPass.length < 6) {
    alert('Senha invalida. Solicite a recuperacao novamente.');
    return;
  }
  fetch(SUPABASE_URL + '/auth/v1/user', {
    method: 'PUT',
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ password: newPass })
  })
    .then(r => {
      if (!r.ok) throw new Error('Nao foi possivel atualizar a senha.');
      alert('Senha redefinida com sucesso! Agora entre com sua nova senha.');
      window.history.replaceState(null, '', window.location.pathname);
    })
    .catch(err => alert(err.message));
})();

if (AppState.userEmail) {
  document.getElementById('login-screen')?.classList.add('hidden');
  syncHeaderUI();
  openWorkspaceDirect();
}
