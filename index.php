<?php
session_start();

// Oturum kontrolü: Giriş yapmamışsa login sayfasına at
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}
?>
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <title>OM Film | Pro Yönetim Sistemi v3</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <meta name="theme-color" content="#0e0e10">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Montserrat:wght@400;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <div id="aiModal" class="modal-overlay">
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-icon ai">✨</div>
                <h2 class="modal-title">AI Taslak Oluşturucu</h2>
            </div>
            <p class="modal-desc">Proje detaylarını girin, yapay zeka taslağı hazırlasın.</p>
            <div class="modal-body">
                <div class="form-group">
                    <textarea id="aiPrompt" placeholder="Örn: Bir kozmetik markası için 3 günlük reklam çekimi..."></textarea>
                </div>
            </div>
            <div class="modal-actions">
                <button class="btn btn-secondary" onclick="ai.closeModal()">İptal</button>
                <button class="btn btn-primary" style="background: var(--ai-color)" onclick="ai.generateDraft()" id="aiSubmitBtn">
                    <span id="aiBtnText">✨ Oluştur</span>
                </button>
            </div>
        </div>
    </div>

    <div id="settingsModal" class="modal-overlay">
        <div class="modal-content">
            <div class="modal-header">
                <h2 class="modal-title">Ayarlar</h2>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label class="form-label">API Anahtarı (Google Gemini)</label>
                    <input type="password" id="apiKeyInput" placeholder="API Key">
                </div>
                <div class="form-group">
                    <label class="form-label">Varsayılan KDV (%)</label>
                    <input type="number" id="defaultTaxRate" value="20">
                </div>
            </div>
            <div class="modal-actions">
                <button class="btn btn-secondary" onclick="settings.close()">İptal</button>
                <button class="btn btn-primary" onclick="settings.save()">Kaydet</button>
            </div>
        </div>
    </div>

    <div id="clientModal" class="modal-overlay">
        <div class="modal-content">
            <div class="modal-header">
                <h2 class="modal-title" id="clientModalTitle">Müşteri Düzenle</h2>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label class="form-label required">Müşteri Adı</label>
                    <input type="text" id="clName">
                </div>
                <div class="form-group">
                    <label class="form-label">İletişim</label>
                    <textarea id="clContact" rows="2"></textarea>
                </div>
                <div class="form-group">
                    <label class="form-label">Logo</label>
                    <div class="logo-upload-box">
                         <div id="clLogoPreview" class="logo-preview"></div>
                         <button class="btn btn-secondary btn-sm" onclick="document.getElementById('clLogoInput').click()">Logo Seç</button>
                         <input type="file" id="clLogoInput" style="display:none" onchange="clients.handleLogoUpload(this)">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">KDV (%)</label>
                    <input type="number" id="clTax">
                </div>
                <div class="form-group">
                    <label class="form-label">Footer Metni</label>
                    <input type="text" id="clFooter">
                </div>
            </div>
            <div class="modal-actions">
                <button class="btn btn-secondary" onclick="clients.closeModal()">İptal</button>
                <button class="btn btn-primary" onclick="clients.save()">Kaydet</button>
            </div>
        </div>
    </div>

    <div id="confirmModal" class="modal-overlay">
        <div class="modal-content" style="max-width: 380px;">
            <h2 class="modal-title" id="confirmModalTitle">Emin misiniz?</h2>
            <p class="modal-desc" id="confirmModalDesc">Bu işlem geri alınamaz.</p>
            <div class="modal-actions">
                <button class="btn btn-secondary" onclick="confirmModal.close()">İptal</button>
                <button class="btn btn-danger" onclick="confirmModal.confirm()">Sil</button>
            </div>
        </div>
    </div>

    <nav class="sidebar" id="sidebar">
        <img src="https://www.mehame.com/wp-content/uploads/2026/01/om-film-white.svg" class="sidebar-logo" alt="OM Film" onclick="switchView('dashboard')">
        
        <div class="nav-group">
            <button class="nav-btn active" id="btn-dash" onclick="switchView('dashboard')" data-tooltip="Teklifler">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            </button>
            <button class="nav-btn" id="btn-clients" onclick="switchView('clients')" data-tooltip="Müşteriler">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
            </button>
            <button class="nav-btn" id="btn-new" onclick="newProposal()" data-tooltip="Yeni Teklif">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            </button>
        </div>

        <div class="nav-sep"></div>

        <div class="sidebar-footer">
            <button class="nav-btn" onclick="settings.open()" data-tooltip="Ayarlar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
            </button>
            
            <a href="logout.php" class="nav-btn" data-tooltip="Çıkış Yap" style="color: var(--danger);">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            </a>
        </div>
    </nav>

    <main class="main-content">
        <div id="view-dashboard" class="active">
            <header class="dash-header">
                <div class="dash-title-group">
                    <h2>Teklifler</h2>
                    <p>Projelerinizi yönetin</p>
                </div>
                <div class="search-container">
                    <input type="text" class="search-bar" id="searchInput" placeholder="Ara..." oninput="dash.search(this.value)">
                </div>
            </header>
            <div id="proposalGrid" class="grid"></div>
        </div>

        <div id="view-clients">
            <header class="dash-header">
                <div class="dash-title-group">
                    <h2>Müşteriler</h2>
                </div>
                <button class="btn btn-primary" onclick="clients.openModal()">+ Yeni Müşteri</button>
            </header>
            <div id="clientsGrid" class="grid"></div>
        </div>

        <div id="view-editor">
            <aside class="editor-panel">
                <header class="panel-header">
                    <span class="panel-title">Teklif Düzenle</span>
                    <button onclick="switchView('dashboard')" class="close-btn">Kapat</button>
                </header>
                <div class="panel-content">
                    <button class="btn btn-ai" onclick="ai.openModal()">✨ AI Taslak Oluştur</button>
                    <div class="action-buttons">
                        <button class="btn btn-primary" onclick="editor.save()">Kaydet</button>
                        <button class="btn btn-secondary" onclick="editor.print()">PDF / Yazdır</button>
                    </div>

                    <div class="form-section">
                        <div class="form-group">
                            <label class="form-label">Müşteri</label>
                            <input type="text" id="inClient" list="clientList" oninput="editor.handleClientInput(this.value)" placeholder="Müşteri Seç...">
                            <datalist id="clientList"></datalist>
                        </div>
                         <div id="propClientDetails" style="display:none; margin-top:10px; padding:10px; background:rgba(0,0,0,0.2); border-radius:8px;">
                            <div id="propClientLogo" class="logo-preview" style="width:40px; height:40px; margin-bottom:5px;"></div>
                            <textarea id="inClientContact" rows="2" class="form-control" placeholder="İletişim bilgileri..."></textarea>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Başlık</label>
                            <input type="text" id="inTitle">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Tarih</label>
                            <input type="text" id="inDate">
                        </div>
                    </div>

                    <div class="form-section">
                         <div class="switch-wrapper">
                            <label class="switch">
                                <input type="checkbox" id="inExtraCol" onchange="editor.toggleExtraCol()">
                                <span class="slider"></span>
                            </label>
                            <span class="switch-label">Ek Sütun (Süre vb.)</span>
                        </div>
                         <div id="extraHeadGroup" style="display:none; margin-top:10px;">
                            <input type="text" id="headExtra" value="Süre / Yöntem" placeholder="Sütun Başlığı">
                        </div>
                    </div>

                    <div class="form-section">
                         <div class="switch-wrapper">
                            <label class="switch">
                                <input type="checkbox" id="inTaxEnabled" checked onchange="editor.render()">
                                <span class="slider"></span>
                            </label>
                            <span class="switch-label">KDV Dahil</span>
                        </div>
                        <div class="form-group">
                            <input type="number" id="inTax" value="20" style="width:80px"> <span style="font-size:12px">%</span>
                        </div>
                        
                        <div id="svcList" class="svc-list"></div>
                        <button class="btn btn-add" onclick="editor.addSvc()">+ Kalem Ekle</button>
                    </div>

                    <div class="form-section">
                        <div class="switch-wrapper">
                            <label class="switch">
                                <input type="checkbox" id="inShowNote" onchange="editor.toggleNote()">
                                <span class="slider"></span>
                            </label>
                            <span class="switch-label">Not Ekle</span>
                        </div>
                        <textarea id="inNote" style="display:none; margin-top:10px;" rows="3" placeholder="Notlar..."></textarea>
                        
                        <div class="form-group" style="margin-top:15px;">
                            <label class="form-label">Yasal Metin</label>
                            <textarea id="inLegal" rows="3"></textarea>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Footer</label>
                            <input type="text" id="inFooter">
                        </div>
                    </div>
                </div>
            </aside>
            <div class="preview-wrapper" id="previewRoot"></div>
        </div>
    </main>

    <div id="toast" class="toast">
        <div class="toast-content"><span class="toast-message"></span></div>
    </div>

    <datalist id="svcSuggestions"></datalist>

    <template id="tpl-page">
        <div class="a4-page">
            <div class="page-inner">
                <header class="pdf-header">
                    <div class="pdf-brand"><img src="https://www.mehame.com/wp-content/uploads/2026/01/omfilm-yeni-logo-big.png" class="pdf-logo"></div>
                    <div class="pdf-client-section">
                        <img class="pdf-client-logo" style="display:none">
                        <div class="pdf-client-name"><span class="d-client"></span></div>
                        <div class="pdf-client-address"></div>
                        <div class="pdf-date"><span class="d-date"></span></div>
                    </div>
                </header>
                <div class="page-content"></div>
                <footer class="page-footer">
                    <div class="footer-left"><span class="footer-company">OM Film</span><span class="d-footer"></span></div>
                    <div class="footer-right"><span class="page-num"></span></div>
                </footer>
            </div>
        </div>
    </template>
<script src="js/ui.js"></script>
<script src="js/api.js"></script>
<script src="js/pdf_render.js"></script>
<script src="js/main.js"></script>  
</body>
</html>
