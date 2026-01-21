// =============================================
// CONFIGURATION & CONSTANTS
// =============================================
const CONFIG = {
    // Veritabanı anahtarları artık backend'de ama yapı bozulmasın diye tutuyoruz
    DB_KEY: 'omfilm_proposals_v4',
    CLIENTS_KEY: 'omfilm_clients_v2',
    SETTINGS_KEY: 'omfilm_settings_v1',
    MAX_LOGO_SIZE: 500 * 1024,
    TOAST_DURATION: 3500,
    DEBOUNCE_DELAY: 200,
    AI_MODEL: 'gemini-1.5-flash', 
    DEFAULT_API_KEY: '', 
    DEFAULT_TAX_RATE: 20,
    DEFAULT_LEGAL: 'Bu teklif 15 gün süreyle geçerlidir. Ödeme koşulları: %50 ön ödeme, %50 teslimatta.',
    DEFAULT_FOOTER: 'omfilm.com.tr | info@omfilm.com.tr | Fenerbahçe Mh. İğrip Sk. No: 13 Kadıköy/İSTANBUL'
};

// =============================================
// UTILITY FUNCTIONS
// =============================================
const utils = {
    formatMoney(amount) {
        const num = parseFloat(amount) || 0;
        return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(',', '.');
    },
    parseMoney(str) {
        if (typeof str === 'number') return str;
        if (!str) return 0;
        const cleaned = String(str).replace(/[^\d,.-]/g, '').replace(',', '.');
        return parseFloat(cleaned) || 0;
    },
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = String(text);
        return div.innerHTML;
    },
    generateId() {
        return Date.now() + Math.random().toString(36).substr(2, 9);
    },
    formatDate(date = new Date()) {
        const d = date instanceof Date ? date : new Date(date);
        return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    },
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => { clearTimeout(timeout); func(...args); };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    deepClone(obj) { return JSON.parse(JSON.stringify(obj)); },
    isEmpty(obj) {
        if (!obj) return true;
        if (Array.isArray(obj)) return obj.length === 0;
        if (typeof obj === 'object') return Object.keys(obj).length === 0;
        return !obj;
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
// TOAST NOTIFICATIONS
// =============================================
let toastTimeout = null;
function showToast(message, type = 'success', submessage = '') {
    const toast = document.getElementById('toast');
    const icon = toast.querySelector('.toast-icon');
    const msgEl = toast.querySelector('.toast-message');
    const subEl = toast.querySelector('.toast-submessage');
    
    if (toastTimeout) clearTimeout(toastTimeout);
    
    toast.className = `toast ${type}`;
    msgEl.textContent = message;
    if(subEl) {
        subEl.textContent = submessage;
        subEl.style.display = submessage ? 'block' : 'none';
    }
    
    // Icons
    const icons = {
        success: '<polyline points="20 6 9 17 4 12"></polyline>',
        error: '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>',
        warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
        ai: '<path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"></path>',
        info: '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>'
    };
    icon.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${icons[type] || icons.success}</svg>`;
    
    toast.classList.add('show');
    toastTimeout = setTimeout(() => hideToast(), CONFIG.TOAST_DURATION);
}

function hideToast() {
    document.getElementById('toast').classList.remove('show');
    if (toastTimeout) { clearTimeout(toastTimeout); toastTimeout = null; }
}

// =============================================
// MODALS & SETTINGS
// =============================================
function toggleAccordion(header) {
    const accordion = header.parentElement;
    accordion.classList.toggle('open');
    header.setAttribute('aria-expanded', accordion.classList.contains('open'));
}

const confirmModal = {
    modal: null, callback: null,
    init() { this.modal = document.getElementById('confirmModal'); },
    show(title, description, callback) {
        this.callback = callback;
        document.getElementById('confirmModalTitle').textContent = title;
        document.getElementById('confirmModalDesc').textContent = description;
        this.modal.classList.add('active');
    },
    close() { this.modal.classList.remove('active'); this.callback = null; },
    confirm() { if (this.callback) this.callback(); this.close(); }
};

const settings = {
    modal: null, data: {},
    init() {
        this.modal = document.getElementById('settingsModal');
        this.load();
    },
    load() {
        try {
            const stored = localStorage.getItem(CONFIG.SETTINGS_KEY);
            this.data = stored ? JSON.parse(stored) : {};
        } catch (e) { this.data = {}; }
    },
    save() {
        const apiKey = document.getElementById('apiKeyInput').value.trim();
        const defaultTax = parseInt(document.getElementById('defaultTaxRate').value) || CONFIG.DEFAULT_TAX_RATE;
        this.data = { apiKey, defaultTaxRate: defaultTax };
        localStorage.setItem(CONFIG.SETTINGS_KEY, JSON.stringify(this.data));
        showToast('Ayarlar kaydedildi');
        this.close();
    },
    open() {
        document.getElementById('apiKeyInput').value = this.data.apiKey || CONFIG.DEFAULT_API_KEY;
        document.getElementById('defaultTaxRate').value = this.data.defaultTaxRate || CONFIG.DEFAULT_TAX_RATE;
        this.modal.classList.add('active');
    },
    close() { this.modal.classList.remove('active'); },
    getApiKey() { return this.data.apiKey || CONFIG.DEFAULT_API_KEY; },
    getDefaultTaxRate() { return this.data.defaultTaxRate || CONFIG.DEFAULT_TAX_RATE; }
};

// =============================================
// AI MODULE
// =============================================
const ai = {
    modal: null, isLoading: false,
    init() { this.modal = document.getElementById('aiModal'); },
    openModal() {
        document.getElementById('aiPrompt').value = '';
        this.modal.classList.add('active');
        setTimeout(() => document.getElementById('aiPrompt').focus(), 100);
    },
    closeModal() { if (!this.isLoading) this.modal.classList.remove('active'); },
    async callGemini(prompt, schema = null) {
        const apiKey = settings.getApiKey();
        if (!apiKey) {
            showToast('API anahtarı gerekli', 'error');
            settings.open();
            throw new Error('No API Key');
        }
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.AI_MODEL}:generateContent?key=${apiKey}`;
        const payload = {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 2048,
                responseMimeType: schema ? "application/json" : "text/plain",
                responseSchema: schema
            }
        };
        try {
            const response = await fetch(url, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!response.ok) throw new Error('API Error');
            const data = await response.json();
            return data.candidates[0].content.parts[0].text;
        } catch (error) { throw error; }
    },
    async generateDraft() {
        const promptInput = document.getElementById('aiPrompt');
        const userPrompt = promptInput.value.trim();
        if (!userPrompt) return showToast('Açıklama girin', 'warning');

        this.isLoading = true;
        document.getElementById('aiSubmitBtn').disabled = true;
        document.getElementById('aiBtnText').textContent = 'Oluşturuluyor...';

        const systemPrompt = `You are a film production assistant. Create a Turkish proposal JSON for: "${userPrompt}". 
        Format: { "client": "", "title": "", "services": [{ "name": "", "desc": "", "count": "1", "price": 0 }] }`;

        try {
            const result = await this.callGemini(systemPrompt, {
                type: "OBJECT",
                properties: {
                    client: {type: "STRING"}, title: {type: "STRING"},
                    services: {
                        type: "ARRAY", items: {
                            type: "OBJECT", properties: {
                                name: {type: "STRING"}, desc: {type: "STRING"}, count: {type: "STRING"}, price: {type: "NUMBER"}
                            }
                        }
                    }
                }
            });
            const json = JSON.parse(result);
            if(json.title) editor.data.title = json.title;
            if(json.client) editor.data.client = json.client;
            if(json.services) editor.data.services = json.services.map(s => ({...s, extra:''}));
            
            editor.fillInputs();
            this.closeModal();
            showToast('Taslak oluşturuldu ✨', 'ai');
        } catch (error) { showToast('AI Hatası', 'error'); } 
        finally {
            this.isLoading = false;
            document.getElementById('aiSubmitBtn').disabled = false;
            document.getElementById('aiBtnText').textContent = '✨ Oluştur';
        }
    }
};
// =============================================
// DATABASE MANAGER
// =============================================
const db = {
    proposals: [],
    clients: [],

    // Başlangıç: Verileri Sunucudan Çek
    async init() {
        try {
            const response = await fetch('api/get_data.php');
            const data = await response.json();
            
            // Verileri yükle ve tarih sırasına göre diz
            this.proposals = (data.proposals || []).map(this.migrateProposal);
            this.clients = data.clients || [];
            
            // Arayüzü güncelle
            if (typeof dash !== 'undefined') dash.render();
            if (typeof clients !== 'undefined') clients.render();
            
            console.log('Veriler sunucudan yüklendi.');
        } catch (e) {
            console.error('Veri yükleme hatası:', e);
            showToast('Sunucu bağlantı hatası', 'error');
        }
    },

    // Veri yapısı uyumluluğu için yardımcı fonksiyon
    migrateProposal(proposal) {
        return {
            id: proposal.id || utils.generateId(),
            client: proposal.client || '',
            title: proposal.title || '',
            date: proposal.date || utils.formatDate(),
            services: (proposal.services || []).map(s => ({
                name: s.name || '',
                desc: s.desc || '',
                count: s.count || '1',
                price: s.price || 0,
                extra: s.extra || ''
            })),
            taxEnabled: proposal.taxEnabled !== false,
            taxRate: proposal.taxRate ?? CONFIG.DEFAULT_TAX_RATE,
            legal: proposal.legal ?? CONFIG.DEFAULT_LEGAL,
            footer: proposal.footer ?? CONFIG.DEFAULT_FOOTER,
            clientLogo: proposal.clientLogo || null,
            clientContact: proposal.clientContact || '',
            note: proposal.note || '',
            showNote: proposal.showNote || false,
            extraColEnabled: proposal.extraColEnabled || false,
            colHeaders: {
                service: proposal.colHeaders?.service || 'Hizmet / Açıklama',
                extra: proposal.colHeaders?.extra || 'Süre / Yöntem',
                count: proposal.colHeaders?.count || 'Miktar',
                total: proposal.colHeaders?.total || 'Tutar'
            },
            createdAt: proposal.createdAt || Date.now(),
            updatedAt: proposal.updatedAt || Date.now()
        };
    },

    // Eski toplu kaydetme fonksiyonu (Artık API kullanıldığı için boşaltıldı ama hata vermemesi için tutuyoruz)
    saveProposals() {
        // API ile anlık kayıt yapıldığı için burası boş kalabilir veya log tutabilir.
        // console.log('Veriler senkronize.');
    },

    // Teklif Ekleme / Güncelleme
    async addProposal(proposal) {
        // Önce yerel listeyi güncelle (Hız için)
        const idx = this.proposals.findIndex(p => p.id === proposal.id);
        proposal.updatedAt = Date.now();
        
        if (idx > -1) {
            this.proposals[idx] = proposal;
        } else {
            proposal.createdAt = Date.now();
            this.proposals.unshift(proposal);
        }
        
        // Arayüzü hemen güncelle
        if (typeof dash !== 'undefined') dash.render();

        // Arka planda sunucuya kaydet
        try {
            const res = await fetch('api/save_proposal.php?type=proposal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(proposal)
            });
            const result = await res.json();
            if (!result.success) throw new Error(result.message);
        } catch (e) {
            console.error('Kayıt hatası:', e);
            showToast('Sunucuya kaydedilemedi!', 'error');
        }
    },

    getProposal(id) {
        return this.proposals.find(p => p.id === id);
    },

    // Teklif Silme
    async deleteProposal(id) {
        try {
            const res = await fetch('api/delete_item.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'proposal', id: id })
            });
            const result = await res.json();
            
            if (result.success) {
                this.proposals = this.proposals.filter(p => p.id !== id);
                if (typeof dash !== 'undefined') dash.render();
                showToast('Teklif silindi', 'success');
            } else {
                showToast('Hata: ' + result.message, 'error');
            }
        } catch (e) {
            showToast('Silme işlemi başarısız', 'error');
        }
    },

    // Teklif Kopyalama
    duplicateProposal(id) {
        const original = this.getProposal(id);
        if (!original) return;

        const duplicate = utils.deepClone(original);
        duplicate.id = utils.generateId();
        duplicate.title = `${duplicate.title} (Kopya)`;
        duplicate.date = utils.formatDate();
        duplicate.createdAt = Date.now();
        duplicate.updatedAt = Date.now();

        // Yeni kopyayı kaydet (addProposal hem yerel hem sunucuya işler)
        this.addProposal(duplicate);
        showToast('Teklif kopyalandı', 'success');
        
        return duplicate;
    },

    // --- MÜŞTERİ YÖNETİMİ ---

    // Eski fonksiyon uyumluluğu
    loadClients() { this.init(); },
    saveClients() { }, // API kullandığımız için boş

    async addClient(client) {
        // Yerel güncelleme
        const idx = this.clients.findIndex(c => c.id === client.id);
        if (idx > -1) {
            this.clients[idx] = client;
        } else {
            this.clients.push(client);
        }
        
        if (typeof clients !== 'undefined') clients.render();

        // Sunucu kaydı
        try {
            await fetch('api/save_proposal.php?type=client', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(client)
            });
        } catch (e) {
            console.error('Müşteri kayıt hatası:', e);
            showToast('Müşteri sunucuya kaydedilemedi', 'error');
        }
    },

    getClient(id) {
        return this.clients.find(c => c.id === id);
    },

    getClientByName(name) {
        if (!name) return null;
        return this.clients.find(c => 
            c.name.toLowerCase().trim() === name.toLowerCase().trim()
        );
    },

    async deleteClient(id) {
        try {
            const res = await fetch('api/delete_item.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'client', id: id })
            });
            
            if ((await res.json()).success) {
                this.clients = this.clients.filter(c => c.id !== id);
                if (typeof clients !== 'undefined') clients.render();
                showToast('Müşteri silindi', 'success');
            }
        } catch (e) {
            showToast('Silme hatası', 'error');
        }
    },

    // Veri Yedekleme (JSON İndir)
    export() {
        const data = {
            version: 3,
            exportDate: new Date().toISOString(),
            proposals: this.proposals,
            clients: this.clients,
            settings: settings.data
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `OMFilm_Yedek_${utils.formatDate().replace(/\./g, '-')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showToast('Yedek indirildi', 'success');
    },

    // Veri İçe Aktar (Dosya Seçici)
    import() {
        document.getElementById('importInput').click();
    },

    handleImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                let pCount = 0, cCount = 0;

                // Teklifleri İçe Aktar
                const props = Array.isArray(imported) ? imported : (imported.proposals || []);
                for (const p of props) {
                    if (!this.getProposal(p.id)) {
                        await this.addProposal(this.migrateProposal(p)); // API'ye tek tek ekler
                        pCount++;
                    }
                }

                // Müşterileri İçe Aktar
                const clis = imported.clients || [];
                for (const c of clis) {
                    if (!this.getClient(c.id)) {
                        await this.addClient(c); // API'ye tek tek ekler
                        cCount++;
                    }
                }
                
                showToast('İçe aktarma tamamlandı', 'success', `${pCount} teklif, ${cCount} müşteri`);
                
            } catch (err) {
                console.error('Import error:', err);
                showToast('Geçersiz dosya', 'error');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }
};

// =============================================
// CLIENTS MANAGER
// =============================================
const clients = {
    modal: null,
    currentId: null,
    currentLogo: null,

    init() {
        this.modal = document.getElementById('clientModal');
        this.setupDragDrop();
    },

    // Sürükle Bırak Logo Yükleme
    setupDragDrop() {
        // Dashboard veya Editor görünümünde logo alanı olmayabilir, hata vermesin
        const dropZone = document.querySelector('.logo-upload-box'); 
        if (!dropZone) return;

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
            });
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-over'));
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-over'));
        });

        dropZone.addEventListener('drop', (e) => {
            const files = e.dataTransfer.files;
            if (files.length > 0) this.processLogoFile(files[0]);
        });
    },

    render() {
        const grid = document.getElementById('clientsGrid');
        if (!grid) return;

        if (db.clients.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                    <div class="empty-state-title">Henüz müşteri yok</div>
                    <div class="empty-state-desc">İlk müşterinizi ekleyerek başlayın.</div>
                    <button class="empty-state-btn" onclick="clients.openModal()">+ Müşteri Ekle</button>
                </div>
            `;
            return;
        }

        grid.innerHTML = db.clients.map(client => {
            const initial = client.name ? client.name.charAt(0).toUpperCase() : '?';
            const avatarContent = client.logo 
                ? `<img src="${client.logo}" alt="${utils.escapeHtml(client.name)}">`
                : initial;
            
            // Bu müşteriye ait kaç teklif var?
            const proposalCount = db.proposals.filter(p => 
                (p.client || '').toLowerCase() === (client.name || '').toLowerCase()
            ).length;

            return `
                <article class="client-card" onclick="clients.edit('${client.id}')">
                    <div class="client-header">
                        <div class="client-avatar">${avatarContent}</div>
                        <button class="icon-btn del-btn" onclick="event.stopPropagation(); clients.confirmDelete('${client.id}')" title="Sil">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                    <div class="client-info-wrapper">
                        <div class="client-name">${utils.escapeHtml(client.name)}</div>
                        <div class="client-info">
                            <span>${proposalCount} teklif</span>
                        </div>
                    </div>
                    <div class="client-meta">
                        <span class="client-meta-item">KDV: %${client.taxRate || CONFIG.DEFAULT_TAX_RATE}</span>
                        ${client.logo ? '<span class="client-meta-item">Logo ✓</span>' : ''}
                    </div>
                </article>
            `;
        }).join('');
    },

    openModal() {
        this.currentId = utils.generateId();
        this.currentLogo = null;
        
        document.getElementById('clientModalTitle').textContent = 'Yeni Müşteri';
        document.getElementById('clName').value = '';
        document.getElementById('clContact').value = '';
        document.getElementById('clTax').value = settings.getDefaultTaxRate();
        
        // Modal HTML'inde bu alanlar varsa sıfırla
        const legalInput = document.getElementById('clLegal');
        if(legalInput) legalInput.value = '';
        
        const footerInput = document.getElementById('clFooter');
        if(footerInput) footerInput.value = '';
        
        this.updateLogoPreview();
        this.modal.classList.add('active');
        
        setTimeout(() => {
            document.getElementById('clName').focus();
        }, 100);
    },

    edit(id) {
        const client = db.getClient(id);
        if (!client) return;

        this.currentId = client.id;
        this.currentLogo = client.logo || null;

        document.getElementById('clientModalTitle').textContent = 'Müşteri Düzenle';
        document.getElementById('clName').value = client.name || '';
        document.getElementById('clContact').value = client.contact || '';
        document.getElementById('clTax').value = client.taxRate || CONFIG.DEFAULT_TAX_RATE;
        
        const legalInput = document.getElementById('clLegal');
        if(legalInput) legalInput.value = client.legal || '';
        
        const footerInput = document.getElementById('clFooter');
        if(footerInput) footerInput.value = client.footer || '';

        this.updateLogoPreview();
        this.modal.classList.add('active');
    },

    closeModal() {
        this.modal.classList.remove('active');
        this.currentId = null;
        this.currentLogo = null;
    },

    async handleLogoUpload(input) {
        if (!input.files || !input.files[0]) return;
        await this.processLogoFile(input.files[0]);
    },

    async processLogoFile(file) {
        const validTypes = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            return showToast('Geçersiz dosya türü (PNG, JPG, SVG, WebP)', 'error');
        }

        if (file.size > CONFIG.MAX_LOGO_SIZE) {
            showToast('Logo büyük, sıkıştırılıyor...', 'info');
            try {
                this.currentLogo = await utils.compressImage(file, 300, 0.7);
            } catch (e) {
                return showToast('Logo işlenemedi', 'error');
            }
        } else {
            const reader = new FileReader();
            reader.onload = (e) => {
                this.currentLogo = e.target.result;
                this.updateLogoPreview();
            };
            reader.readAsDataURL(file);
            return;
        }

        this.updateLogoPreview();
    },

    removeLogo() {
        this.currentLogo = null;
        document.getElementById('clLogoInput').value = '';
        this.updateLogoPreview();
    },

    updateLogoPreview() {
        const preview = document.getElementById('clLogoPreview');
        const removeBtn = document.querySelector('.logo-upload-box .del-btn'); // Eğer HTML'de varsa

        if (this.currentLogo) {
            preview.innerHTML = `<img src="${this.currentLogo}" alt="Logo önizleme">`;
            if(removeBtn) removeBtn.style.display = 'flex';
        } else {
            preview.innerHTML = ''; // Placeholder CSS ile gelebilir veya boş bırakırız
            if(removeBtn) removeBtn.style.display = 'none';
        }
    },

    async save() {
        const name = document.getElementById('clName').value.trim();
        if (!name) return showToast('Müşteri adı zorunludur', 'error');

        // İsim kontrolü
        const existing = db.clients.find(c => 
            c.name.toLowerCase() === name.toLowerCase() && c.id !== this.currentId
        );
        if (existing) {
            return showToast('Bu isimde müşteri zaten var', 'warning');
        }

        const client = {
            id: this.currentId,
            name: name,
            contact: document.getElementById('clContact').value.trim(),
            taxRate: parseInt(document.getElementById('clTax').value) || CONFIG.DEFAULT_TAX_RATE,
            legal: document.getElementById('clLegal') ? document.getElementById('clLegal').value.trim() : '',
            footer: document.getElementById('clFooter') ? document.getElementById('clFooter').value.trim() : '',
            logo: this.currentLogo,
            updatedAt: Date.now()
        };

        // db.addClient fonksiyonu hem yerel listeyi günceller hem de API'ye gönderir
        await db.addClient(client);
        
        this.closeModal();
        showToast('Müşteri başarıyla kaydedildi', 'success');
    },

    confirmDelete(id) {
        const client = db.getClient(id);
        if (!client) return;

        confirmModal.show(
            'Müşteriyi silmek istiyor musunuz?',
            `"${client.name}" kalıcı olarak silinecek.`,
            () => db.deleteClient(id)
        );
    }
};
// =============================================
// DASHBOARD
// =============================================
const dash = {
    render(filter = '') {
        const grid = document.getElementById('proposalGrid');
        if (!grid) return;

        // Filtreleme (Client adı veya Başlık)
        const filtered = db.proposals.filter(p => 
            (p.client || '').toLowerCase().includes(filter.toLowerCase()) || 
            (p.title || '').toLowerCase().includes(filter.toLowerCase())
        ).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

        if (filtered.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
                    <div class="empty-state-title">${filter ? 'Sonuç bulunamadı' : 'Henüz teklif yok'}</div>
                    <div class="empty-state-desc">${filter ? 'Farklı bir arama yapın.' : 'Yeni bir teklif oluşturarak başlayın.'}</div>
                    ${!filter ? `<button class="empty-state-btn" onclick="newProposal()">+ Yeni Teklif</button>` : ''}
                </div>
            `;
            return;
        }

        grid.innerHTML = filtered.map(item => {
            // Toplam Tutar Hesaplama
            let total = 0;
            (item.services || []).forEach(s => {
                total += utils.parseMoney(s.price) * (parseFloat(s.count) || 1);
            });
            
            // KDV Ekleme
            if (item.taxEnabled) {
                total += total * ((item.taxRate || 20) / 100);
            }

            // Kart HTML'i
            return `
                <article class="prop-card" onclick="loadProposal('${item.id}')">
                    <div class="pc-head">
                        <span class="pc-date">${utils.escapeHtml(item.date)}</span>
                        <div class="pc-actions">
                            <button class="pc-menu copy" onclick="event.stopPropagation(); db.duplicateProposal('${item.id}')" title="Kopyala">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                            </button>
                            <button class="pc-menu delete" onclick="event.stopPropagation(); dash.confirmDelete('${item.id}')" title="Sil">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                            </button>
                        </div>
                    </div>
                    <h3 class="pc-title">${utils.escapeHtml(item.title || 'İsimsiz Proje')}</h3>
                    <div class="pc-client">
                        <svg class="pc-client-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                        ${utils.escapeHtml(item.client || 'Belirtilmemiş')}
                    </div>
                    <div class="pc-footer">
                        <span class="pc-services">${(item.services || []).length} kalem</span>
                        <span class="pc-price">${utils.formatMoney(total)} ₺</span>
                    </div>
                </article>
            `;
        }).join('');
    },

    search(value) {
        this.render(value);
    },

    confirmDelete(id) {
        const p = db.getProposal(id);
        if(!p) return;
        confirmModal.show(
            'Teklifi silmek istiyor musunuz?',
            `"${p.title}" kalıcı olarak silinecek.`,
            () => db.deleteProposal(id)
        );
    }
};

// =============================================
// VIEW NAVIGATION
// =============================================
function switchView(view) {
    // Tüm görünümleri gizle
    document.querySelectorAll('.main-content > div').forEach(el => el.classList.remove('active'));
    // İstenen görünümü aç
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.add('active');
    
    // Menü butonlarını güncelle
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    
    if (view === 'dashboard') document.getElementById('btn-dash').classList.add('active');
    if (view === 'clients') document.getElementById('btn-clients').classList.add('active');
    if (view === 'editor') document.getElementById('btn-new').classList.add('active');

    // Mobil sidebar'ı kapat
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    if(sidebar) sidebar.classList.remove('open');
    if(backdrop) backdrop.classList.remove('open');
    
    // Editor açıldığında scroll'u yukarı al
    if (view === 'editor') {
        const preview = document.getElementById('previewRoot');
        if(preview) preview.scrollTop = 0;
    } else {
        // Dashboard veya clients açıldığında listeyi yenile
        if (view === 'dashboard') dash.render();
        if (view === 'clients') clients.render();
    }
}

function newProposal() {
    editor.currentId = utils.generateId();
    editor.data = {
        id: editor.currentId,
        client: '',
        title: '',
        date: utils.formatDate(),
        services: [{ name: '', desc: '', count: '1', price: '', extra: '' }],
        taxEnabled: true,
        taxRate: settings.getDefaultTaxRate(),
        legal: CONFIG.DEFAULT_LEGAL,
        footer: CONFIG.DEFAULT_FOOTER,
        clientLogo: null,
        clientContact: '',
        note: '',
        showNote: false,
        extraColEnabled: false,
        colHeaders: {
            service: 'Hizmet / Açıklama',
            extra: 'Süre / Yöntem',
            count: 'Miktar',
            total: 'Tutar'
        }
    };
    editor.fillInputs();
    switchView('editor');
}

function loadProposal(id) {
    const p = db.getProposal(id);
    if (!p) return showToast('Teklif bulunamadı', 'error');
    
    editor.currentId = p.id;
    editor.data = utils.deepClone(p);
    
    // Veri bütünlüğü kontrolleri
    if (!editor.data.services || editor.data.services.length === 0) {
        editor.data.services = [{ name: '', desc: '', count: '1', price: '', extra: '' }];
    }
    if (!editor.data.colHeaders) {
        editor.data.colHeaders = { service: 'Hizmet', extra: 'Süre', count: 'Miktar', total: 'Tutar' };
    }

    editor.fillInputs();
    switchView('editor');
}
// =============================================
// EDITOR MODULE
// =============================================
const editor = {
    currentId: null,
    data: {},
    renderTimeout: null,
    
    // Performans için gecikmeli render (Hızlı yazarken donmayı engeller)
    debouncedRender: utils.debounce(function() {
        editor.render();
    }, CONFIG.DEBOUNCE_DELAY),

    fillInputs() {
        // Temel Bilgiler
        document.getElementById('inClient').value = this.data.client || '';
        document.getElementById('inTitle').value = this.data.title || '';
        document.getElementById('inDate').value = this.data.date || '';
        document.getElementById('inLegal').value = this.data.legal || CONFIG.DEFAULT_LEGAL;
        document.getElementById('inFooter').value = this.data.footer || CONFIG.DEFAULT_FOOTER;
        
        // Vergi Ayarları
        document.getElementById('inTax').value = this.data.taxRate ?? CONFIG.DEFAULT_TAX_RATE;
        document.getElementById('inTaxEnabled').checked = this.data.taxEnabled !== false;
        
        // Müşteri Detayları
        document.getElementById('inClientContact').value = this.data.clientContact || '';
        this.updatePropClientPreview();
        
        // Notlar
        document.getElementById('inNote').value = this.data.note || '';
        document.getElementById('inShowNote').checked = this.data.showNote || false;
        this.toggleNoteUI(this.data.showNote);
        
        // Sütun Ayarları
        document.getElementById('inExtraCol').checked = this.data.extraColEnabled || false;
        // Başlıklar varsa doldur, yoksa varsayılan
        const cols = this.data.colHeaders || {};
        const headSvc = document.getElementById('headService'); if(headSvc) headSvc.value = cols.service || 'Hizmet / Açıklama';
        const headExt = document.getElementById('headExtra'); if(headExt) headExt.value = cols.extra || 'Süre / Yöntem';
        const headCnt = document.getElementById('headCount'); if(headCnt) headCnt.value = cols.count || 'Miktar';
        const headTot = document.getElementById('headTotal'); if(headTot) headTot.value = cols.total || 'Tutar';
        
        this.toggleExtraColUI(this.data.extraColEnabled);
        
        // Hizmet listesi boşsa en az bir satır ekle
        if (!this.data.services || this.data.services.length === 0) {
            this.data.services = [{ name: '', desc: '', count: '1', price: '', extra: '' }];
        }
        
        this.updateClientList();
        this.renderSvcInputs();
        this.render();
    },

    updateClientList() {
        const datalist = document.getElementById('clientList');
        if (datalist) {
            datalist.innerHTML = db.clients.map(c => 
                `<option value="${utils.escapeHtml(c.name)}">`
            ).join('');
        }
    },

    handleClientInput(value) {
        const client = db.getClientByName(value);
        
        if (client) {
            // Müşteri bulunduysa verileri otomatik doldur
            if (client.taxRate) {
                document.getElementById('inTax').value = client.taxRate;
                this.data.taxRate = client.taxRate;
            }
            if (client.legal) {
                document.getElementById('inLegal').value = client.legal;
                this.data.legal = client.legal;
            }
            if (client.footer) {
                document.getElementById('inFooter').value = client.footer;
                this.data.footer = client.footer;
            }
            
            this.data.clientLogo = client.logo || null;
            this.data.clientContact = client.contact || '';
            document.getElementById('inClientContact').value = this.data.clientContact;
            
            this.updatePropClientPreview();
            this.updateServiceSuggestions(client);
            
            showToast(`${client.name} bilgileri yüklendi`, 'info');
        }
        
        this.data.client = value;
        this.debouncedRender();
    },

    updatePropClientPreview() {
        const section = document.getElementById('propClientDetails');
        const logoPreview = document.getElementById('propClientLogo');
        
        if (!section || !logoPreview) return;
        
        const hasLogo = this.data.clientLogo;
        const hasContact = document.getElementById('inClientContact')?.value;
        
        if (hasLogo || hasContact) {
            section.style.display = 'block';
            logoPreview.innerHTML = hasLogo ? `<img src="${this.data.clientLogo}">` : '';
            logoPreview.style.display = hasLogo ? 'flex' : 'none';
        } else {
            section.style.display = 'none';
        }
    },

    updateServiceSuggestions(client) {
        const datalist = document.getElementById('svcSuggestions');
        if (!datalist || !client.services) return;
        datalist.innerHTML = Object.keys(client.services).map(name => 
            `<option value="${utils.escapeHtml(name)}">`
        ).join('');
    },

    // --- UI TOGGLES ---
    toggleNote() {
        this.data.showNote = document.getElementById('inShowNote').checked;
        this.toggleNoteUI(this.data.showNote);
        this.render();
    },
    toggleNoteUI(show) {
        const grp = document.getElementById('noteGroup');
        if(grp) grp.style.display = show ? 'block' : 'none';
    },
    toggleExtraCol() {
        this.data.extraColEnabled = document.getElementById('inExtraCol').checked;
        this.toggleExtraColUI(this.data.extraColEnabled);
        this.renderSvcInputs();
        this.render();
    },
    toggleExtraColUI(show) {
        const grp = document.getElementById('extraHeadGroup');
        if(grp) grp.style.display = show ? 'block' : 'none';
    },

    // --- HİZMET YÖNETİMİ ---
    renderSvcInputs() {
        const container = document.getElementById('svcList');
        if (!container) return;
        
        const showExtra = this.data.extraColEnabled;
        const extraHeader = (this.data.colHeaders && this.data.colHeaders.extra) || 'Süre / Yöntem';
        const countHeader = (this.data.colHeaders && this.data.colHeaders.count) || 'Miktar';

        container.innerHTML = this.data.services.map((svc, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === this.data.services.length - 1;
            const canDelete = this.data.services.length > 1;

            return `
                <div class="svc-item" data-index="${idx}">
                    <div class="svc-header">
                        <span class="svc-number">${idx + 1}</span>
                        <div class="svc-actions">
                            <button class="icon-btn" onclick="editor.moveSvc(${idx}, -1)" ${isFirst ? 'disabled' : ''}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"></polyline></svg></button>
                            <button class="icon-btn" onclick="editor.moveSvc(${idx}, 1)" ${isLast ? 'disabled' : ''}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg></button>
                        </div>
                        <input type="text" class="svc-name-input" list="svcSuggestions" value="${utils.escapeHtml(svc.name || '')}" placeholder="Hizmet adı" oninput="editor.updateSvc(${idx}, 'name', this.value)">
                        <button class="icon-btn del-btn" onclick="editor.deleteSvc(${idx})" ${!canDelete ? 'disabled' : ''}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
                    </div>
                    
                    <div class="form-group" style="margin: 10px 0;">
                        <div class="input-wrapper">
                            <textarea id="desc-input-${idx}" placeholder="Açıklama..." oninput="editor.updateSvc(${idx}, 'desc', this.value)" rows="2">${utils.escapeHtml(svc.desc || '')}</textarea>
                            <button class="btn-sparkle" id="sparkle-btn-${idx}" onclick="ai.improveDescription(${idx})" title="AI ile iyileştir">✨</button>
                        </div>
                    </div>
                    
                    <div class="svc-details ${showExtra ? 'with-extra' : ''}">
                        ${showExtra ? `<div class="form-group"><label class="form-label">${utils.escapeHtml(extraHeader)}</label><input type="text" value="${utils.escapeHtml(svc.extra || '')}" oninput="editor.updateSvc(${idx}, 'extra', this.value)"></div>` : ''}
                        <div class="form-group"><label class="form-label">${utils.escapeHtml(countHeader)}</label><input type="text" value="${utils.escapeHtml(svc.count || '1')}" oninput="editor.updateSvc(${idx}, 'count', this.value)"></div>
                        <div class="form-group"><label class="form-label">Birim Fiyat (₺)</label><input type="text" id="price-input-${idx}" inputmode="decimal" value="${svc.price !== undefined && svc.price !== '' ? svc.price : ''}" oninput="editor.updateSvc(${idx}, 'price', this.value)"></div>
                    </div>
                </div>
            `;
        }).join('');
    },

    addSvc() {
        this.data.services.push({ name: '', desc: '', count: '1', price: '', extra: '' });
        this.renderSvcInputs();
        this.render();
    },

    deleteSvc(idx) {
        if (this.data.services.length <= 1) return;
        this.data.services.splice(idx, 1);
        this.renderSvcInputs();
        this.render();
    },

    moveSvc(idx, direction) {
        const newIdx = idx + direction;
        if (newIdx < 0 || newIdx >= this.data.services.length) return;
        const temp = this.data.services[idx];
        this.data.services[idx] = this.data.services[newIdx];
        this.data.services[newIdx] = temp;
        this.renderSvcInputs();
        this.render();
    },

    updateSvc(idx, key, value) {
        if (!this.data.services[idx]) return;
        this.data.services[idx][key] = value;
        
        // Müşteri seçiliyse ve hizmet adı değiştiyse fiyatı otomatik doldur
        if (key === 'name') {
            const clientName = document.getElementById('inClient')?.value;
            const client = db.getClientByName(clientName);
            if (client?.services && client.services[value]) {
                this.data.services[idx].price = client.services[value];
                const priceInput = document.getElementById(`price-input-${idx}`);
                if (priceInput) priceInput.value = client.services[value];
            }
        }
        this.debouncedRender();
    },

    // --- KAYDETME (API) ---
    async save() {
        const title = document.getElementById('inTitle').value.trim();
        if (!title) {
            document.getElementById('inTitle').focus();
            return showToast('Proje başlığı zorunludur', 'warning');
        }

        // Boş hizmetleri temizle (sadece tamamen boşsa)
        const cleanServices = this.data.services.filter(s => s.name?.trim() || s.price);
        
        // Form verilerini güncelle
        const updatedData = {
            ...this.data,
            title: title,
            client: document.getElementById('inClient').value.trim(),
            date: document.getElementById('inDate').value.trim(),
            services: cleanServices.length > 0 ? cleanServices : [{ name: '', desc: '', count: '1', price: '', extra: '' }],
            taxEnabled: document.getElementById('inTaxEnabled').checked,
            taxRate: parseInt(document.getElementById('inTax').value) || CONFIG.DEFAULT_TAX_RATE,
            legal: document.getElementById('inLegal').value.trim(),
            footer: document.getElementById('inFooter').value.trim(),
            clientContact: document.getElementById('inClientContact').value.trim(),
            note: document.getElementById('inNote').value.trim(),
            updatedAt: Date.now()
        };
        
        // Müşteri Kaydı/Güncellemesi (Varsa otomatik oluştur)
        if (updatedData.client) {
            let client = db.getClientByName(updatedData.client);
            if (!client) {
                // Yeni Müşteri
                client = {
                    id: utils.generateId(),
                    name: updatedData.client,
                    taxRate: updatedData.taxRate,
                    legal: updatedData.legal,
                    footer: updatedData.footer,
                    logo: updatedData.clientLogo,
                    contact: updatedData.clientContact,
                    services: {},
                    updatedAt: Date.now()
                };
                cleanServices.forEach(s => { if(s.name && s.price) client.services[s.name] = s.price; });
                await db.addClient(client); // API'ye gönderir
            } else {
                // Mevcut Müşteri Servislerini Güncelle
                if (!client.services) client.services = {};
                cleanServices.forEach(s => { if(s.name && s.price) client.services[s.name] = s.price; });
                await db.addClient(client); // Güncellemeyi gönder
            }
        }

        // Teklifi Kaydet (API)
        await db.addProposal(updatedData); // Bu fonksiyon API'ye istek atar

        this.data = utils.deepClone(updatedData);
        if (cleanServices.length === 0) {
            this.data.services = [{ name: '', desc: '', count: '1', price: '', extra: '' }];
            this.renderSvcInputs();
        }
        
        showToast('Teklif ve müşteri verileri kaydedildi', 'success');
    },

    print() {
        this.render();
        setTimeout(() => window.print(), 100);
    },

    // --- PDF ÖNİZLEME (RENDER) ---
    render() {
        const root = document.getElementById('previewRoot');
        if (!root) return;

        // Anlık değerleri al (State'i güncellemeden sadece preview için)
        const config = {
            client: document.getElementById('inClient')?.value || '',
            title: document.getElementById('inTitle')?.value || 'PROJE TEKLİFİ',
            date: document.getElementById('inDate')?.value || '',
            legal: document.getElementById('inLegal')?.value || '',
            footer: document.getElementById('inFooter')?.value || '',
            taxRate: parseInt(document.getElementById('inTax')?.value) || CONFIG.DEFAULT_TAX_RATE,
            taxEnabled: document.getElementById('inTaxEnabled')?.checked !== false,
            clientLogo: this.data.clientLogo,
            clientContact: document.getElementById('inClientContact')?.value || '',
            note: document.getElementById('inNote')?.value || '',
            showNote: document.getElementById('inShowNote')?.checked || false,
            extraColEnabled: document.getElementById('inExtraCol')?.checked || false,
            colHeaders: this.data.colHeaders || { service: 'Hizmet', extra: 'Süre', count: 'Miktar', total: 'Tutar' }
        };

        const services = this.data.services.filter(s => s.name || s.price);
        let subTotal = 0;
        
        const processedServices = services.map(svc => {
            const price = utils.parseMoney(svc.price);
            const count = parseFloat(String(svc.count || '1').replace(',', '.')) || 1;
            const lineTotal = price * count;
            subTotal += lineTotal;
            return { ...svc, count: svc.count || '1', lineTotal };
        });

        const taxAmount = config.taxEnabled ? (subTotal * config.taxRate / 100) : 0;
        const grandTotal = subTotal + taxAmount;

        // Şablondan Sayfa Oluştur
        const page = this.createPage(config);
        const content = page.querySelector('.page-content');
        const header = page.querySelector('.pdf-header');

        // Logo
        const logoImg = header.querySelector('.pdf-client-logo');
        if (config.clientLogo && logoImg) { logoImg.src = config.clientLogo; logoImg.style.display = 'block'; }
        else if (logoImg) logoImg.style.display = 'none';

        // Başlık
        content.innerHTML += `<div class="pdf-title-section"><h1 class="pdf-title">${utils.escapeHtml(config.title)}</h1></div>`;

        // Tablo
        let tableHtml = `
            <table class="print-table">
                <thead>
                    <tr>
                        <th style="width: ${config.extraColEnabled ? '45%' : '55%'}">${utils.escapeHtml(config.colHeaders.service)}</th>
                        ${config.extraColEnabled ? `<th style="width: 15%">${utils.escapeHtml(config.colHeaders.extra)}</th>` : ''}
                        <th style="width: 15%" class="text-center">${utils.escapeHtml(config.colHeaders.count)}</th>
                        <th style="width: ${config.extraColEnabled ? '25%' : '30%'}" class="text-right">${utils.escapeHtml(config.colHeaders.total)}</th>
                    </tr>
                </thead>
                <tbody>
        `;

        processedServices.forEach(svc => {
            tableHtml += `
                <tr>
                    <td>
                        <div class="svc-name">${utils.escapeHtml(svc.name)}</div>
                        ${svc.desc ? `<div class="svc-desc">${utils.escapeHtml(svc.desc)}</div>` : ''}
                    </td>
                    ${config.extraColEnabled ? `<td class="extra-cell">${utils.escapeHtml(svc.extra)}</td>` : ''}
                    <td class="count-cell">${utils.escapeHtml(svc.count)}</td>
                    <td class="price-cell">${utils.formatMoney(svc.lineTotal)} ₺</td>
                </tr>
            `;
        });
        tableHtml += '</tbody></table>';
        content.innerHTML += tableHtml;

        // Özet Kutusu
        let summaryHtml = `<div class="summary-section"><div class="summary-box"><table class="summary-table">`;
        if (config.taxEnabled && config.taxRate > 0) {
            summaryHtml += `
                <tr class="subtotal-row"><td class="label">Ara Toplam</td><td class="value">${utils.formatMoney(subTotal)} ₺</td></tr>
                <tr class="tax-row"><td class="label">KDV (%${config.taxRate})</td><td class="value">${utils.formatMoney(taxAmount)} ₺</td></tr>
            `;
        }
        summaryHtml += `<tr class="total-row"><td class="label">TOPLAM</td><td class="value">${utils.formatMoney(grandTotal)} ₺</td></tr></table></div></div>`;
        content.innerHTML += summaryHtml;

        // Notlar ve Yasal Metin
        if (config.showNote && config.note) {
            content.innerHTML += `<div class="extra-info-box"><div class="extra-info-title">Ek Bilgiler</div><div class="extra-info-text">${utils.escapeHtml(config.note)}</div></div>`;
        }
        if (config.legal) {
            content.innerHTML += `<div class="legal-section"><div class="legal-text">${utils.escapeHtml(config.legal)}</div></div>`;
        }

        root.innerHTML = '';
        root.appendChild(page);
    },

    createPage(config) {
        const tpl = document.getElementById('tpl-page');
        if (!tpl) return document.createElement('div');
        const clone = tpl.content.cloneNode(true);
        const page = clone.querySelector('.a4-page');

        const clientEl = page.querySelector('.d-client'); if(clientEl) clientEl.textContent = config.client;
        const dateEl = page.querySelector('.d-date'); if(dateEl) dateEl.textContent = config.date;
        const addrEl = page.querySelector('.pdf-client-address'); if(addrEl) addrEl.textContent = config.clientContact;
        const footerEl = page.querySelector('.d-footer'); if(footerEl) footerEl.textContent = config.footer;

        return page;
    }
};
// =============================================
// KEYBOARD SHORTCUTS
// =============================================
document.addEventListener('keydown', (e) => {
    // Input alanlarındayken kısayolları devre dışı bırak
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    
    // Ctrl/Cmd + S -> Kaydet
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        const activeView = document.querySelector('.active').id;
        if (activeView === 'view-editor') editor.save();
        if (activeView === 'view-clients' && document.getElementById('clientModal').classList.contains('active')) clients.save();
    }
    
    // Ctrl/Cmd + P -> Yazdır
    if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        if (document.getElementById('view-editor').classList.contains('active')) {
            e.preventDefault();
            editor.print();
        }
    }
    
    // Ctrl/Cmd + N -> Yeni Teklif
    if ((e.ctrlKey || e.metaKey) && e.key === 'n' && !isTyping) {
        e.preventDefault();
        newProposal();
    }
    
    // Escape -> Kapat / Geri Dön
    if (e.key === 'Escape') {
        if (document.getElementById('aiModal')?.classList.contains('active')) ai.closeModal();
        else if (document.getElementById('settingsModal')?.classList.contains('active')) settings.close();
        else if (document.getElementById('clientModal')?.classList.contains('active')) clients.closeModal();
        else if (document.getElementById('confirmModal')?.classList.contains('active')) confirmModal.close();
        else if (document.getElementById('view-editor')?.classList.contains('active')) switchView('dashboard');
    }
});

// =============================================
// WINDOW EVENT HANDLERS
// =============================================

// Yazdırma Modu Stilleri
window.addEventListener('beforeprint', () => document.body.classList.add('printing'));
window.addEventListener('afterprint', () => document.body.classList.remove('printing'));

// Resize (Mobil sidebar düzeltmesi)
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        if (window.innerWidth > 768) closeMobileSidebar();
    }, 250);
});

// Sayfadan Ayrılma Uyarısı (Kaydedilmemiş değişiklikler için)
window.addEventListener('beforeunload', (e) => {
    if (document.getElementById('view-editor').classList.contains('active')) {
        // Basit bir kontrol: Editör açıksa uyar
        // Daha gelişmiş kontrol için editor.data ile db.getProposal karşılaştırılabilir
        const title = document.getElementById('inTitle')?.value;
        if (title) {
            e.preventDefault();
            e.returnValue = '';
            return '';
        }
    }
});

// =============================================
// SYSTEM INITIALIZATION
// =============================================
function init() {
    // Modülleri Başlat
    settings.init();
    ai.init();
    clients.init();
    confirmModal.init();
    
    // Veritabanını Başlat (Verileri Çek)
    db.init(); 
    
    // Varsayılan Görünüm
    switchView('dashboard');
    
    console.log('OM Film Pro v3.1 (Secure DB) Başlatıldı.');
}

// Global scope'a ekle (HTML'den çağrılabilmesi için)
window.init = init;
window.switchView = switchView;
window.newProposal = newProposal;
window.loadProposal = loadProposal;
window.dash = dash;
window.clients = clients;
window.editor = editor;
window.db = db;
window.ai = ai;
window.settings = settings;
window.confirmModal = confirmModal;

// DOM Yüklendiğinde Başlat
document.addEventListener('DOMContentLoaded', init);

// =============================================
// PARÇA 7: UI DÜZELTMELERİ VE EKSİK ETKİLEŞİMLER
// =============================================

// 1. Arama Kutusunu Temizleme Butonu (X)
// Orijinal kodda arama yapınca çıkan 'X' butonu işlevsiz kalmasın
const searchInput = document.getElementById('searchInput');
const searchClearBtn = document.querySelector('.search-clear');

if (searchInput && searchClearBtn) {
    // Yazı yazıldığında X butonunu göster/gizle
    searchInput.addEventListener('input', function() {
        if (this.value.length > 0) {
            searchClearBtn.style.display = 'flex';
        } else {
            searchClearBtn.style.display = 'none';
        }
    });

    // X butonuna basınca temizle ve listeyi yenile
    searchClearBtn.addEventListener('click', function() {
        searchInput.value = '';
        searchClearBtn.style.display = 'none';
        if (typeof dash !== 'undefined') dash.render(''); // Dashboard'u sıfırla
        searchInput.focus();
    });
}

// 2. Textarea Otomatik Yükseklik (Auto-Resize)
// Editördeki açıklama alanlarının içeriğe göre uzaması için
document.addEventListener('input', function(e) {
    if (e.target.tagName.toLowerCase() === 'textarea' && e.target.closest('.editor-panel')) {
        autoResizeTextarea(e.target);
    }
});

function autoResizeTextarea(el) {
    el.style.height = 'auto';
    el.style.height = (el.scrollHeight + 2) + 'px';
}

// 3. Mobil Sidebar ve Backdrop Yönetimi (Kesin Çözüm)
// Mobilde menü açılınca arka planın kararması ve tıklayınca kapanması
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const mobileMenuBtn = document.querySelector('.mobile-menu-btn'); // Eğer HTML'de varsa

if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener('click', function() {
        closeMobileSidebar();
    });
}

// Global fonksiyon olarak tanımlayalım (HTML'den çağrılabilsin)
window.openMobileSidebar = function() {
    document.getElementById('sidebar').classList.add('open');
    if (sidebarBackdrop) sidebarBackdrop.classList.add('open');
};

window.closeMobileSidebar = function() {
    document.getElementById('sidebar').classList.remove('open');
    if (sidebarBackdrop) sidebarBackdrop.classList.remove('open');
};

// 4. Global Hata Yakalayıcı (Sessiz Hataları Göster)
// "Çalışmıyor" dediğiniz durumların sebebini anlamak için
window.addEventListener('error', function(event) {
    console.error('Sistem Hatası:', event.error);
    // Sadece kritik hatalarda kullanıcıyı uyar, her şeyde değil
    if (event.error && event.error.message && event.error.message.includes('fetch')) {
        showToast('Bağlantı hatası oluştu', 'error');
    }
});

// 5. Veri Bütünlüğü Kontrolü (Init Sonrası)
// Sayfa yüklendiğinde eski localStorage verisi varsa uyarabilir veya temizleyebiliriz.
// Ancak biz tamamen API'ye geçtiğimiz için sadece bağlantıyı test edelim.
document.addEventListener('DOMContentLoaded', function() {
    // İnternet bağlantısı kontrolü
    if (!navigator.onLine) {
        showToast('İnternet bağlantısı yok! Veriler kaydedilemeyebilir.', 'warning');
    }
    
    window.addEventListener('online', () => showToast('İnternet bağlantısı geldi.', 'success'));
    window.addEventListener('offline', () => showToast('İnternet bağlantısı koptu.', 'error'));
});

// 6. Sayısal Alan Kontrolü (Fiyat ve Miktar için sadece sayı girilsin)
document.addEventListener('input', function(e) {
    // Miktar veya Vergi alanları için
    if (e.target.id === 'inTax' || e.target.id === 'clTax') {
        let val = parseInt(e.target.value);
        if (val < 0) e.target.value = 0;
        if (val > 100) e.target.value = 100;
    }
});

// =============================================
// SON KONTROL VE BAŞLATMA
// =============================================
// Eğer init fonksiyonu önceki parçalarda çalışmadıysa burada tetikle
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    // Zaten yüklendiyse ve veriler boşsa tekrar dene
    if (typeof db !== 'undefined' && db.proposals.length === 0) {
        console.log('Veriler geç yüklendi, tekrar başlatılıyor...');
        setTimeout(() => db.init(), 500);
    }
}
// =============================================
// PARÇA 8: EKSİK KALAN AI VE MODAL ETKİLEŞİMLERİ
// =============================================

// 1. EKSİK AI FONKSİYONU: Hizmet Açıklamasını İyileştir (Sparkle Button)
// Parça 1'deki 'ai' nesnesine bu fonksiyonu sonradan ekliyoruz.
ai.improveDescription = async function(idx) {
    // Editördeki ilgili hizmeti bul
    const service = editor.data.services[idx];
    const currentText = service.desc || '';
    const serviceName = service.name || '';
    
    if (!currentText && !serviceName) {
        return showToast('Önce hizmet adı veya açıklama girin', 'warning');
    }

    // Butonu yükleniyor moduna al
    const btn = document.getElementById(`sparkle-btn-${idx}`);
    if (!btn) return;
    
    const originalContent = btn.innerHTML;
    btn.innerHTML = '⏳'; // Loading ikonu
    btn.disabled = true;

    const prompt = `Film prodüksiyon teklifi için aşağıdaki hizmet açıklamasını profesyonel, ikna edici ve özlü bir şekilde Türkçe olarak yeniden yaz.
    Hizmet Adı: ${serviceName}
    Mevcut Açıklama: ${currentText || '(boş)'}
    Sadece yeni açıklama metnini yaz, tırnak işareti kullanma.`;

    try {
        // Mevcut callGemini fonksiyonunu kullan
        const result = await this.callGemini(prompt);
        const improvedText = result.trim().replace(/^["']|["']$/g, '');
        
        // Veriyi ve Arayüzü Güncelle
        editor.updateSvc(idx, 'desc', improvedText);
        
        // Input alanını da güncelle (Gecikme olmaması için manuel set)
        const inputEl = document.getElementById(`desc-input-${idx}`);
        if(inputEl) inputEl.value = improvedText;
        
        showToast('Açıklama iyileştirildi ✨', 'ai');
        
    } catch (error) {
        console.error('AI Error:', error);
        showToast('İyileştirme yapılamadı', 'error');
    } finally {
        // Butonu eski haline getir
        btn.innerHTML = originalContent;
        btn.disabled = false;
    }
};

// 2. MODAL DIŞINA TIKLAYINCA KAPATMA
// Orijinal koddaki bu özellik, kullanıcı deneyimi için kritiktir.
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function(e) {
        // Sadece gri alana tıklanırsa kapat, içeriğe tıklanırsa kapatma
        if (e.target === overlay) {
            if (overlay.id === 'aiModal' && !ai.isLoading) ai.closeModal();
            else if (overlay.id === 'settingsModal') settings.close();
            else if (overlay.id === 'clientModal') clients.closeModal();
            else if (overlay.id === 'confirmModal') confirmModal.close();
        }
    });
});

// 3. SERVICE WORKER (PWA) DESTEĞİ
// Orijinal kodun en sonunda yorum satırı halindeydi, isteğe bağlı aktif edilebilir.
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // sw.js dosyası varsa kaydeder, yoksa hata vermez sessiz kalır
        navigator.serviceWorker.register('/sw.js').catch(() => {}); 
    });
}

// 4. BAŞLANGIÇ YÜKLEME EKRANI (Varsa kapat)
// Bazı tarayıcılarda sayfa yüklendiğinde stil bozuk görünmemesi için
window.addEventListener('load', () => {
    document.body.classList.add('loaded');
});

// =============================================
// SİSTEM TAMAMLANDI
// =============================================
console.log("✅ Parça 8 Yüklendi: AI İyileştirme ve Modal Eventleri Aktif.");