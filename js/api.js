/**
 * OM Film Pro - API Servisi
 * Sunucu ile veri alışverişini yönetir.
 */
const OM_API = {
    baseUrl: 'api', // API klasörünün yolu

    async request(endpoint, method = 'GET', data = null) {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            }
        };

        if (data) options.body = JSON.stringify(data);

        try {
            const response = await fetch(`${this.baseUrl}/${endpoint}`, options);
            
            // Oturum dolduysa login'e at
            if (response.status === 401) {
                window.location.href = 'login.php';
                return null;
            }

            if (!response.ok) throw new Error(`HTTP Hata: ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error('API Bağlantı Hatası:', error);
            throw error;
        }
    },

    // Tüm Verileri Çek
    async getAllData() {
        return this.request('get_data.php');
    },

    // Teklif İşlemleri
    async saveProposal(proposal) {
        return this.request('save_proposal.php?type=proposal', 'POST', proposal);
    },
    async deleteProposal(id) {
        return this.request('delete_item.php', 'POST', { type: 'proposal', id });
    },

    // Müşteri İşlemleri
    async saveClient(client) {
        return this.request('save_proposal.php?type=client', 'POST', client);
    },
    async deleteClient(id) {
        return this.request('delete_item.php', 'POST', { type: 'client', id });
    }
};