const TaxEngine = {
  simplesTables: {
    anexo1: [
      { max: 180000, aliq: 0.04, ded: 0 }, { max: 360000, aliq: 0.073, ded: 5940 },
      { max: 720000, aliq: 0.095, ded: 13860 }, { max: 1800000, aliq: 0.107, ded: 22500 },
      { max: 3600000, aliq: 0.143, ded: 87300 }, { max: 4800000, aliq: 0.19, ded: 378000 }
    ],
    anexo2: [
      { max: 180000, aliq: 0.045, ded: 0 }, { max: 360000, aliq: 0.078, ded: 5940 },
      { max: 720000, aliq: 0.10, ded: 13860 }, { max: 1800000, aliq: 0.112, ded: 22500 },
      { max: 3600000, aliq: 0.147, ded: 85500 }, { max: 4800000, aliq: 0.30, ded: 720000 }
    ],
    anexo3: [
      { max: 180000, aliq: 0.06, ded: 0 }, { max: 360000, aliq: 0.112, ded: 9360 },
      { max: 720000, aliq: 0.135, ded: 17640 }, { max: 1800000, aliq: 0.16, ded: 35640 },
      { max: 3600000, aliq: 0.21, ded: 125640 }, { max: 4800000, aliq: 0.33, ded: 648000 }
    ],
    anexo4: [
      { max: 180000, aliq: 0.045, ded: 0 }, { max: 360000, aliq: 0.09, ded: 8100 },
      { max: 720000, aliq: 0.102, ded: 12420 }, { max: 1800000, aliq: 0.14, ded: 39780 },
      { max: 3600000, aliq: 0.22, ded: 183780 }, { max: 4800000, aliq: 0.33, ded: 828000 }
    ],
    anexo5: [
      { max: 180000, aliq: 0.155, ded: 0 }, { max: 360000, aliq: 0.18, ded: 4500 },
      { max: 720000, aliq: 0.195, ded: 9900 }, { max: 1800000, aliq: 0.205, ded: 17100 },
      { max: 3600000, aliq: 0.23, ded: 62100 }, { max: 4800000, aliq: 0.305, ded: 540000 }
    ]
  },

  reformaTimeline: {
    2026: { pisCofinsFactor: 1.0, icmsIssFactor: 1.0, cbsRate: 0.009, ibsRate: 0.001, label: 'Teste 1% (CBS 0,9% + IBS 0,1%)' },
    2027: { pisCofinsFactor: 0.0, icmsIssFactor: 1.0, cbsRate: 0.088, ibsRate: 0.001, label: 'CBS Cheia + Extinção PIS/COFINS' },
    2028: { pisCofinsFactor: 0.0, icmsIssFactor: 1.0, cbsRate: 0.088, ibsRate: 0.001, label: 'CBS Cheia + IBS Teste' },
    2029: { pisCofinsFactor: 0.0, icmsIssFactor: 0.9, cbsRate: 0.088, ibsRate: 0.018, label: '90% ICMS/ISS + 10% IBS' },
    2030: { pisCofinsFactor: 0.0, icmsIssFactor: 0.8, cbsRate: 0.088, ibsRate: 0.036, label: '80% ICMS/ISS + 20% IBS' },
    2031: { pisCofinsFactor: 0.0, icmsIssFactor: 0.6, cbsRate: 0.088, ibsRate: 0.072, label: '60% ICMS/ISS + 40% IBS' },
    2032: { pisCofinsFactor: 0.0, icmsIssFactor: 0.2, cbsRate: 0.088, ibsRate: 0.144, label: '20% ICMS/ISS + 80% IBS' },
    2033: { pisCofinsFactor: 0.0, icmsIssFactor: 0.0, cbsRate: 0.088, ibsRate: 0.177, label: '100% IVA Dual (Fim ICMS/ISS)' }
  },

  getSimplesEffectiveRate(rbt12, anexo, folha12 = 0) {
    let targetAnexo = anexo;
    const fatorR = rbt12 > 0 ? (folha12 / rbt12) : 0;
    if (anexo === 'anexo5' && fatorR >= 0.28) targetAnexo = 'anexo3';

    const faixas = this.simplesTables[targetAnexo] || this.simplesTables.anexo1;
    const faixaIdx = faixas.findIndex(x => rbt12 <= x.max);
    const f = faixaIdx >= 0 ? faixas[faixaIdx] : faixas[faixas.length - 1];
    const dasEfetiva = rbt12 > 0 ? ((rbt12 * f.aliq) - f.ded) / rbt12 : f.aliq;

    let cppExtraRate = (targetAnexo === 'anexo4' && rbt12 > 0) ? ((folha12 * 0.20) / rbt12) : 0;
    const gapFolha = Math.max(0, (rbt12 * 0.28) - folha12);

    return {
      efetiva: Math.max(0, dasEfetiva + cppExtraRate),
      dasOnly: Math.max(0, dasEfetiva),
      cppExtraRate, anexoAplicado: targetAnexo,
      faixaNum: (faixaIdx >= 0 ? faixaIdx : 5) + 1, fatorR, gapFolha
    };
  },

  calculateItemRealCost(item, buyerRegime, year = 2026, useReforma = false) {
    if (item.isExempt) return { baseCost: item.value, credit: 0, extraTax: 0, netCost: item.value, note: 'Isento / Monofásico' };
    const clampedYear = Math.min(2033, Math.max(2026, year));
    const ref = this.reformaTimeline[clampedYear] || this.reformaTimeline[2026];
    let credit = 0, extraTax = 0, note = '';

    if (item.mvaPct > 0) {
      extraTax += item.value * (item.mvaPct / 100) * 0.18 * ref.icmsIssFactor;
      note += `+ST(${item.mvaPct}%) `;
    }
    if ((buyerRegime === 'simples' || buyerRegime === 'hibrido') && item.isInterstate) {
      extraTax += item.value * 0.06 * ref.icmsIssFactor;
      note += '+DIFAL ';
    }

    if (buyerRegime === 'real') {
      const icmsRate = (item.customIcmsCredit !== '' && item.customIcmsCredit !== undefined)
        ? (parseFloat(item.customIcmsCredit) / 100)
        : (item.supplierRegime === 'simples' ? 0.025 : 0.12);
      const pisCofinsRate = item.supplierRegime === 'simples' ? 0 : 0.0925;
      const legacyCredit = item.value * ((icmsRate * ref.icmsIssFactor) + (pisCofinsRate * ref.pisCofinsFactor));
      const ivaCredit = (useReforma && item.supplierRegime !== 'simples') ? item.value * (ref.cbsRate + ref.ibsRate) : 0;
      credit = legacyCredit + ivaCredit;
      note += `Créd. ${((credit / (item.value || 1)) * 100).toFixed(1)}%`;
    } else if ((buyerRegime === 'hibrido' || useReforma) && item.supplierRegime !== 'simples') {
      credit = item.value * (ref.cbsRate + ref.ibsRate);
      note += `Créd. CBS/IBS ${((ref.cbsRate + ref.ibsRate) * 100).toFixed(1)}%`;
    }

    return { baseCost: item.value, credit, extraTax, netCost: Math.max(0, item.value + extraTax - credit), note: note.trim() };
  },
  calculatePricing(state, overrideYear = null) {
    const rawYear = overrideYear || state.reformaYear || 2026;
    const year = Math.min(2033, Math.max(2026, rawYear));
    const useRef = state.useReforma2026 || rawYear > 2026 || state.regime === 'hibrido';
    const ref = this.reformaTimeline[year] || this.reformaTimeline;

    let totalBaseCost = 0, totalCredits = 0, totalExtraTax = 0, totalNetCost = 0;
    let hasSimplesSupplierWarning = false;

    const processedItems = state.items.map(item => {
      const res = this.calculateItemRealCost(item, state.regime, year, useRef);
      totalBaseCost += res.baseCost; totalCredits += res.credit; totalExtraTax += res.extraTax; totalNetCost += res.netCost;
      if (state.regime === 'real' && item.supplierRegime === 'simples' && !item.isExempt) hasSimplesSupplierWarning = true;
      return { ...item, ...res };
    });

    let exitTaxRate = 0, externalIvaRate = useRef ? (ref.cbsRate + ref.ibsRate) : 0;
    let taxBreakdown = [], simplesMeta = null;

    if (state.regime === 'simples') {
      simplesMeta = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = simplesMeta.dasOnly;
      taxBreakdown.push({ label: `DAS (${simplesMeta.anexoAplicado.toUpperCase()} - Faixa ${simplesMeta.faixaNum})`, rate: simplesMeta.dasOnly });
      if (simplesMeta.cppExtraRate > 0) {
        exitTaxRate += simplesMeta.cppExtraRate;
        taxBreakdown.push({ label: 'CPP Patronal 20% (Anexo IV por fora)', rate: simplesMeta.cppExtraRate });
      }
    } else if (state.regime === 'hibrido') {
      simplesMeta = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = simplesMeta.dasOnly * 0.65;
      externalIvaRate = Math.max(0.085, ref.cbsRate + ref.ibsRate);
      taxBreakdown.push({ label: 'DAS Residual Simples', rate: exitTaxRate });
      taxBreakdown.push({ label: 'CBS + IBS Por Fora (Crédito B2B)', rate: externalIvaRate });
    } else if (state.regime === 'presumido') {
      const isServ = ['anexo3', 'anexo4', 'anexo5'].includes(state.anexo);
      const basePresuncao = isServ ? 0.32 : 0.08;
      const monthlyRev = (state.rbt12 || 360000) / 12;
      const presumedProfitMonth = monthlyRev * basePresuncao;
      const adicIrpjRate = presumedProfitMonth > 20000 ? (((presumedProfitMonth - 20000) * 0.10) / monthlyRev) : 0;
      const irpjCsll = (basePresuncao * 0.15) + (isServ ? 0.0288 : 0.0108) + adicIrpjRate;
      const pisCofins = 0.0365 * ref.pisCofinsFactor;
      const icmsIss = ((state.icmsIssRate || 12) / 100) * ref.icmsIssFactor;
      exitTaxRate = irpjCsll + pisCofins + icmsIss;
      taxBreakdown.push({ label: 'IRPJ (15% + Adic.) + CSLL (9%)', rate: irpjCsll });
      if (pisCofins > 0) taxBreakdown.push({ label: 'PIS/COFINS Cumulativo', rate: pisCofins });
      if (icmsIss > 0) taxBreakdown.push({ label: 'ICMS / ISS Saída', rate: icmsIss });
    } else if (state.regime === 'real') {
      const pisCofins = 0.0925 * ref.pisCofinsFactor;
      const icmsIss = ((state.icmsIssRate || 18) / 100) * ref.icmsIssFactor;
      const irpjCsll = (state.targetMargin / 100) * 0.24;
      exitTaxRate = pisCofins + icmsIss + irpjCsll;
      if (pisCofins > 0) taxBreakdown.push({ label: 'PIS/COFINS Não-Cumulativo', rate: pisCofins });
      if (icmsIss > 0) taxBreakdown.push({ label: 'ICMS / ISS Saída', rate: icmsIss });
      taxBreakdown.push({ label: 'IRPJ + CSLL s/ Lucro Real', rate: irpjCsll });
    }

    if (externalIvaRate > 0 && state.regime !== 'hibrido') {
      taxBreakdown.push({ label: `CBS + IBS Por Fora (${rawYear})`, rate: externalIvaRate });
    }

    const fixedExp = (state.fixedExpensePct || 0) / 100;
    const margin = (state.targetMargin || 0) / 100;

    const calcChannel = (channelFeePct, fixedFeeVal = 0) => {
      const divisor = 1 - (exitTaxRate + fixedExp + margin + channelFeePct);
      if (divisor <= 0.02) return { valid: false, price: 0, profit: -totalNetCost, taxVal: 0, markup: 0, divisor: 0 };
      const basePrice = (totalNetCost + fixedFeeVal) / divisor;
      const finalPrice = basePrice * (1 + externalIvaRate);
      const taxVal = (basePrice * exitTaxRate) + (basePrice * externalIvaRate);
      const profit = basePrice * margin;
      const markup = totalNetCost > 0 ? (finalPrice / totalNetCost) : 0;
      return { valid: true, price: finalPrice, basePrice, profit, taxVal, markup, divisor };
    };

    const channels = {
      loja: calcChannel((state.cardFeePct || 0) / 100, 0),
      site: calcChannel(((state.cardFeePct || 0) + 3.5) / 100, 0),
      marketplace: calcChannel((state.mktFeePct || 16) / 100, state.mktFixedFee || 6)
    };

    const base2026 = overrideYear ? null : this.calculatePricing(state, 2026);
    const frozenPrice = base2026 ? base2026.channels.loja.price : channels.loja.price;
    const frozenBase = frozenPrice / (1 + externalIvaRate);
    const noRepriceProfit = frozenBase * (1 - exitTaxRate - fixedExp - ((state.cardFeePct || 0) / 100)) - totalNetCost;

    return {
      processedItems, totalBaseCost, totalCredits, totalExtraTax, totalNetCost,
      exitTaxRate, externalIvaRate, taxBreakdown, channels, hasSimplesSupplierWarning,
      simplesMeta, year: rawYear, refLabel: ref.label, noRepriceProfit, frozenPrice
    };
  },
  simulateDateRange(state, startYear = 2026, startMonth = 1, endYear = 2027, endMonth = 12) {
    const y1 = parseInt(startYear) || 2026;
    const m1 = Math.min(12, Math.max(1, parseInt(startMonth) || 1));
    const y2 = Math.max(y1, parseInt(endYear) || y1);
    const m2 = y2 === y1 ? Math.max(m1, Math.min(12, parseInt(endMonth) || 12)) : Math.min(12, Math.max(1, parseInt(endMonth) || 12));

    const monthlyUnits = Math.max(1, state.monthlyVolume || 100);
    const annualGrowth = (state.annualGrowthPct || 15) / 100;
    const monthlyGrowth = Math.pow(1 + annualGrowth, 1 / 12) - 1;
    const seasonality = [0.85, 0.88, 0.95, 0.98, 1.02, 1.0, 0.96, 1.04, 1.05, 1.1, 1.25, 1.32];
    const monthsNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

    const series = [];
    const cacheByYear = {};
    let curY = y1, curM = m1, stepIdx = 0;

    while (curY < y2 || (curY === y2 && curM <= m2)) {
      if (!cacheByYear[curY]) {
        const yearDiff = curY - 2026;
        const adjRbt = Math.max(180000, state.rbt12 * Math.pow(1 + annualGrowth, yearDiff));
        cacheByYear[curY] = this.calculatePricing({ ...state, rbt12: adjRbt }, curY).channels.loja;
      }
      const unitCalc = cacheByYear[curY];
      const units = Math.round(monthlyUnits * Math.pow(1 + monthlyGrowth, stepIdx) * seasonality[curM - 1]);

      series.push({
        label: `${monthsNames[curM - 1]}/${String(curY).slice(-2)}`,
        year: curY,
        revenue: unitCalc.price * units,
        tax: unitCalc.taxVal * units,
        profit: unitCalc.profit * units
      });

      stepIdx++;
      curM++;
      if (curM > 12) { curM = 1; curY++; }
      if (stepIdx > 1200) break;
    }
    return series;
  },

  compareAllRegimes(state) {
    return ['simples', 'hibrido', 'presumido', 'real'].map(r => {
      const sim = this.calculatePricing({ ...state, regime: r });
      return { regime: r, price: sim.channels.loja.price, taxVal: sim.channels.loja.taxVal, valid: sim.channels.loja.valid };
    });
  },

  parseNFeXML(xmlText) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'text/xml');
    const crt = doc.querySelector('emit > CRT')?.textContent?.trim() || '3';
    const supplierRegime = (crt === '1' || crt === '2') ? 'simples' : 'real';
    const extracted = [];
    doc.querySelectorAll('det').forEach(det => {
      const name = det.querySelector('prod > xProd')?.textContent || 'Produto XML';
      const ncm = det.querySelector('prod > NCM')?.textContent || '';
      const vProd = parseFloat(det.querySelector('prod > vProd')?.textContent || '0');
      const vFrete = parseFloat(det.querySelector('prod > vFrete')?.textContent || '0');
      const vOutro = parseFloat(det.querySelector('prod > vOutro')?.textContent || '0');
      const vIPI = parseFloat(det.querySelector('imposto > IPI > IPITrib > vIPI')?.textContent || '0');
      const vST = parseFloat(det.querySelector('imposto > ICMS vICMSST')?.textContent || '0');
      const qCom = parseFloat(det.querySelector('prod > qCom')?.textContent || '1') || 1;
      extracted.push({
        id: Date.now() + Math.random(), name: name.substring(0, 30), ncm,
        value: Number(((vProd + vFrete + vOutro + vIPI + vST) / qCom).toFixed(2)),
        supplierRegime, customIcmsCredit: '', mvaPct: 0, isInterstate: false, isExempt: false
      });
    });
    return extracted;
  },

  parseCSVSheet(csvText) {
    const lines = csvText.split(/\r?\n/).filter(l => l.trim().length > 0);
    const extracted = [];
    lines.forEach((line, idx) => {
      const sep = line.includes(';') ? ';' : ',';
      const cols = line.split(sep).map(c => c.replace(/^"|"$/g, '').trim());
      if (cols.length < 2) return;
      const rawVal = cols.replace(/[R$\s.]/g, '').replace(',', '.');
      const numVal = parseFloat(rawVal);
      if (idx === 0 && isNaN(numVal)) return;
      if (!isNaN(numVal)) {
        const regStr = (cols || '').toLowerCase();
        const supplierRegime = regStr.includes('real') ? 'real' : (regStr.includes('presum') ? 'presumido' : 'simples');
        extracted.push({
          id: Date.now() + Math.random(),
          name: (cols || `Item CSV #${idx + 1}`).substring(0, 30),
          ncm: cols || '',
          value: Number(numVal.toFixed(2)),
          supplierRegime, customIcmsCredit: '',
          mvaPct: parseFloat((cols || '0').replace(',', '.')) || 0,
          isInterstate: false, isExempt: false
        });
      }
    });
    return extracted;
  }
};
