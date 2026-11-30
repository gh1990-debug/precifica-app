const ChartsUI = {
  // Gráfico de Rosca (Donut SVG Moderno)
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
      return `<circle r="${radius}" cx="50" cy="50" fill="transparent" stroke="${s.color}" stroke-width="13"
        stroke-dasharray="${dash} ${circumference}" stroke-dashoffset="${offset}" transform="rotate(-90 50 50)" />`;
    }).join('');

    const legend = slices.map(s => {
      const pct = ((Math.max(0, s.val) / total) * 100).toFixed(1);
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;margin-bottom:5px;">
          <span style="display:flex;align-items:center;gap:6px;font-weight:600;color:#334155;">
            <i style="width:9px;height:9px;border-radius:99px;background:${s.color};display:inline-block;"></i>${s.label}
          </span>
          <strong style="color:#0F172A;">${pct}%</strong>
        </div>`;
    }).join('');

    return `
      <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
        <div style="position:relative;width:118px;height:118px;shrink:0;">
          <svg viewBox="0 0 100 100" style="width:100%;height:100%;">${circles}</svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
            <strong style="font-size:12px;color:#0F172A;">${centerTitle}</strong>
            <span style="font-size:9px;color:#64748B;">${centerSub}</span>
          </div>
        </div>
        <div style="flex:1;min-width:140px;">${legend}</div>
      </div>`;
  },

  // Gráfico de Evolução 24 Meses (2026 vs 2027)
  render24MonthsChart(series) {
    const maxRev = Math.max(...series.map(s => s.revenue), 1);
    const bars = series.map((s) => {
      const revH = Math.max(6, Math.round((s.revenue / maxRev) * 110));
      const profH = Math.max(3, Math.round((Math.max(0, s.profit) / maxRev) * 110));
      const isY2 = s.year === 2027;
      return `
        <div style="flex:1;min-width:22px;display:flex;flex-direction:column;align-items:center;gap:3px;" title="${s.label}: Receita R$ ${s.revenue.toFixed(0)} | Lucro R$ ${s.profit.toFixed(0)}">
          <div style="width:100%;height:115px;display:flex;align-items:flex-end;justify-content:center;gap:2px;">
            <div style="width:45%;height:${revH}px;background:${isY2 ? '#334155' : '#94A3B8'};border-radius:4px 4px 0 0;"></div>
            <div style="width:45%;height:${profH}px;background:#D97706;border-radius:4px 4px 0 0;"></div>
          </div>
          <span style="font-size:8px;font-weight:700;color:#64748B;writing-mode:vertical-rl;transform:rotate(180deg);height:28px;">${s.label}</span>
        </div>`;
    }).join('');

    return `
      <div>
        <div style="display:flex;gap:14px;font-size:10px;font-weight:700;margin-bottom:10px;">
          <span style="color:#64748B;">■ Faturamento 2026</span>
          <span style="color:#1E293B;">■ Faturamento 2027</span>
          <span style="color:#D97706;">■ Lucro Líquido</span>
        </div>
        <div style="display:flex;align-items:flex-end;gap:4px;overflow-x:auto;padding-bottom:6px;border-bottom:1px solid #E2E8F0;">
          ${bars}
        </div>
      </div>`;
  },
  // Cabeçalho Timbrado com Logomarca do Escritório (Aparece na Impressão/PDF)
  renderOfficeLetterhead(office, client, tabTitle) {
    const logoHTML = office.logoDataUrl
      ? `<img src="${office.logoDataUrl}" style="height:48px;max-width:140px;object-fit:contain;" />`
      : `<div style="width:44px;height:44px;border-radius:10px;background:#0F172A;color:#FBBF24;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;">${(office.name || 'PR').slice(0, 2).toUpperCase()}</div>`;

    return `
      <div class="panel-box" style="border-left:4px solid #D97706;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          ${logoHTML}
          <div>
            <strong style="font-size:14px;color:#0F172A;display:block;">${office.name || 'Escritório Contábil'}</strong>
            <span style="font-size:11px;color:#64748B;">CRC: ${office.crc || 'Não informado'} • ${office.phone || ''}</span>
          </div>
        </div>
        <div style="text-align:right;">
          <span style="font-size:10px;font-weight:800;color:#B45309;text-transform:uppercase;">Parecer Técnico de Precificação</span>
          <strong style="font-size:13px;display:block;color:#0F172A;">Cliente: ${client.name}</strong>
          <span style="font-size:11px;color:#64748B;">CNPJ: ${client.cnpj || '00.000.000/0001-00'} • Estudo: ${tabTitle}</span>
        </div>
      </div>`;
  }
};
