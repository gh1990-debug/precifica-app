const TaxEngine = {
  simplesTables: {
    anexo1: [
      { max: 180000, aliq: 0.04, ded: 0 },
      { max: 360000, aliq: 0.073, ded: 5940 },
      { max: 720000, aliq: 0.095, ded: 13860 },
      { max: 1800000, aliq: 0.107, ded: 22500 },
      { max: 3600000, aliq: 0.143, ded: 87300 },
      { max: 4800000, aliq: 0.19, ded: 378000 }
    ],
    anexo2: [
      { max: 180000, aliq: 0.045, ded: 0 },
      { max: 360000, aliq: 0.078, ded: 5940 },
      { max: 720000, aliq: 0.10, ded: 13860 },
      { max: 1800000, aliq: 0.112, ded: 22500 },
      { max: 3600000, aliq: 0.147, ded: 85500 },
      { max: 4800000, aliq: 0.30, ded: 720000 }
    ],
    anexo3: [
      { max: 180000, aliq: 0.06, ded: 0 },
      { max: 360000, aliq: 0.112, ded: 9360 },
      { max: 720000, aliq: 0.135, ded: 17640 },
      { max: 1800000, aliq: 0.16, ded: 35640 },
      { max: 3600000, aliq: 0.21, ded: 125640 },
      { max: 4800000, aliq: 0.33, ded: 648000 }
    ],
    anexo5: [
      { max: 180000, aliq: 0.155, ded: 0 },
      { max: 360000, aliq: 0.18, ded: 4500 },
      { max: 720000, aliq: 0.195, ded: 9900 },
      { max: 1800000, aliq: 0.205, ded: 17100 },
      { max: 3600000, aliq: 0.23, ded: 62100 },
      { max: 4800000, aliq: 0.305, ded: 540000 }
    ]
  },

  getSimplesEffectiveRate(rbt12, anexo, folha12 = 0) {
    let targetAnexo = anexo;
    let fatorR = rbt12 > 0 ? (folha12 / rbt12) : 0;
    if (anexo === 'anexo5' && fatorR >= 0.28) targetAnexo = 'anexo3';
    const faixas = this.simplesTables[targetAnexo] || this.simplesTables.anexo1;
    const f = faixas.find(x => rbt12 <= x.max) || faixas[faixas.length - 1];
    const efetiva = rbt12 > 0 ? ((rbt12 * f.aliq) - f.ded) / rbt12 : f.aliq;
    return { efetiva: Math.max(0, efetiva), anexoAplicado: targetAnexo, fatorR };
  },

  calculateItemRealCost(item, buyerRegime, useReforma2026) {
    if (item.isExempt) {
      return { baseCost: item.value, credit: 0, extraTax: 0, netCost: item.value, note: 'Isento / Monofásico (Alíquota Zero)' };
    }
    let credit = 0;
    let extraTax = 0;
    let note = '';

    // MVA / Substituição Tributária na Entrada (se informada pelo contador)
    if (item.mvaPct > 0) {
      const stVal = item.value * (item.mvaPct / 100) * 0.18;
      extraTax += stVal;
      note += `+ICMS-ST (MVA ${item.mvaPct}%) `;
    }

    // DIFAL Interestadual
    if ((buyerRegime === 'simples' || buyerRegime === 'hibrido') && item.isInterstate) {
      extraTax += item.value * 0.06;
      note += '+6% DIFAL ';
    }

    // Créditos no Lucro Real (usa alíquota manual do contador se definida, ou padrão)
    if (buyerRegime === 'real') {
      const icmsCredRate = (item.customIcmsCredit !== undefined && item.customIcmsCredit !== null && item.customIcmsCredit !== '')
        ? (parseFloat(item.customIcmsCredit) / 100)
        : (item.supplierRegime === 'simples' ? 0.025 : 0.12);
      const pisCofinsCred = item.supplierRegime === 'simples' ? 0 : 0.0925;
      credit = item.value * (icmsCredRate + pisCofinsCred);
      note += `Crédito ${( (icmsCredRate + pisCofinsCred) * 100 ).toFixed(2)}%`;
    }

    // Transição 2026 / Simples Híbrido
    if ((buyerRegime === 'hibrido' || useReforma2026) && item.supplierRegime !== 'simples') {
      credit += item.value * 0.01;
      note += ' +1% CBS/IBS';
    }

    const netCost = Math.max(0, item.value + extraTax - credit);
    return { baseCost: item.value, credit, extraTax, netCost, note: note.trim() };
  },
  calculatePricing(state) {
    let totalBaseCost = 0, totalCredits = 0, totalExtraTax = 0, totalNetCost = 0;
    let hasSimplesSupplierWarning = false;

    const processedItems = state.items.map(item => {
      const res = this.calculateItemRealCost(item, state.regime, state.useReforma2026);
      totalBaseCost += res.baseCost;
      totalCredits += res.credit;
      totalExtraTax += res.extraTax;
      totalNetCost += res.netCost;
      if (state.regime === 'real' && item.supplierRegime === 'simples' && !item.isExempt) {
        hasSimplesSupplierWarning = true;
      }
      return { ...item, ...res };
    });

    let exitTaxRate = 0;
    let taxBreakdown = [];
    let externalIvaRate = state.useReforma2026 ? 0.01 : 0;

    if (state.regime === 'simples') {
      const s = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = s.efetiva;
      taxBreakdown.push({ label: `DAS (${s.anexoAplicado.toUpperCase()})`, rate: exitTaxRate });
    } else if (state.regime === 'hibrido') {
      const s = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = s.efetiva * 0.65;
      externalIvaRate = 0.085;
      taxBreakdown.push({ label: 'DAS Residual', rate: exitTaxRate });
      taxBreakdown.push({ label: 'CBS/IBS Por Fora (Crédito B2B)', rate: externalIvaRate });
    } else if (state.regime === 'presumido') {
      const irpjCsll = state.anexo === 'anexo3' || state.anexo === 'anexo5' ? 0.0768 : 0.0228;
      const pisCofins = 0.0365;
      const icmsIss = (state.icmsIssRate || 12) / 100;
      exitTaxRate = irpjCsll + pisCofins + icmsIss;
      taxBreakdown.push({ label: 'IRPJ (15%) + CSLL (9%) Presumido', rate: irpjCsll });
      taxBreakdown.push({ label: 'PIS (0,65%) + COFINS (3,00%)', rate: pisCofins });
      taxBreakdown.push({ label: 'ICMS / ISS Saída', rate: icmsIss });
    } else if (state.regime === 'real') {
      const pisCofins = 0.0925;
      const icmsIss = (state.icmsIssRate || 18) / 100;
      const irpjCsllSobreLucro = (state.targetMargin / 100) * 0.24;
      exitTaxRate = pisCofins + icmsIss + irpjCsllSobreLucro;
      taxBreakdown.push({ label: 'PIS (1,65%) + COFINS (7,60%)', rate: pisCofins });
      taxBreakdown.push({ label: 'ICMS / ISS Saída', rate: icmsIss });
      taxBreakdown.push({ label: 'IRPJ + CSLL s/ Lucro Real', rate: irpjCsllSobreLucro });
    }

    const fixedExp = (state.fixedExpensePct || 0) / 100;
    const margin = (state.targetMargin || 0) / 100;

    const calcChannel = (channelFeePct, fixedFeeVal = 0) => {
      const divisor = 1 - (exitTaxRate + fixedExp + margin + channelFeePct);
      if (divisor <= 0.02) return { valid: false, price: 0, profit: -totalNetCost, taxVal: 0, markup: 0 };
      const basePrice = (totalNetCost + fixedFeeVal) / divisor;
      const finalPrice = basePrice * (1 + externalIvaRate);
      const taxVal = (basePrice * exitTaxRate) + (basePrice * externalIvaRate);
      const profit = basePrice * margin;
      const markup = totalNetCost > 0 ? (finalPrice / totalNetCost) : 0;
      return { valid: true, price: finalPrice, profit, taxVal, markup };
    };

    const channels = {
      loja: calcChannel((state.cardFeePct || 0) / 100, 0),
      site: calcChannel(((state.cardFeePct || 0) + 3.5) / 100, 0),
      marketplace: calcChannel((state.mktFeePct || 16) / 100, state.mktFixedFee || 6)
    };

    return {
      processedItems, totalBaseCost, totalCredits, totalExtraTax, totalNetCost,
      exitTaxRate, externalIvaRate, taxBreakdown, channels, hasSimplesSupplierWarning
    };
  },

  // Batalha dos 4 Regimes (Simula o mesmo cenário nos 4 regimes simultaneamente)
  compareAllRegimes(state) {
    const regimes = ['simples', 'hibrido', 'presumido', 'real'];
    return regimes.map(r => {
      const sim = this.calculatePricing({ ...state, regime: r });
      return {
        regime: r,
        price: sim.channels.loja.price,
        taxVal: sim.channels.loja.taxVal,
        netCost: sim.totalNetCost,
        valid: sim.channels.loja.valid
      };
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
        id: Date.now() + Math.random(),
        name: name.substring(0, 30),
        ncm,
        value: Number(((vProd + vFrete + vOutro + vIPI + vST) / qCom).toFixed(2)),
        supplierRegime,
        customIcmsCredit: '',
        mvaPct: 0,
        isInterstate: false,
        isExempt: false
      });
    });
    return extracted;
  }
};
