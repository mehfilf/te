/**
 * OM Film Pro - UI Kütüphanesi
 * Toast mesajları ve Modal yönetimi.
 */
const OM_UI = {
    toastTimeout: null,

    // 1. Toast Bildirim Göster
    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        if (!toast) return;

        // İçeriği güncelle
        const msgEl = toast.querySelector('.toast-message');
        if (msgEl) msgEl.textContent = message;
        
        // İkonu güncelle (Opsiyonel, CSS ile de yapılabilir)
        const iconEl = toast.querySelector('.toast-icon');
        if (iconEl) {
            // Basit ikon değişimi
            iconEl.style.color = type === 'error' ? 'var(--danger)' : 
                                 type === 'warning' ? 'var(--warning)' : 
                                 type === 'ai' ? 'var(--ai-color)' : 'var(--success)';
        }

        // Sınıfları ayarla ve göster
        toast.className = `toast show ${type}`;
        
        // Varsa eski zamanlayıcıyı temizle
        if (this.toastTimeout) clearTimeout(this.toastTimeout);
        
        // 3.5 saniye sonra gizle
        this.toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 3500);
    },

    // 2. Modal Aç
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            modal.style.visibility = 'visible'; // Güvenlik için
            modal.style.opacity = '1';
            
            // İlk inputa odaklan
            const input = modal.querySelector('input, textarea');
            if (input) setTimeout(() => input.focus(), 100);
        }
    },

    // 3. Modal Kapat
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            setTimeout(() => {
                if(!modal.classList.contains('active')) {
                    modal.style.visibility = 'hidden';
                }
            }, 300); // CSS transition süresi kadar bekle
        }
    },

    // 4. Onay Penceresi (Confirm)
    showConfirm(title, desc, onConfirm) {
        const modal = document.getElementById('confirmModal');
        document.getElementById('confirmModalTitle').textContent = title;
        document.getElementById('confirmModalDesc').textContent = desc;
        
        // "Sil" butonunu bul ve olayını güncelle
        const confirmBtn = modal.querySelector('.btn-danger');
        // Eski event listenerları temizlemek için klonla
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
        
        newBtn.onclick = () => {
            onConfirm();
            this.closeModal('confirmModal');
        };
        
        this.openModal('confirmModal');
    },

    // 5. Boş Durum (Empty State) HTML'i
    getEmptyStateHTML(type) {
        const icons = {
            search: '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
            proposal: '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>',
            client: '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>'
        };

        const messages = {
            search: { title: 'Sonuç Bulunamadı', desc: 'Arama kriterlerinize uygun kayıt yok.', action: 'DashboardController.render("")', btn: 'Aramayı Temizle' },
            proposal: { title: 'Henüz Teklif Yok', desc: 'Yeni bir teklif oluşturarak başlayın.', action: 'newProposal()', btn: '+ Yeni Teklif' },
            client: { title: 'Müşteri Listeniz Boş', desc: 'Müşterilerinizi ekleyerek teklifleri hızlandırın.', action: 'ClientManager.openModal()', btn: '+ Müşteri Ekle' }
        };

        const t = messages[type];
        return `
            <div class="empty-state">
                <div class="empty-state-icon" style="color:var(--text-dim); margin:0 auto 16px; opacity:0.5;">${icons[type]}</div>
                <div class="empty-state-title">${t.title}</div>
                <div class="empty-state-desc">${t.desc}</div>
                <button class="empty-state-btn" onclick="${t.action}">${t.btn}</button>
            </div>
        `;
    }
};

// Modal Dışına Tıklayınca Kapatma
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
    }
});