const TaxEngine = {
  // Tabelas Base Simples Nacional (Alíquota Nominal e Parcela a Deduzir)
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

  // Calcula Alíquota Efetiva do Simples + Fator R Automático
  getSimplesEffectiveRate(rbt12, anexo, folha12 = 0) {
    let targetAnexo = anexo;
    let fatorR = rbt12 > 0 ? (folha12 / rbt12) : 0;
    if (anexo === 'anexo5' && fatorR >= 0.28) {
      targetAnexo = 'anexo3';
    }
    const faixas = this.simplesTables[targetAnexo] || this.simplesTables.anexo1;
    const f = faixas.find(x => rbt12 <= x.max) || faixas[faixas.length - 1];
    const efetiva = rbt12 > 0 ? ((rbt12 * f.aliq) - f.ded) / rbt12 : f.aliq;
    return { efetiva: Math.max(0, efetiva), anexoAplicado: targetAnexo, fatorR };
  },

  // Matriz Cruzada: Calcula Custo Real Líquido conforme Regime do Comprador vs Fornecedor
  calculateItemRealCost(item, buyerRegime, useReforma2026) {
    if (item.isExempt) {
      return { baseCost: item.value, credit: 0, extraTax: 0, netCost: item.value, note: 'Item Isento / Monofásico' };
    }
    let credit = 0;
    let extraTax = 0;
    let note = '';

    // Se compra interestadual por empresa do Simples, aplica DIFAL médio estimado (6%)
    if ((buyerRegime === 'simples' || buyerRegime === 'hibrido') && item.isInterstate) {
      extraTax = item.value * 0.06;
      note = '+6% DIFAL Interestadual';
    }

    // Se comprador é Lucro Real, recupera créditos conforme fornecedor
    if (buyerRegime === 'real') {
      if (item.supplierRegime === 'real' || item.supplierRegime === 'presumido') {
        credit = item.value * 0.2125; // PIS 1.65% + COFINS 7.6% + ICMS médio 12%
        note = 'Crédito Integral PIS/COFINS/ICMS';
      } else {
        credit = item.value * 0.025; // Crédito reduzido de Simples Nacional
        note = 'Alerta: Crédito reduzido (Fornecedor Simples)';
      }
    }

    // Transição 2026 / Simples Híbrido: crédito de CBS/IBS por fora
    if ((buyerRegime === 'hibrido' || useReforma2026) && item.supplierRegime !== 'simples') {
      credit += item.value * 0.01; // CBS 0.9% + IBS 0.1% teste 2026
      note += (note ? ' + ' : '') + 'Crédito CBS/IBS';
    }

    const netCost = Math.max(0, item.value + extraTax - credit);
    return { baseCost: item.value, credit, extraTax, netCost, note };
  },
  // Motor Principal de Precificação (Markup Divisor + Canais + Reforma 2026)
  calculatePricing(state) {
    let totalBaseCost = 0;
    let totalCredits = 0;
    let totalExtraTax = 0;
    let totalNetCost = 0;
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

    // Impostos na Saída (%)
    let exitTaxRate = 0;
    let taxBreakdown = [];
    let externalIvaRate = state.useReforma2026 ? 0.01 : 0; // 1% teste 2026 (0.9% CBS + 0.1% IBS)

    if (state.regime === 'simples') {
      const s = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = s.efetiva;
      taxBreakdown.push({ label: `DAS (${s.anexoAplicado.toUpperCase()})`, rate: exitTaxRate });
    } else if (state.regime === 'hibrido') {
      const s = this.getSimplesEffectiveRate(state.rbt12, state.anexo, state.folha12);
      exitTaxRate = s.efetiva * 0.65; // Abate parcela de ICMS/ISS/PIS/COFINS substituída
      externalIvaRate = 0.085; // Recolhimento CBS/IBS por fora para gerar crédito B2B
      taxBreakdown.push({ label: 'DAS Residual', rate: exitTaxRate });
      taxBreakdown.push({ label: 'CBS/IBS Por Fora (Crédito B2B)', rate: externalIvaRate });
    } else if (state.regime === 'presumido') {
      const irpjCsll = state.activityType === 'servico' ? 0.0768 : 0.0228;
      const pisCofins = 0.0365;
      const icmsIss = (state.icmsIssRate || 12) / 100;
      exitTaxRate = irpjCsll + pisCofins + icmsIss;
      taxBreakdown.push({ label: 'IRPJ + CSLL Presumido', rate: irpjCsll });
      taxBreakdown.push({ label: 'PIS/COFINS (3,65%)', rate: pisCofins });
      taxBreakdown.push({ label: 'ICMS / ISS', rate: icmsIss });
    } else if (state.regime === 'real') {
      const pisCofins = 0.0925;
      const icmsIss = (state.icmsIssRate || 18) / 100;
      const irpjCsllSobreLucro = (state.targetMargin / 100) * 0.24; // 15% IRPJ + 9% CSLL sobre lucro
      exitTaxRate = pisCofins + icmsIss + irpjCsllSobreLucro;
      taxBreakdown.push({ label: 'PIS/COFINS Não-Cumulativo (9,25%)', rate: pisCofins });
      taxBreakdown.push({ label: 'ICMS / ISS Saída', rate: icmsIss });
      taxBreakdown.push({ label: 'IRPJ/CSLL Estimado s/ Lucro', rate: irpjCsllSobreLucro });
    }

    const fixedExp = (state.fixedExpensePct || 0) / 100;
    const margin = (state.targetMargin || 0) / 100;

    // Função interna de Markup por Canal
    const calcChannel = (channelFeePct, fixedFeeVal = 0) => {
      const divisor = 1 - (exitTaxRate + fixedExp + margin + channelFeePct);
      if (divisor <= 0.02) {
        return { valid: false, price: 0, profit: -totalNetCost, taxVal: 0 };
      }
      const basePrice = (totalNetCost + fixedFeeVal) / divisor;
      const finalPrice = basePrice * (1 + externalIvaRate); // CBS/IBS calculado por fora
      const taxVal = (basePrice * exitTaxRate) + (basePrice * externalIvaRate);
      const profit = basePrice * margin;
      return { valid: true, price: finalPrice, profit, taxVal };
    };

    const channels = {
      loja: calcChannel((state.cardFeePct || 0) / 100, 0),
      site: calcChannel(((state.cardFeePct || 0) + 3.5) / 100, 0),
      marketplace: calcChannel((state.mktFeePct || 16) / 100, state.mktFixedFee || 6)
    };

    return {
      processedItems,
      totalBaseCost,
      totalCredits,
      totalExtraTax,
      totalNetCost,
      exitTaxRate,
      externalIvaRate,
      taxBreakdown,
      channels,
      hasSimplesSupplierWarning
    };
  },

  // Leitor Automático de XML de NF-e (Client-Side)
  parseNFeXML(xmlText) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'text/xml');
    const crtNode = doc.querySelector('emit > CRT');
    const crt = crtNode ? crtNode.textContent.trim() : '3';
    const supplierRegime = (crt === '1' || crt === '2') ? 'simples' : 'real';

    const detNodes = doc.querySelectorAll('det');
    const extracted = [];
    detNodes.forEach(det => {
      const name = det.querySelector('prod > xProd')?.textContent || 'Produto XML';
      const vProd = parseFloat(det.querySelector('prod > vProd')?.textContent || '0');
      const vFrete = parseFloat(det.querySelector('prod > vFrete')?.textContent || '0');
      const vOutro = parseFloat(det.querySelector('prod > vOutro')?.textContent || '0');
      const vIPI = parseFloat(det.querySelector('imposto > IPI > IPITrib > vIPI')?.textContent || '0');
      const vST = parseFloat(det.querySelector('imposto > ICMS vICMSST')?.textContent || '0');
      const qCom = parseFloat(det.querySelector('prod > qCom')?.textContent || '1') || 1;

      const unitTotalCost = (vProd + vFrete + vOutro + vIPI + vST) / qCom;
      extracted.push({
        id: Date.now() + Math.random(),
        name: name.substring(0, 32),
        value: Number(unitTotalCost.toFixed(2)),
        supplierRegime,
        isInterstate: false,
        isExempt: false
      });
    });
    return extracted;
  }
};
