/**
 * OM Film Pro - Main Controller (Unified Version)
 * Tüm sistem (API, UI, PDF, Editor) tek dosyada birleştirildi.
 */

// =============================================
// 1. YAPILANDIRMA VE STATE
// =============================================
const APP_CONFIG = {
    AI_MODEL: 'gemini-1.5-flash',
    DEFAULT_TAX_RATE: 20,
    DEFAULT_LEGAL: 'Bu teklif 15 gün süreyle geçerlidir. Ödeme koşulları: %50 ön ödeme, %50 teslimatta.',
    DEFAULT_FOOTER: 'omfilm.com.tr | info@omfilm.com.tr | Fenerbahçe Mh. İğrip Sk. No: 13 Kadıköy/İSTANBUL',
    DEBOUNCE_DELAY: 200,
    MAX_LOGO_SIZE: 500 * 1024 // 500KB
};

const APP_STATE = {
    proposals: [],
    clients: [],
    settings: {},

    setData(type, data) {
        if (type === 'proposals') this.proposals = data || [];
        if (type === 'clients') this.clients = data || [];
        if (type === 'settings') this.settings = data || {};
    },

    getProposal(id) { return this.proposals.find(p => p.id === id); },
    getClient(id) { return this.clients.find(c => c.id === id); },
    getClientByName(name) { return this.clients.find(c => c.name?.toLowerCase() === name?.toLowerCase()); }
};

// =============================================
// 2. YARDIMCI ARAÇLAR (UTILS)
// =============================================
const Utils = {
    debounce(func, wait) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    },
    formatMoney(amount) {
        const num = parseFloat(amount) || 0;
        return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(',', '.');
    },
    parseMoney(str) {
        if (typeof str === 'number') return str;
        if (!str) return 0;
        return parseFloat(String(str).replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
    },
    async compressImage(file, maxWidth = 400, quality = 0.8) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }
};

// =============================================
// 3. UI KÜTÜPHANESİ (Toast & Modal)
// =============================================
const OM_UI = {
    toastTimeout: null,

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        if (!toast) return;
        const msgEl = toast.querySelector('.toast-message');
        if (msgEl) msgEl.textContent = message;
        toast.className = `toast show ${type}`;
        if (this.toastTimeout) clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => toast.classList.remove('show'), 3500);
    },

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            const input = modal.querySelector('input, textarea');
            if (input) setTimeout(() => input.focus(), 100);
        }
    },

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.remove('active');
    },

    showConfirm(title, desc, onConfirm) {
        const modal = document.getElementById('confirmModal');
        document.getElementById('confirmModalTitle').textContent = title;
        document.getElementById('confirmModalDesc').textContent = desc;
        const confirmBtn = modal.querySelector('.btn-danger');
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
        newBtn.onclick = () => { onConfirm(); this.closeModal('confirmModal'); };
        this.openModal('confirmModal');
    },

    getEmptyStateHTML(type) {
        // ... (İkonlar aynı kalacak, yer kaplamaması için kısalttım)
        const titles = { search: 'Sonuç Yok', proposal: 'Henüz Teklif Yok', client: 'Müşteri Yok' };
        const descs = { search: 'Arama kriterine uygun kayıt bulunamadı.', proposal: 'Yeni teklif oluşturun.', client: 'Müşteri ekleyin.' };
        const btns = { search: 'Temizle', proposal: '+ Yeni Teklif', client: '+ Müşteri Ekle' };
        const acts = { search: 'dash.render("")', proposal: 'editor.newProposal()', client: 'clients.openModal()' };
        
        return `<div class="empty-state"><div class="empty-state-title">${titles[type]}</div><div class="empty-state-desc">${descs[type]}</div><button class="empty-state-btn" onclick="${acts[type]}">${btns[type]}</button></div>`;
    }
};

// =============================================
// 4. API SERVİSİ
// =============================================
const OM_API = {
    async request(endpoint, method = 'GET', data = null) {
        const options = { method, headers: { 'Content-Type': 'application/json' } };
        if (data) options.body = JSON.stringify(data);
        try {
            const res = await fetch(`api/${endpoint}`, options);
            if (res.status === 401) { window.location.href = 'login.php'; return null; }
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return await res.json();
        } catch (e) {
            console.error('API Error:', e);
            OM_UI.showToast('Bağlantı Hatası', 'error');
            throw e;
        }
    },
    async getAllData() { return this.request('get_data.php'); },
    async saveProposal(p) { return this.request('save_proposal.php?type=proposal', 'POST', p); },
    async deleteProposal(id) { return this.request('delete_item.php', 'POST', { type: 'proposal', id }); },
    async saveClient(c) { return this.request('save_proposal.php?type=client', 'POST', c); },
    async deleteClient(id) { return this.request('delete_item.php', 'POST', { type: 'client', id }); }
};

// =============================================
// 5. PDF MOTORU (Düzeltilmiş)
// =============================================
const OM_PDF = {
    render(containerId, data, config) {
        const root = document.getElementById(containerId);
        if (!root) return;

        // HTML Template yerine güvenli DOM oluşturma
        // Şablonu (tpl-page) bul, yoksa oluştur
        let tpl = document.getElementById('tpl-page');
        let page;
        
        if (tpl && tpl.content) {
            page = tpl.content.cloneNode(true).querySelector('.a4-page');
        } else {
            // Template yoksa elle oluştur (Güvenlik Önlemi)
            const div = document.createElement('div');
            div.innerHTML = `<div class="a4-page"><div class="page-inner"><header class="pdf-header"><div class="pdf-brand"><img src="https://www.mehame.com/wp-content/uploads/2026/01/omfilm-yeni-logo-big.png" class="pdf-logo"></div><div class="pdf-client-section"><img class="pdf-client-logo"><div class="pdf-client-name"><span class="d-client"></span></div><div class="pdf-client-address"></div><div class="pdf-date"><span class="d-date"></span></div></div></header><div class="page-content"></div><footer class="page-footer"><div class="footer-left"><span class="footer-company">OM Film</span><span class="d-footer"></span></div><div class="footer-right"><span class="page-num"></span></div></footer></div></div>`;
            page = div.querySelector('.a4-page');
        }

        // Metinleri Doldur
        const setText = (sel, txt) => { const el = page.querySelector(sel); if(el) el.textContent = txt || ''; };
        setText('.d-client', config.client);
        setText('.d-date', config.date);
        setText('.d-footer', config.footer);
        setText('.pdf-client-address', config.clientContact);

        // Logo
        const logoEl = page.querySelector('.pdf-client-logo');
        if (logoEl) {
            logoEl.src = config.clientLogo || '';
            logoEl.style.display = config.clientLogo ? 'block' : 'none';
        }

        // İçerik Alanı
        const content = page.querySelector('.page-content');
        
        // Başlık
        content.innerHTML += `<div class="pdf-title-section"><h1 class="pdf-title">${data.title || 'TEKLİF'}</h1></div>`;

        // Tablo
        const showExtra = config.extraColEnabled;
        const h = config.colHeaders || { service: 'Hizmet', extra: 'Süre', count: 'Miktar', total: 'Tutar' };
        
        let subTotal = 0;
        let tableHtml = `<table class="print-table"><thead><tr>
            <th style="width:${showExtra ? '45%' : '55%'}">${h.service}</th>
            ${showExtra ? `<th style="width:15%">${h.extra}</th>` : ''}
            <th style="width:15%" class="text-center">${h.count}</th>
            <th style="width:${showExtra ? '25%' : '30%'}" class="text-right">${h.total}</th>
        </tr></thead><tbody>`;

        data.services.forEach(svc => {
            if (!svc.name && !svc.price) return;
            const price = Utils.parseMoney(svc.price);
            const count = parseFloat(String(svc.count).replace(',', '.')) || 1;
            const lineTotal = price * count;
            subTotal += lineTotal;

            tableHtml += `<tr>
                <td><div class="svc-name">${svc.name}</div>${svc.desc ? `<div class="svc-desc">${svc.desc}</div>` : ''}</td>
                ${showExtra ? `<td class="extra-cell">${svc.extra || ''}</td>` : ''}
                <td class="count-cell">${svc.count}</td>
                <td class="price-cell">${Utils.formatMoney(lineTotal)} ₺</td>
            </tr>`;
        });
        tableHtml += '</tbody></table>';
        content.innerHTML += tableHtml;

        // Toplamlar
        const taxRate = config.taxEnabled ? (parseInt(config.taxRate) || 0) : 0;
        const taxAmount = subTotal * (taxRate / 100);
        const grandTotal = subTotal + taxAmount;

        let sumHtml = `<div class="summary-section"><div class="summary-box"><table class="summary-table">`;
        if (config.taxEnabled) {
            sumHtml += `<tr class="subtotal-row"><td class="label">Ara Toplam</td><td class="value">${Utils.formatMoney(subTotal)} ₺</td></tr>`;
            sumHtml += `<tr class="tax-row"><td class="label">KDV (%${taxRate})</td><td class="value">${Utils.formatMoney(taxAmount)} ₺</td></tr>`;
        }
        sumHtml += `<tr class="total-row"><td class="label">TOPLAM</td><td class="value">${Utils.formatMoney(grandTotal)} ₺</td></tr></table></div></div>`;
        content.innerHTML += sumHtml;

        // Notlar
        if (config.showNote && config.note) content.innerHTML += `<div class="extra-info-box"><div class="extra-info-title">Notlar</div><div class="extra-info-text">${config.note}</div></div>`;
        if (config.legal) content.innerHTML += `<div class="legal-section"><div class="legal-text">${config.legal}</div></div>`;

        // Render Et
        root.innerHTML = '';
        root.appendChild(page);
    }
};

// =============================================
// 6. DASHBOARD VE MÜŞTERİLER
// =============================================
const Dashboard = {
    async init() {
        try {
            const data = await OM_API.getAllData();
            APP_STATE.setData('proposals', data.proposals);
            APP_STATE.setData('clients', data.clients);
            this.render();
            Clients.render();
        } catch (e) { OM_UI.showToast('Veri hatası', 'error'); }
    },

    render(filter = '') {
        const grid = document.getElementById('proposalGrid');
        if (!grid) return;
        const list = APP_STATE.proposals.filter(p => 
            (p.client+p.title).toLowerCase().includes(filter.toLowerCase())
        ).sort((a,b) => (b.updatedAt||0) - (a.updatedAt||0));

        if (!list.length) { grid.innerHTML = OM_UI.getEmptyStateHTML('proposal'); return; }

        grid.innerHTML = list.map(p => {
            let t = 0;
            (p.services||[]).forEach(s => t += Utils.parseMoney(s.price) * (parseFloat(String(s.count).replace(',','.'))||1));
            if (p.taxEnabled!==false) t += t * ((p.taxRate||20)/100);
            return `<article class="prop-card" onclick="editor.loadProposal('${p.id}')">
                <div class="pc-head"><span class="pc-date">${p.date}</span><div class="pc-actions"><button class="pc-menu" onclick="event.stopPropagation();dash.duplicate('${p.id}')">📋</button><button class="pc-menu" onclick="event.stopPropagation();dash.delete('${p.id}')">🗑️</button></div></div>
                <h3 class="pc-title">${p.title}</h3><div class="pc-client">${p.client}</div>
                <div class="pc-footer"><span class="pc-price">${Utils.formatMoney(t)} ₺</span></div>
            </article>`;
        }).join('');
    },
    
    delete(id) { OM_UI.showConfirm('Sil?', 'Emin misiniz?', async () => { await OM_API.deleteProposal(id); APP_STATE.proposals = APP_STATE.proposals.filter(p => p.id !== id); this.render(); }); },
    async duplicate(id) { const p = APP_STATE.getProposal(id); if(!p) return; const c = {...p, id: Date.now().toString(), title: p.title+' (Kopya)', updatedAt: Date.now()}; await OM_API.saveProposal(c); APP_STATE.proposals.unshift(c); this.render(); }
};

const Clients = {
    render() {
        const grid = document.getElementById('clientsGrid');
        if (!grid) return;
        if (!APP_STATE.clients.length) { grid.innerHTML = OM_UI.getEmptyStateHTML('client'); return; }
        grid.innerHTML = APP_STATE.clients.map(c => `
            <article class="client-card" onclick="clients.openModal('${c.id}')">
                <div class="client-header"><div class="client-avatar">${c.logo?`<img src="${c.logo}">`:c.name[0]}</div></div>
                <div class="client-name">${c.name}</div>
            </article>
        `).join('');
    },
    openModal(id) {
        const c = id ? APP_STATE.getClient(id) : {};
        document.getElementById('clName').value = c.name||'';
        document.getElementById('clContact').value = c.contact||'';
        document.getElementById('btnSaveClient').dataset.id = id||'';
        OM_UI.openModal('clientModal');
    },
    async save() {
        const id = document.getElementById('btnSaveClient').dataset.id || Date.now().toString();
        const c = { id, name: document.getElementById('clName').value, contact: document.getElementById('clContact').value, updatedAt: Date.now() };
        await OM_API.saveClient(c);
        const idx = APP_STATE.clients.findIndex(x=>x.id===id);
        if(idx>-1) APP_STATE.clients[idx]=c; else APP_STATE.clients.push(c);
        this.render(); OM_UI.closeModal('clientModal');
    }
};

// =============================================
// 7. EDİTÖR
// =============================================
const Editor = {
    data: {},
    init() { this.debouncedRender = Utils.debounce(() => this.render(), 200); },
    
    newProposal() {
        this.data = { id: Date.now().toString(), client: '', title: '', date: new Date().toLocaleDateString('tr-TR'), services: [{name:'', price:'', count:'1'}], taxEnabled: true, taxRate: 20, legal: APP_CONFIG.DEFAULT_LEGAL, footer: APP_CONFIG.DEFAULT_FOOTER };
        this.fill(); window.switchView('editor');
    },
    loadProposal(id) {
        const p = APP_STATE.getProposal(id);
        if(!p) return;
        this.data = JSON.parse(JSON.stringify(p));
        this.fill(); window.switchView('editor');
    },
    fill() {
        const set = (id, v) => { const el = document.getElementById(id); if(el) el.value=v||''; };
        set('inClient', this.data.client); set('inTitle', this.data.title); set('inDate', this.data.date);
        set('inLegal', this.data.legal); set('inFooter', this.data.footer); set('inNote', this.data.note);
        document.getElementById('inTaxEnabled').checked = this.data.taxEnabled;
        this.renderSvc(); this.render();
    },
    renderSvc() {
        document.getElementById('svcList').innerHTML = this.data.services.map((s,i) => `
            <div class="svc-item">
                <input class="svc-name-input" value="${s.name}" placeholder="Hizmet" oninput="editor.updSvc(${i},'name',this.value)">
                <textarea placeholder="Açıklama" oninput="editor.updSvc(${i},'desc',this.value)">${s.desc||''}</textarea>
                <div class="svc-details">
                    <input value="${s.count||1}" placeholder="Miktar" oninput="editor.updSvc(${i},'count',this.value)">
                    <input value="${s.price||''}" placeholder="Fiyat" oninput="editor.updSvc(${i},'price',this.value)">
                    <button class="icon-btn del-btn" onclick="editor.delSvc(${i})">Sil</button>
                </div>
            </div>
        `).join('');
    },
    updSvc(i,k,v) { this.data.services[i][k]=v; this.debouncedRender(); },
    addSvc() { this.data.services.push({name:'',price:'',count:'1'}); this.renderSvc(); this.render(); },
    delSvc(i) { this.data.services.splice(i,1); this.renderSvc(); this.render(); },
    
    async save() {
        // Formdan güncel verileri al
        this.data.title = document.getElementById('inTitle').value;
        this.data.client = document.getElementById('inClient').value;
        this.data.date = document.getElementById('inDate').value;
        this.data.taxEnabled = document.getElementById('inTaxEnabled').checked;
        
        await OM_API.saveProposal(this.data);
        const d = await OM_API.getAllData();
        APP_STATE.setData('proposals', d.proposals);
        Dashboard.render();
        OM_UI.showToast('Kaydedildi', 'success');
    },
    print() {
        this.render();
        setTimeout(() => window.print(), 250);
    },
    render() {
        OM_PDF.render('previewRoot', this.data, this.data);
    }
};

// =============================================
// 8. BAĞLANTILAR (KÖPRÜLER)
// =============================================
// Eski HTML onclick eventlerinin çalışması için
window.editor = Editor;
window.dash = Dashboard;
window.clients = Clients;
window.ai = { 
    openModal: () => OM_UI.openModal('aiModal'), 
    closeModal: () => OM_UI.closeModal('aiModal'),
    generateDraft: async () => {
        OM_UI.showToast('AI henüz yapılandırılmadı', 'warning');
        // Gemini entegrasyonu buraya eklenebilir
        OM_UI.closeModal('aiModal');
    }
};
window.settings = { open: () => OM_UI.openModal('settingsModal'), save: () => OM_UI.closeModal('settingsModal') };

window.switchView = (view) => {
    document.querySelectorAll('.main-content > div').forEach(d => d.classList.remove('active'));
    document.getElementById(`view-${view}`).classList.add('active');
    if(view === 'dashboard') Dashboard.render();
    if(view === 'editor') Editor.render();
};

window.newProposal = () => Editor.newProposal();
window.loadProposal = (id) => Editor.loadProposal(id);

// BAŞLAT
document.addEventListener('DOMContentLoaded', () => {
    Editor.init();
    Dashboard.init();
    
    // Editör input dinleyicileri
    document.getElementById('inTitle').addEventListener('input', (e) => { Editor.data.title = e.target.value; Editor.debouncedRender(); });
    document.getElementById('inClient').addEventListener('input', (e) => { Editor.data.client = e.target.value; Editor.debouncedRender(); });
    document.getElementById('inTaxEnabled').addEventListener('change', (e) => { Editor.data.taxEnabled = e.target.checked; Editor.render(); });
});