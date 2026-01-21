/**
 * OM Film Pro - PDF Motoru
 * Verileri HTML şablonuna işler ve yazdırmaya hazırlar.
 */
const OM_PDF = {
    formatMoney(amount) {
        const num = parseFloat(amount) || 0;
        return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(',', '.');
    },

    render(containerId, data, config) {
        const root = document.getElementById(containerId);
        if (!root) return;

        // 1. Şablonu Kopyala
        const tpl = document.getElementById('tpl-page');
        if (!tpl) return;
        const page = tpl.content.cloneNode(true).querySelector('.a4-page');

        // 2. Metin Alanlarını Doldur
        const setText = (cls, val) => {
            const el = page.querySelector(cls);
            if (el) el.textContent = val || '';
        };

        setText('.d-client', config.client);
        setText('.d-date', config.date);
        setText('.d-footer', config.footer);
        
        // Müşteri İletişim & Logo
        const addrEl = page.querySelector('.pdf-client-address');
        if (addrEl) addrEl.textContent = config.clientContact || '';

        const logoEl = page.querySelector('.pdf-client-logo');
        if (logoEl) {
            if (config.clientLogo) {
                logoEl.src = config.clientLogo;
                logoEl.style.display = 'block';
            } else {
                logoEl.style.display = 'none';
            }
        }

        // 3. İçerik Alanını Hazırla
        const content = page.querySelector('.page-content');
        
        // Başlık
        content.innerHTML += `<div class="pdf-title-section"><h1 class="pdf-title">${data.title || 'PROJE TEKLİFİ'}</h1></div>`;

        // Tablo
        const showExtra = config.extraColEnabled;
        const h = config.colHeaders || { service: 'Hizmet', extra: 'Süre', count: 'Miktar', total: 'Tutar' };

        let tableHtml = `
            <table class="print-table">
                <thead>
                    <tr>
                        <th style="width:${showExtra ? '45%' : '55%'}">${h.service}</th>
                        ${showExtra ? `<th style="width:15%">${h.extra}</th>` : ''}
                        <th style="width:15%" class="text-center">${h.count}</th>
                        <th style="width:${showExtra ? '25%' : '30%'}" class="text-right">${h.total}</th>
                    </tr>
                </thead>
                <tbody>
        `;

        let subTotal = 0;
        data.services.forEach(svc => {
            const price = parseFloat(String(svc.price).replace(/[^\d.-]/g, '')) || 0;
            const count = parseFloat(String(svc.count).replace(',', '.')) || 1;
            const lineTotal = price * count;
            subTotal += lineTotal;

            if (svc.name || svc.price) {
                tableHtml += `
                    <tr>
                        <td>
                            <div class="svc-name">${svc.name}</div>
                            ${svc.desc ? `<div class="svc-desc">${svc.desc}</div>` : ''}
                        </td>
                        ${showExtra ? `<td class="extra-cell">${svc.extra || ''}</td>` : ''}
                        <td class="count-cell">${svc.count}</td>
                        <td class="price-cell">${this.formatMoney(lineTotal)} ₺</td>
                    </tr>
                `;
            }
        });
        tableHtml += '</tbody></table>';
        content.innerHTML += tableHtml;

        // Hesaplamalar ve Özet
        const taxRate = config.taxEnabled ? (parseInt(config.taxRate) || 0) : 0;
        const taxAmount = subTotal * (taxRate / 100);
        const grandTotal = subTotal + taxAmount;

        let summaryHtml = '<div class="summary-section"><div class="summary-box"><table class="summary-table">';
        if (config.taxEnabled && taxRate > 0) {
            summaryHtml += `
                <tr class="subtotal-row"><td class="label">Ara Toplam</td><td class="value">${this.formatMoney(subTotal)} ₺</td></tr>
                <tr class="tax-row"><td class="label">KDV (%${taxRate})</td><td class="value">${this.formatMoney(taxAmount)} ₺</td></tr>
            `;
        }
        summaryHtml += `<tr class="total-row"><td class="label">TOPLAM</td><td class="value">${this.formatMoney(grandTotal)} ₺</td></tr></table></div></div>`;
        content.innerHTML += summaryHtml;

        // Notlar ve Yasal
        if (config.showNote && config.note) {
            content.innerHTML += `<div class="extra-info-box"><div class="extra-info-title">Ek Bilgiler</div><div class="extra-info-text">${config.note}</div></div>`;
        }
        if (config.legal) {
            content.innerHTML += `<div class="legal-section"><div class="legal-text">${config.legal}</div></div>`;
        }

        // Render
        root.innerHTML = '';
        root.appendChild(page);
    },

    print() {
        window.print();
    }
};