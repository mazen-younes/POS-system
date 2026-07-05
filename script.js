// ==========================================
// OLIVIA COFFEE POS System v3.0 - Complete JavaScript
// ENHANCED WITH PURCHASES, NET PROFIT, CASH PAYMENT
// FIXED: Sidebar toggle, Cash payment, Dashboard stats, Order payment
// ADDED: Theme color picker with full website application
// IMPROVED: Export functions for Reports, Purchases, Dashboard
// ==========================================

// Safe LocalStorage Wrappers
function safeGetItem(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
}
function safeSetItem(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
}
function safeRemoveItem(key) {
    try { localStorage.removeItem(key); } catch (e) {}
}

// Safe JSON Parse wrapper
function safeJSONParse(str, fallback) {
    if (!str) return fallback;
    try {
        return JSON.parse(str);
    } catch (e) {
        console.error("JSON Parse Error", e);
        return fallback;
    }
}

// --- State Management ---
let menuData = [];
let currentCategory = "";
let cart = [];
let usdToLbpRate = 90000;
let orderCounter = 1;
let currentItemForVariant = null;
let currentTable = 56;
let ordersList = [];
let purchasesList = [];
let currentReportFilter = 'today';
let addItemToOrderModal = null;
let addItemCurrentCategory = "";
let dayHistory = [];
let currentDay = null;
let dayStatus = 'active';
let showOnlyActiveOrders = false;
let pendingCashPayment = null;
let cashPaymentModal = null;
let orderDetailsModal = null;

// Chart instances
let revenueChartInstance = null;
let distributionChartInstance = null;

// Table numbers
const TABLE_NUMBERS = [56, 57, 69, 73, 75, 77, 85, 95, 98];

// Modals
let variantModal = null, receiptModal = null, customAlertModal = null;
let editOrderModal = null, productModal = null, categoryModal = null;
let editProductModal = null, dayHistoryModal = null, purchaseModal = null;
let alertConfirmCallback = null;
let editingOrderId = null;

// --- Theme Management ---
function applyTheme(theme) {
    if (!theme) return;
    
    // Remove all theme classes
    document.body.className = document.body.className
        .split(' ')
        .filter(cls => !cls.startsWith('theme-'))
        .join(' ');
    
    // Add the new theme class
    document.body.classList.add('theme-' + theme);
    
    // Save to localStorage
    safeSetItem('olivia_theme_color', theme);
    
    // Update active state on color picker buttons
    document.querySelectorAll('.theme-color-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.color === getThemeColor(theme)) {
            btn.classList.add('active');
        }
    });
}

function getThemeColor(themeName) {
    const colorMap = {
        'olive': '#556B2F',
        'darkblue': '#2C3E50',
        'brown': '#8B4513',
        'forest': '#4A6741',
        'purple': '#6B3FA0',
        'rose': '#B76E79',
        'beige': '#D4A373',
        'teal': '#2B5B84',
        'violet': '#8A2BE2',
        'seagreen': '#20B2AA',
        'orange': '#FF6B35',
        'red': '#C41E3A'
    };
    return colorMap[themeName] || '#556B2F';
}

function getThemeNameFromColor(color) {
    const colorMap = {
        '#556B2F': 'olive',
        '#2C3E50': 'darkblue',
        '#8B4513': 'brown',
        '#4A6741': 'forest',
        '#6B3FA0': 'purple',
        '#B76E79': 'rose',
        '#D4A373': 'beige',
        '#2B5B84': 'teal',
        '#8A2BE2': 'violet',
        '#20B2AA': 'seagreen',
        '#FF6B35': 'orange',
        '#C41E3A': 'red'
    };
    return colorMap[color] || 'olive';
}

// --- Navigation Function ---
function navigateTo(viewId) {
    document.querySelectorAll('.sidebar .nav-link').forEach(nav => nav.classList.remove('active'));
    const navLink = document.querySelector(`.sidebar .nav-link[data-target="${viewId}"]`);
    if (navLink) navLink.classList.add('active');
    
    document.querySelectorAll('.view-section').forEach(view => {
        view.classList.add('d-none');
        view.classList.remove('d-flex');
    });
    
    const targetView = document.getElementById(viewId);
    if (targetView) {
        targetView.classList.remove('d-none');
        if(viewId === 'view-new-order' || viewId === 'view-orders' || 
           viewId === 'view-products' || viewId === 'view-categories' || 
           viewId === 'view-purchases' || viewId === 'view-reports' || 
           viewId === 'view-settings') {
            targetView.classList.add('d-flex');
        }
    }
    
    if(viewId === 'view-orders') renderOrdersTable();
    else if (viewId === 'view-dashboard') updateDashboardStats();
    else if (viewId === 'view-products') {
        renderProductsTable('');
        const searchInput = document.getElementById('productsSearchInput');
        if (searchInput) searchInput.value = '';
    }
    else if (viewId === 'view-categories') {
        renderCategoriesTable('');
        const searchInput = document.getElementById('categoriesSearchInput');
        if (searchInput) searchInput.value = '';
    }
    else if (viewId === 'view-purchases') {
        renderPurchasesTable('');
        updatePurchaseStats();
        const searchInput = document.getElementById('purchasesSearchInput');
        if (searchInput) searchInput.value = '';
    }
    else if (viewId === 'view-reports') {
        renderReports();
        setTimeout(() => {
            updateRevenueChartWithPurchases();
        }, 100);
    } else if (viewId === 'view-settings') {
        updateSettingsInfo();
    }
}

// --- Sidebar Toggle Functions ---
function toggleSidebar() {
    const sidebar = document.getElementById('mainSidebar');
    if (!sidebar) return;
    
    // For mobile
    if (window.innerWidth <= 991.98) {
        sidebar.classList.toggle('open');
        const overlay = document.getElementById('sidebarOverlay');
        if (overlay) {
            overlay.classList.toggle('active');
        }
        return;
    }
    
    // For desktop - collapse/expand
    sidebar.classList.toggle('collapsed');
    const toggleBtn = document.getElementById('sidebarToggle');
    if (toggleBtn) {
        const icon = toggleBtn.querySelector('i');
        if (sidebar.classList.contains('collapsed')) {
            icon.className = 'bi bi-chevron-right';
        } else {
            icon.className = 'bi bi-chevron-left';
        }
    }
}

function closeSidebar() {
    const sidebar = document.getElementById('mainSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
}

// --- Setup Sidebar Event Listeners ---
function setupSidebar() {
    // Create overlay if it doesn't exist
    if (!document.getElementById('sidebarOverlay')) {
        const overlay = document.createElement('div');
        overlay.id = 'sidebarOverlay';
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);
    }
    
    // Desktop toggle
    const toggleBtn = document.getElementById('sidebarToggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleSidebar();
        });
    }
    
    // Mobile toggle
    const mobileToggle = document.getElementById('mobileSidebarToggle');
    if (mobileToggle) {
        mobileToggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleSidebar();
        });
    }
    
    // Overlay click to close
    const overlay = document.getElementById('sidebarOverlay');
    if (overlay) {
        overlay.addEventListener('click', closeSidebar);
    }
    
    // Close sidebar on navigation click (mobile)
    document.querySelectorAll('.sidebar .nav-link').forEach(link => {
        link.addEventListener('click', function() {
            if (window.innerWidth <= 991.98) {
                closeSidebar();
            }
        });
    });
    
    // Handle resize
    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(function() {
            const sidebar = document.getElementById('mainSidebar');
            if (window.innerWidth > 991.98 && sidebar) {
                sidebar.classList.remove('open');
                const overlay = document.getElementById('sidebarOverlay');
                if (overlay) overlay.classList.remove('active');
            }
        }, 250);
    });
}

// --- Theme Color Picker Setup ---
function setupThemeColorPicker() {
    const picker = document.getElementById('themeColorPicker');
    if (!picker) return;
    
    // Load saved theme
    const savedTheme = safeGetItem('olivia_theme_color');
    if (savedTheme) {
        applyTheme(savedTheme);
    }
    
    // Add click handlers to color buttons
    picker.querySelectorAll('.theme-color-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const color = this.dataset.color;
            const themeName = getThemeNameFromColor(color);
            applyTheme(themeName);
            
            // Update active state
            picker.querySelectorAll('.theme-color-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // Show confirmation
            showCustomAlert('Theme Updated', `Theme color changed successfully!`);
        });
    });
}

// --- Search Setup ---
function setupProductsSearch() {
    const searchInput = document.getElementById('productsSearchInput');
    const clearBtn = document.getElementById('clearProductsSearch');
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = this.value.trim().toLowerCase();
            renderProductsTable(query);
        });
    }
    
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            if (searchInput) {
                searchInput.value = '';
                renderProductsTable('');
                searchInput.focus();
            }
        });
    }
}

function setupCategoriesSearch() {
    const searchInput = document.getElementById('categoriesSearchInput');
    const clearBtn = document.getElementById('clearCategoriesSearch');
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = this.value.trim().toLowerCase();
            renderCategoriesTable(query);
        });
    }
    
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            if (searchInput) {
                searchInput.value = '';
                renderCategoriesTable('');
                searchInput.focus();
            }
        });
    }
}

function setupPurchasesSearch() {
    const searchInput = document.getElementById('purchasesSearchInput');
    const clearBtn = document.getElementById('clearPurchasesSearch');
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = this.value.trim().toLowerCase();
            renderPurchasesTable(query);
        });
    }
    
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            if (searchInput) {
                searchInput.value = '';
                renderPurchasesTable('');
                searchInput.focus();
            }
        });
    }
}

// --- Settings Info Update ---
function updateSettingsInfo() {
    const totalProducts = document.getElementById('settingsTotalProducts');
    const totalCategories = document.getElementById('settingsTotalCategories');
    const totalOrders = document.getElementById('settingsTotalOrders');
    
    if (totalProducts) {
        let count = 0;
        menuData.forEach(cat => {
            if (cat.items) count += cat.items.length;
        });
        totalProducts.textContent = count;
    }
    
    if (totalCategories) {
        totalCategories.textContent = menuData.length;
    }
    
    if (totalOrders) {
        totalOrders.textContent = ordersList.length;
    }
}

// --- Data Export/Import ---
window.exportAllData = function() {
    const data = {
        menu: menuData,
        orders: ordersList,
        purchases: purchasesList,
        settings: {
            usdToLbpRate: usdToLbpRate,
            orderCounter: orderCounter
        },
        dayHistory: dayHistory,
        currentDay: currentDay,
        dayStatus: dayStatus,
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `olivia-pos-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showCustomAlert('Export', 'Data exported successfully!');
}

window.importAllData = function() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const data = JSON.parse(event.target.result);
                
                customConfirm('This will replace ALL current data. Continue?', () => {
                    if (data.menu) {
                        menuData = data.menu;
                        saveMenuData();
                    }
                    if (data.orders) {
                        ordersList = data.orders;
                        safeSetItem('olivia_orders', JSON.stringify(ordersList));
                    }
                    if (data.purchases) {
                        purchasesList = data.purchases;
                        safeSetItem('olivia_purchases', JSON.stringify(purchasesList));
                    }
                    if (data.settings) {
                        if (data.settings.usdToLbpRate) {
                            usdToLbpRate = data.settings.usdToLbpRate;
                            safeSetItem('olivia_usd_rate', usdToLbpRate);
                            document.getElementById('settingsExchangeRate').value = usdToLbpRate;
                        }
                        if (data.settings.orderCounter) {
                            orderCounter = data.settings.orderCounter;
                        }
                    }
                    if (data.dayHistory) {
                        dayHistory = data.dayHistory;
                        saveDayHistory();
                    }
                    if (data.currentDay) {
                        currentDay = data.currentDay;
                    }
                    if (data.dayStatus) {
                        dayStatus = data.dayStatus;
                    }
                    
                    renderCategories();
                    renderProducts(currentCategory);
                    renderOrdersTable();
                    renderCategoriesTable('');
                    renderProductsTable('');
                    renderPurchasesTable('');
                    updatePurchaseStats();
                    updateDayDisplay();
                    updateActiveOrdersBadge();
                    updateDashboardStats();
                    updateSettingsInfo();
                    
                    showCustomAlert('Import', 'Data imported successfully!');
                });
            } catch (err) {
                showCustomAlert('Error', 'Error importing data: ' + err.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

window.backupData = function() {
    exportAllData();
    showCustomAlert('Backup', 'Backup created successfully!');
}

// --- Initialization ---
function init() {
    try {
        if (typeof bootstrap === 'undefined') {
            throw new Error("Bootstrap JS is not loaded. Please check your internet connection.");
        }

        // Initialize modals
        const elVar = document.getElementById('variantModal');
        if(elVar) variantModal = new bootstrap.Modal(elVar);
        
        const elRec = document.getElementById('receiptModal');
        if(elRec) receiptModal = new bootstrap.Modal(elRec);
        
        const elAlert = document.getElementById('customAlertModal');
        if(elAlert) customAlertModal = new bootstrap.Modal(elAlert);
        
        const elEdit = document.getElementById('editOrderModal');
        if(elEdit) editOrderModal = new bootstrap.Modal(elEdit);
        
        const elProd = document.getElementById('productModal');
        if(elProd) productModal = new bootstrap.Modal(elProd);
        
        const elCat = document.getElementById('categoryModal');
        if(elCat) categoryModal = new bootstrap.Modal(elCat);
        
        const elEditProd = document.getElementById('editProductModal');
        if(elEditProd) editProductModal = new bootstrap.Modal(elEditProd);
        
        const elAddItem = document.getElementById('addItemToOrderModal');
        if(elAddItem) addItemToOrderModal = new bootstrap.Modal(elAddItem);
        
        const elDayHistory = document.getElementById('dayHistoryModal');
        if(elDayHistory) dayHistoryModal = new bootstrap.Modal(elDayHistory);
        
        const elCash = document.getElementById('cashPaymentModal');
        if(elCash) cashPaymentModal = new bootstrap.Modal(elCash);
        
        const elOrderDetails = document.getElementById('orderDetailsModal');
        if(elOrderDetails) orderDetailsModal = new bootstrap.Modal(elOrderDetails);
        
        const elPurchase = document.getElementById('purchaseModal');
        if(elPurchase) purchaseModal = new bootstrap.Modal(elPurchase);
        
        // Setup sidebar
        setupSidebar();
        
        // Setup theme color picker
        setupThemeColorPicker();
        
        // Setup search bars
        setupProductsSearch();
        setupCategoriesSearch();
        setupPurchasesSearch();
        
        // Load data
        loadSettings();
        loadDayManagement();
        loadMenuData();
        loadPurchases();
        renderTableMenu();
        
        if(menuData.length > 0) {
            currentCategory = menuData[0].category;
            renderCategories();
            renderProducts(currentCategory);
        }
        
        // Load cart
        const savedCart = safeGetItem('olivia_cart');
        const parsedCart = safeJSONParse(savedCart, null);
        if (Array.isArray(parsedCart)) cart = parsedCart;
        else { cart = []; safeRemoveItem('olivia_cart'); }
        
        // Load active orders
        const savedOrders = safeGetItem('olivia_orders');
        const parsedOrders = safeJSONParse(savedOrders, null);
        if (Array.isArray(parsedOrders)) {
            ordersList = parsedOrders;
            orderCounter = ordersList.length > 0 ? Math.max(...ordersList.map(o => o.id)) + 1 : 1;
        } else {
            ordersList = []; safeRemoveItem('olivia_orders');
        }
        
        const elOrderNum = document.getElementById('orderNumber');
        if (elOrderNum) elOrderNum.innerText = `#${orderCounter.toString().padStart(3, '0')}`;
        
        updateCartUI();
        updateDateTime();
        setInterval(updateDateTime, 1000);
        
        setupEventListeners();
        setupReportFilters();
        setupPurchaseFormListeners();
        updateDayDisplay();
        updateActiveOrdersBadge();
        
        // Apply dark mode if saved
        const savedTheme = safeGetItem('olivia_theme');
        if(savedTheme === 'dark') {
            document.body.setAttribute('data-theme', 'dark');
            const toggle = document.getElementById('darkModeToggle');
            if(toggle) toggle.innerHTML = '<i class="bi bi-sun-fill"></i>';
            const toggleSettings = document.getElementById('darkModeToggleSettings');
            if(toggleSettings) toggleSettings.innerHTML = '<i class="bi bi-sun-fill me-2"></i> Light Mode';
        }
        
        // Initialize charts after load
        setTimeout(() => {
            updateDashboardStats();
            updatePurchaseStats();
            updateSettingsInfo();
            renderPurchasesTable('');
            updateRevenueChartWithPurchases();
        }, 500);
        
        console.log('OLIVIA COFFEE POS v3.0 Enhanced initialized successfully!');
        
    } catch(err) {
        console.error("Initialization error:", err);
        showCustomAlert('Error', 'Init Error: ' + err.message);
    }
}

// --- Purchases Functions ---
function loadPurchases() {
    const saved = safeGetItem('olivia_purchases');
    const parsed = safeJSONParse(saved, null);
    if (Array.isArray(parsed)) {
        purchasesList = parsed;
    } else {
        purchasesList = [];
        safeRemoveItem('olivia_purchases');
    }
}

function savePurchases() {
    safeSetItem('olivia_purchases', JSON.stringify(purchasesList));
}

function getTodayPurchases() {
    const today = new Date().toISOString().split('T')[0];
    return purchasesList.filter(p => p.date === today);
}

function getMonthPurchases() {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    return purchasesList.filter(p => {
        const d = new Date(p.date + 'T00:00:00');
        return d.getMonth() === month && d.getFullYear() === year;
    });
}

function calculateTotalPurchases(purchases) {
    return purchases.reduce((sum, p) => sum + (p.total || 0), 0);
}

// --- Active Orders ---
function getActiveOrdersCount() {
    return ordersList.filter(o => {
        const isActive = o.status === 'Hold' || o.status === 'Unpaid' || 
                        (o.status && !o.status.includes('Paid'));
        return isActive;
    }).length;
}

function getActiveOrders() {
    return ordersList.filter(o => {
        const isActive = o.status === 'Hold' || o.status === 'Unpaid' || 
                        (o.status && !o.status.includes('Paid'));
        return isActive;
    });
}

function updateActiveOrdersBadge() {
    const count = getActiveOrdersCount();
    const badge = document.getElementById('activeOrdersBadge');
    const filterBadge = document.getElementById('activeOrdersFilterBadge');
    
    if (badge) {
        if (count > 0) {
            badge.style.display = 'inline-block';
            badge.textContent = count;
        } else {
            badge.style.display = 'none';
        }
    }
    
    if (filterBadge) {
        filterBadge.textContent = count;
    }
}

// --- Day Management ---
function loadDayManagement() {
    const savedDay = safeGetItem('olivia_current_day');
    if (savedDay) {
        const data = safeJSONParse(savedDay, null);
        if (data) {
            currentDay = data.date;
            dayStatus = data.status || 'active';
        }
    }
    if (!currentDay) {
        currentDay = new Date().toISOString().split('T')[0];
        dayStatus = 'active';
        saveDayManagement();
    }
    
    const savedHistory = safeGetItem('olivia_day_history');
    const parsedHistory = safeJSONParse(savedHistory, null);
    if (Array.isArray(parsedHistory)) {
        dayHistory = parsedHistory;
    } else {
        dayHistory = [];
        safeRemoveItem('olivia_day_history');
    }
}

function saveDayManagement() {
    safeSetItem('olivia_current_day', JSON.stringify({
        date: currentDay,
        status: dayStatus
    }));
}

function saveDayHistory() {
    safeSetItem('olivia_day_history', JSON.stringify(dayHistory));
}

function updateDayDisplay() {
    const display = document.getElementById('currentDayDisplay');
    if (display) {
        const date = new Date(currentDay + 'T00:00:00');
        display.innerText = date.toLocaleDateString('en-GB', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
    
    const badge = document.getElementById('dayStatusBadge');
    if (badge) {
        if (dayStatus === 'active') {
            badge.innerText = '🟢 Active';
            badge.className = 'badge bg-success';
        } else {
            badge.innerText = '🔴 Closed';
            badge.className = 'badge bg-danger';
        }
    }
}

function getOrdersForDay(date) {
    return ordersList.filter(o => o.dateStr === date);
}

function getPurchasesForDay(date) {
    return purchasesList.filter(p => p.date === date);
}

function calculateDayRevenue(orders) {
    let totalUSD = 0;
    let totalLBP = 0;
    orders.forEach(o => {
        totalUSD += o.total || 0;
        totalLBP += (o.total || 0) * usdToLbpRate;
    });
    return { totalUSD, totalLBP };
}

// --- Start New Day ---
window.startNewDay = function() {
    const today = new Date().toISOString().split('T')[0];
    
    if (dayStatus === 'active' && currentDay !== today) {
        const currentOrders = getOrdersForDay(currentDay);
        const currentPurchases = getPurchasesForDay(currentDay);
        const revenue = calculateDayRevenue(currentOrders);
        const purchasesTotal = calculateTotalPurchases(currentPurchases);
        
        dayHistory.push({
            date: currentDay,
            orders: currentOrders.length,
            revenueUSD: revenue.totalUSD,
            revenueLBP: revenue.totalLBP,
            purchasesUSD: purchasesTotal,
            netProfit: revenue.totalUSD - purchasesTotal,
            status: 'closed'
        });
        saveDayHistory();
    }
    
    const existingDay = dayHistory.find(d => d.date === today);
    if (existingDay && existingDay.status === 'closed') {
        customConfirm(`Day ${today} is already closed. Open it again?`, () => {
            currentDay = today;
            dayStatus = 'active';
            saveDayManagement();
            updateDayDisplay();
            showCustomAlert("Success", `Day ${today} opened successfully!`);
        });
        return;
    }
    
    currentDay = today;
    dayStatus = 'active';
    saveDayManagement();
    updateDayDisplay();
    showCustomAlert("Success", `New day started: ${today}`);
    renderReports();
}

// --- End Day ---
window.endDay = function() {
    if (dayStatus === 'closed') {
        showCustomAlert("Notice", "This day is already closed.");
        return;
    }
    
    const orders = getOrdersForDay(currentDay);
    const purchases = getPurchasesForDay(currentDay);
    
    if (orders.length === 0 && purchases.length === 0) {
        customConfirm(`No activity found for ${currentDay}. Close day anyway?`, () => {
            dayStatus = 'closed';
            saveDayManagement();
            updateDayDisplay();
            showCustomAlert("Day Closed", `Day ${currentDay} has been closed.`);
        });
        return;
    }
    
    const revenue = calculateDayRevenue(orders);
    const purchasesTotal = calculateTotalPurchases(purchases);
    const netProfit = revenue.totalUSD - purchasesTotal;
    
    customConfirm(
        `Close day ${currentDay}?\n\n` +
        `📊 Orders: ${orders.length}\n` +
        `💰 Revenue: $${revenue.totalUSD.toFixed(2)}\n` +
        `🛒 Purchases: $${purchasesTotal.toFixed(2)}\n` +
        `📈 Net Profit: $${netProfit.toFixed(2)}\n\n` +
        `This will save the day to history.`,
        () => {
            dayHistory.push({
                date: currentDay,
                orders: orders.length,
                revenueUSD: revenue.totalUSD,
                revenueLBP: revenue.totalLBP,
                purchasesUSD: purchasesTotal,
                netProfit: netProfit,
                status: 'closed'
            });
            saveDayHistory();
            
            dayStatus = 'closed';
            saveDayManagement();
            updateDayDisplay();
            showCustomAlert("Day Closed", `Day ${currentDay} has been closed and saved to history.`);
            renderReports();
        }
    );
}

// --- View Day History ---
window.viewDayHistory = function() {
    const body = document.getElementById('dayHistoryBody');
    if (!body) return;
    
    body.innerHTML = '';
    
    if (dayHistory.length === 0) {
        body.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No day history available.</td></tr>`;
    } else {
        const sorted = [...dayHistory].sort((a, b) => b.date.localeCompare(a.date));
        
        sorted.forEach(day => {
            const netProfit = (day.netProfit !== undefined) ? day.netProfit : (day.revenueUSD - (day.purchasesUSD || 0));
            body.innerHTML += `
                <tr>
                    <td>${new Date(day.date + 'T00:00:00').toLocaleDateString('en-GB', { 
                        weekday: 'short', 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                    })}</td>
                    <td>${day.orders}</td>
                    <td class="fw-bold">$${day.revenueUSD.toFixed(2)}</td>
                    <td>${day.revenueLBP ? day.revenueLBP.toLocaleString() : (day.revenueUSD * usdToLbpRate).toLocaleString()} LBP</td>
                    <td>$${(day.purchasesUSD || 0).toFixed(2)}</td>
                    <td class="fw-bold ${netProfit >= 0 ? 'text-success' : 'text-danger'}">$${netProfit.toFixed(2)}</td>
                    <td><span class="badge ${day.status === 'closed' ? 'bg-danger' : 'bg-success'}">${day.status}</span></td>
                </tr>
            `;
        });
    }
    
    if (dayHistoryModal) dayHistoryModal.show();
}

// --- Data Management ---
function loadMenuData() {
    const savedMenu = safeGetItem('olivia_menu_v2');
    const parsedMenu = safeJSONParse(savedMenu, null);
    if (Array.isArray(parsedMenu) && parsedMenu.length > 0) {
        menuData = parsedMenu;
    } else {
        if (typeof defaultMenuData !== 'undefined') {
            menuData = JSON.parse(JSON.stringify(defaultMenuData));
        } else {
            console.error('defaultMenuData not found!');
            menuData = [];
        }
        saveMenuData();
    }
}

function saveMenuData() { 
    safeSetItem('olivia_menu_v2', JSON.stringify(menuData)); 
}

window.resetSystemData = function() {
    customConfirm("⚠️ Are you sure you want to FACTORY RESET the menu? All custom products will be lost.", () => {
        safeRemoveItem('olivia_menu_v2');
        loadMenuData();
        renderCategories();
        if(menuData.length > 0) {
            currentCategory = menuData[0].category;
            renderProducts(currentCategory);
        }
        renderCategoriesTable('');
        renderProductsTable('');
        updateSettingsInfo();
        showCustomAlert("Success", "Menu data reset to defaults.");
    });
}

window.confirmClearAllOrders = function() {
    customConfirm("⚠️ Delete ALL order history? This cannot be undone.", () => {
        ordersList = [];
        safeSetItem('olivia_orders', JSON.stringify(ordersList));
        renderOrdersTable();
        updateActiveOrdersBadge();
        updateDashboardStats();
        updateSettingsInfo();
        showCustomAlert("Success", "All orders cleared.");
    });
}

window.confirmClearAllPurchases = function() {
    customConfirm("⚠️ Delete ALL purchase history? This cannot be undone.", () => {
        purchasesList = [];
        safeSetItem('olivia_purchases', JSON.stringify(purchasesList));
        renderPurchasesTable('');
        updatePurchaseStats();
        updateDashboardStats();
        updateSettingsInfo();
        showCustomAlert("Success", "All purchases cleared.");
    });
}

function loadSettings() {
    const savedRate = safeGetItem('olivia_usd_rate');
    if(savedRate && !isNaN(parseFloat(savedRate))) {
        usdToLbpRate = parseFloat(savedRate);
        const el = document.getElementById('settingsExchangeRate');
        if (el) el.value = usdToLbpRate;
    }
}

// ============================================================
// ENHANCED EXPORT FUNCTIONS
// ============================================================

// --- Export Dashboard Report (Excel) ---
window.exportDashboardReport = function() {
    try {
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const today = dateStr;
        
        // Get today's data
        const todayOrders = ordersList.filter(o => o.dateStr === today && o.status && o.status.includes('Paid'));
        const todayPurchases = getTodayPurchases();
        const totalRevenue = todayOrders.reduce((sum, o) => sum + (o.total || 0), 0);
        const totalPurchases = calculateTotalPurchases(todayPurchases);
        const netProfit = totalRevenue - totalPurchases;
        
        const wb = XLSX.utils.book_new();
        
        // Summary Sheet
        const summaryData = [
            ['OLIVIA COFFEE LOUNGE - DASHBOARD REPORT'],
            [''],
            ['Report Generated:', now.toLocaleString()],
            ['Date:', today],
            [''],
            ['DAILY SUMMARY'],
            ['Metric', 'Value (USD)', 'Value (LBP)'],
            ['Total Revenue', totalRevenue.toFixed(2), (totalRevenue * usdToLbpRate).toLocaleString()],
            ['Total Orders', todayOrders.length, ''],
            ['Total Purchases', totalPurchases.toFixed(2), (totalPurchases * usdToLbpRate).toLocaleString()],
            ['Net Profit', netProfit.toFixed(2), (netProfit * usdToLbpRate).toLocaleString()],
            ['Profit Margin', totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) + '%' : '0%', ''],
            [''],
            ['Exchange Rate:', `1 USD = ${usdToLbpRate.toLocaleString()} LBP`]
        ];
        const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
        wsSummary['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 25 }];
        XLSX.utils.book_append_sheet(wb, wsSummary, 'Dashboard');
        
        // Today's Orders
        if (todayOrders.length > 0) {
            const ordersData = [
                ['Time', 'Type', 'Table', 'Items', 'Total (USD)', 'Status']
            ];
            todayOrders.forEach(o => {
                const itemCount = o.items ? o.items.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0;
                ordersData.push([
                    o.timeStr || '',
                    o.type || 'Dine In',
                    'Table ' + (o.table || '1'),
                    itemCount,
                    (o.total || 0).toFixed(2),
                    o.status || ''
                ]);
            });
            const wsOrders = XLSX.utils.aoa_to_sheet(ordersData);
            wsOrders['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 15 }];
            XLSX.utils.book_append_sheet(wb, wsOrders, 'Today\'s Orders');
        }
        
        // Today's Purchases
        if (todayPurchases.length > 0) {
            const purchasesData = [
                ['Time', 'Supplier', 'Item', 'Category', 'Qty', 'Unit Price', 'Total (USD)']
            ];
            todayPurchases.forEach(p => {
                purchasesData.push([
                    p.date || '',
                    p.supplier || '',
                    p.item || '',
                    p.category || '',
                    p.qty || 0,
                    (p.unitPrice || 0).toFixed(2),
                    (p.total || 0).toFixed(2)
                ]);
            });
            const wsPurchases = XLSX.utils.aoa_to_sheet(purchasesData);
            wsPurchases['!cols'] = [{ wch: 14 }, { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 10 }, { wch: 14 }, { wch: 14 }];
            XLSX.utils.book_append_sheet(wb, wsPurchases, 'Today\'s Purchases');
        }
        
        const filename = `OLIVIA_Dashboard_${dateStr}.xlsx`;
        XLSX.writeFile(wb, filename);
        showCustomAlert('Export Successful', `✅ Dashboard report exported as "${filename}"`);
        
    } catch (error) {
        console.error('Export error:', error);
        showCustomAlert('Export Error', 'Failed to export dashboard: ' + error.message);
    }
}

// --- Export Full Report (Excel) ---
window.exportExcelReport = function() {
    try {
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        // Filter paid orders based on current report filter
        let filteredOrders = ordersList.filter(o => o.status && o.status.includes('Paid'));
        let filteredPurchases = [...purchasesList];
        
        // Apply filter
        if (currentReportFilter === 'today') {
            const todayStr = now.toISOString().split('T')[0];
            filteredOrders = filteredOrders.filter(o => o.dateStr === todayStr);
            filteredPurchases = filteredPurchases.filter(p => p.date === todayStr);
        } else if (currentReportFilter === 'week') {
            const weekAgo = new Date(now);
            weekAgo.setDate(weekAgo.getDate() - 7);
            const weekAgoStr = weekAgo.toISOString().split('T')[0];
            filteredOrders = filteredOrders.filter(o => o.dateStr >= weekAgoStr);
            filteredPurchases = filteredPurchases.filter(p => p.date >= weekAgoStr);
        } else if (currentReportFilter === 'month') {
            const monthAgo = new Date(now);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            const monthAgoStr = monthAgo.toISOString().split('T')[0];
            filteredOrders = filteredOrders.filter(o => o.dateStr >= monthAgoStr);
            filteredPurchases = filteredPurchases.filter(p => p.date >= monthAgoStr);
        } else if (currentReportFilter === 'custom') {
            // Handle custom range
            const startDate = document.getElementById('reportStartDate')?.value;
            const endDate = document.getElementById('reportEndDate')?.value;
            if (startDate && endDate) {
                filteredOrders = filteredOrders.filter(o => o.dateStr >= startDate && o.dateStr <= endDate);
                filteredPurchases = filteredPurchases.filter(p => p.date >= startDate && p.date <= endDate);
            }
        }
        
        // Calculate totals
        const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.total || 0), 0);
        const totalPurchases = calculateTotalPurchases(filteredPurchases);
        const netProfit = totalRevenue - totalPurchases;
        
        const wb = XLSX.utils.book_new();
        
        // 1. Summary Sheet
        const summaryData = [
            ['OLIVIA COFFEE LOUNGE - FULL REPORT'],
            [''],
            ['Report Generated:', now.toLocaleString()],
            ['Filter:', currentReportFilter.toUpperCase()],
            [''],
            ['SUMMARY STATISTICS'],
            ['Metric', 'Value (USD)', 'Value (LBP)'],
            ['Total Revenue', totalRevenue.toFixed(2), (totalRevenue * usdToLbpRate).toLocaleString()],
            ['Total Orders', filteredOrders.length, ''],
            ['Total Purchases', totalPurchases.toFixed(2), (totalPurchases * usdToLbpRate).toLocaleString()],
            ['Net Profit', netProfit.toFixed(2), (netProfit * usdToLbpRate).toLocaleString()],
            ['Profit Margin', totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) + '%' : '0%', ''],
            [''],
            ['Exchange Rate:', `1 USD = ${usdToLbpRate.toLocaleString()} LBP`]
        ];
        const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
        wsSummary['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 25 }];
        XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
        
        // 2. Orders Sheet
        if (filteredOrders.length > 0) {
            const ordersData = [
                ['Order ID', 'Date', 'Time', 'Type', 'Table', 'Status', 'Items Count', 'Total (USD)', 'Total (LBP)']
            ];
            filteredOrders.forEach(o => {
                const itemCount = o.items ? o.items.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0;
                ordersData.push([
                    '#' + o.id.toString().padStart(3, '0'),
                    o.dateStr || '',
                    o.timeStr || '',
                    o.type || 'Dine In',
                    'Table ' + (o.table || '1'),
                    o.status || '',
                    itemCount,
                    (o.total || 0).toFixed(2),
                    ((o.total || 0) * usdToLbpRate).toLocaleString()
                ]);
            });
            const wsOrders = XLSX.utils.aoa_to_sheet(ordersData);
            wsOrders['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 15 }, { wch: 12 }, { wch: 14 }, { wch: 20 }];
            XLSX.utils.book_append_sheet(wb, wsOrders, 'Orders');
        }
        
        // 3. Order Details Sheet
        if (filteredOrders.length > 0) {
            const detailsData = [
                ['Order ID', 'Item Name', 'Quantity', 'Price (USD)', 'Item Total (USD)', 'Item Total (LBP)']
            ];
            filteredOrders.forEach(o => {
                if (o.items) {
                    o.items.forEach(item => {
                        const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
                        const itemTotal = itemPrice * (item.quantity || 1);
                        detailsData.push([
                            '#' + o.id.toString().padStart(3, '0'),
                            item.name || 'Unknown',
                            item.quantity || 1,
                            itemPrice.toFixed(2),
                            itemTotal.toFixed(2),
                            (itemTotal * usdToLbpRate).toLocaleString()
                        ]);
                    });
                }
            });
            if (detailsData.length > 1) {
                const wsDetails = XLSX.utils.aoa_to_sheet(detailsData);
                wsDetails['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 10 }, { wch: 14 }, { wch: 18 }, { wch: 20 }];
                XLSX.utils.book_append_sheet(wb, wsDetails, 'Order Items');
            }
        }
        
        // 4. Purchases Sheet
        if (filteredPurchases.length > 0) {
            const purchasesData = [
                ['Date', 'Supplier', 'Item', 'Category', 'Quantity', 'Unit Price (USD)', 'Total (USD)', 'Total (LBP)', 'Notes']
            ];
            filteredPurchases.forEach(p => {
                purchasesData.push([
                    p.date || '',
                    p.supplier || '',
                    p.item || '',
                    p.category || '',
                    p.qty || 0,
                    (p.unitPrice || 0).toFixed(2),
                    (p.total || 0).toFixed(2),
                    ((p.total || 0) * usdToLbpRate).toLocaleString(),
                    p.notes || ''
                ]);
            });
            const wsPurchases = XLSX.utils.aoa_to_sheet(purchasesData);
            wsPurchases['!cols'] = [{ wch: 14 }, { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 20 }, { wch: 25 }];
            XLSX.utils.book_append_sheet(wb, wsPurchases, 'Purchases');
        }
        
        // 5. Category Sales Sheet
        const categoryData = [
            ['Category', 'Revenue (USD)', 'Revenue (LBP)', 'Percentage of Total']
        ];
        let categoryRevenue = {};
        filteredOrders.forEach(o => {
            if (o.items) {
                o.items.forEach(item => {
                    const cat = menuData.find(c => c.items && c.items.some(i => i.id === item.id || (i.name === item.name && i.price === item.price)));
                    if (cat) {
                        if (!categoryRevenue[cat.category]) categoryRevenue[cat.category] = 0;
                        const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
                        categoryRevenue[cat.category] += itemPrice * (item.quantity || 1);
                    }
                });
            }
        });
        Object.entries(categoryRevenue).sort((a, b) => b[1] - a[1]).forEach(([cat, rev]) => {
            const percentage = totalRevenue > 0 ? ((rev / totalRevenue) * 100).toFixed(1) : 0;
            categoryData.push([
                cat,
                rev.toFixed(2),
                (rev * usdToLbpRate).toLocaleString(),
                percentage + '%'
            ]);
        });
        if (categoryData.length > 1) {
            const wsCategory = XLSX.utils.aoa_to_sheet(categoryData);
            wsCategory['!cols'] = [{ wch: 25 }, { wch: 18 }, { wch: 20 }, { wch: 20 }];
            XLSX.utils.book_append_sheet(wb, wsCategory, 'Category Revenue');
        }
        
        // Generate filename
        const filename = `OLIVIA_Report_${dateStr}_${currentReportFilter}.xlsx`;
        
        // Save
        XLSX.writeFile(wb, filename);
        showCustomAlert('Export Successful', `✅ Full report exported as "${filename}"\n📊 ${filteredOrders.length} orders, ${filteredPurchases.length} purchases`);
        
    } catch (error) {
        console.error('Export error:', error);
        showCustomAlert('Export Error', 'Failed to export report: ' + error.message);
    }
}

// --- Export Purchases (Excel) ---
window.exportExcelPurchases = function() {
    try {
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        
        if (purchasesList.length === 0) {
            showCustomAlert('No Data', 'No purchases to export.');
            return;
        }
        
        const wb = XLSX.utils.book_new();
        
        // Summary Sheet
        const totalPurchases = calculateTotalPurchases(purchasesList);
        const monthPurchases = getMonthPurchases();
        const todayPurchases = getTodayPurchases();
        
        const summaryData = [
            ['OLIVIA COFFEE LOUNGE - PURCHASES REPORT'],
            [''],
            ['Report Generated:', now.toLocaleString()],
            [''],
            ['SUMMARY'],
            ['Metric', 'Value (USD)', 'Value (LBP)'],
            ['Total Purchases', totalPurchases.toFixed(2), (totalPurchases * usdToLbpRate).toLocaleString()],
            ['This Month', calculateTotalPurchases(monthPurchases).toFixed(2), (calculateTotalPurchases(monthPurchases) * usdToLbpRate).toLocaleString()],
            ['Today', calculateTotalPurchases(todayPurchases).toFixed(2), (calculateTotalPurchases(todayPurchases) * usdToLbpRate).toLocaleString()],
            ['Total Items', purchasesList.length, ''],
            [''],
            ['Exchange Rate:', `1 USD = ${usdToLbpRate.toLocaleString()} LBP`]
        ];
        const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
        wsSummary['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 25 }];
        XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
        
        // Purchases Data Sheet
        const purchasesData = [
            ['Date', 'Supplier', 'Item', 'Category', 'Quantity', 'Unit Price (USD)', 'Total (USD)', 'Total (LBP)', 'Notes']
        ];
        const sorted = [...purchasesList].sort((a, b) => b.date.localeCompare(a.date) || b.timestamp - a.timestamp);
        sorted.forEach(p => {
            purchasesData.push([
                p.date || '',
                p.supplier || '',
                p.item || '',
                p.category || '',
                p.qty || 0,
                (p.unitPrice || 0).toFixed(2),
                (p.total || 0).toFixed(2),
                ((p.total || 0) * usdToLbpRate).toLocaleString(),
                p.notes || ''
            ]);
        });
        const wsPurchases = XLSX.utils.aoa_to_sheet(purchasesData);
        wsPurchases['!cols'] = [{ wch: 14 }, { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 20 }, { wch: 25 }];
        XLSX.utils.book_append_sheet(wb, wsPurchases, 'All Purchases');
        
        // Category Breakdown
        const catBreakdown = [
            ['Category', 'Total Spent (USD)', 'Total Spent (LBP)', 'Items Count']
        ];
        let categoryTotals = {};
        let categoryCounts = {};
        purchasesList.forEach(p => {
            if (!categoryTotals[p.category]) categoryTotals[p.category] = 0;
            if (!categoryCounts[p.category]) categoryCounts[p.category] = 0;
            categoryTotals[p.category] += p.total || 0;
            categoryCounts[p.category] += 1;
        });
        Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).forEach(([cat, total]) => {
            catBreakdown.push([
                cat,
                total.toFixed(2),
                (total * usdToLbpRate).toLocaleString(),
                categoryCounts[cat] || 0
            ]);
        });
        if (catBreakdown.length > 1) {
            const wsCat = XLSX.utils.aoa_to_sheet(catBreakdown);
            wsCat['!cols'] = [{ wch: 25 }, { wch: 18 }, { wch: 20 }, { wch: 15 }];
            XLSX.utils.book_append_sheet(wb, wsCat, 'Category Breakdown');
        }
        
        const filename = `OLIVIA_Purchases_${dateStr}.xlsx`;
        XLSX.writeFile(wb, filename);
        showCustomAlert('Export Successful', `✅ Purchases report exported as "${filename}"\n📦 ${purchasesList.length} purchases`);
        
    } catch (error) {
        console.error('Export error:', error);
        showCustomAlert('Export Error', 'Failed to export purchases: ' + error.message);
    }
}

// --- Export Sales Report (TXT) ---
window.exportSalesReport = function() {
    const today = new Date().toISOString().split('T')[0];
    let data = 'OLIVIA COFFEE - Sales Report\n';
    data += '='.repeat(50) + '\n';
    data += `Date: ${today}\n`;
    data += '='.repeat(50) + '\n\n';
    
    const paidOrders = ordersList.filter(o => o.status && o.status.includes('Paid'));
    const todayPurchases = getTodayPurchases();
    const totalPurchases = calculateTotalPurchases(todayPurchases);
    const totalRevenue = paidOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const netProfit = totalRevenue - totalPurchases;
    
    data += `Total Orders: ${paidOrders.length}\n`;
    data += `Total Revenue: $${totalRevenue.toFixed(2)}\n`;
    data += `Total Revenue (LBP): ${(totalRevenue * usdToLbpRate).toLocaleString()} LBP\n`;
    data += `Total Purchases: $${totalPurchases.toFixed(2)}\n`;
    data += `Net Profit: $${netProfit.toFixed(2)}\n`;
    data += '\n' + '-'.repeat(50) + '\n\n';
    
    data += 'Order Details:\n';
    data += '-'.repeat(50) + '\n';
    
    paidOrders.forEach(o => {
        data += `Order #${o.id} | Table ${o.table} | ${o.type} | $${o.total.toFixed(2)}\n`;
        if (o.items) {
            o.items.forEach(item => {
                data += `  - ${item.name} x${item.quantity || 1} = $${((item.price || 0) * (item.quantity || 1)).toFixed(2)}\n`;
            });
        }
        data += '\n';
    });
    
    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${today}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showCustomAlert('Export', 'Sales report exported successfully!');
}

// --- Export Purchases Report (TXT) ---
window.exportPurchasesReport = function() {
    const today = new Date().toISOString().split('T')[0];
    let data = 'OLIVIA COFFEE - Purchases Report\n';
    data += '='.repeat(50) + '\n';
    data += `Date: ${today}\n`;
    data += '='.repeat(50) + '\n\n';
    
    const totalPurchases = calculateTotalPurchases(purchasesList);
    const todayPurchases = getTodayPurchases();
    const monthPurchases = getMonthPurchases();
    
    data += `Total Purchases: $${totalPurchases.toFixed(2)}\n`;
    data += `Today's Purchases: $${calculateTotalPurchases(todayPurchases).toFixed(2)}\n`;
    data += `This Month: $${calculateTotalPurchases(monthPurchases).toFixed(2)}\n`;
    data += `Total Items: ${purchasesList.length}\n`;
    data += '\n' + '-'.repeat(50) + '\n\n';
    
    data += 'Purchase Details:\n';
    data += '-'.repeat(50) + '\n';
    
    const sorted = [...purchasesList].sort((a, b) => b.date.localeCompare(a.date));
    sorted.forEach(p => {
        data += `${p.date} | ${p.supplier} | ${p.item} | ${p.category} | Qty: ${p.qty} | $${p.total.toFixed(2)}\n`;
    });
    
    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `purchases-report-${today}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showCustomAlert('Export', 'Purchases report exported successfully!');
}

// --- Check if table is occupied ---
function isTableOccupied(tableNum, excludeOrderId = null) {
    return ordersList.some(order => {
        const isActive = order.status === 'Hold' || order.status === 'Unpaid' || 
                        (order.status && !order.status.includes('Paid'));
        if (excludeOrderId !== null && order.id === excludeOrderId) return false;
        return order.table === tableNum && isActive;
    });
}

// --- Show Alert (using modal instead of alert) ---
function showCustomAlert(title, message) {
    if(!customAlertModal) { 
        console.log(title + ': ' + message);
        return; 
    }
    const titleEl = document.getElementById('alertModalTitle');
    const msgEl = document.getElementById('alertModalMessage');
    const btnCancel = document.getElementById('btnAlertCancel');
    if(titleEl) titleEl.innerText = title || "Notice";
    if(msgEl) msgEl.innerText = message;
    if(btnCancel) btnCancel.classList.add('d-none');
    alertConfirmCallback = null;
    customAlertModal.show();
}

function customConfirm(message, callback) {
    if(!customAlertModal) { 
        if(confirm(message)) callback(); 
        return; 
    }
    const titleEl = document.getElementById('alertModalTitle');
    const msgEl = document.getElementById('alertModalMessage');
    const btnCancel = document.getElementById('btnAlertCancel');
    if(titleEl) titleEl.innerText = "Confirm Action";
    if(msgEl) msgEl.innerText = message;
    if(btnCancel) btnCancel.classList.remove('d-none');
    alertConfirmCallback = callback;
    customAlertModal.show();
}

// --- Event Listeners ---
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.sidebar .nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('data-target');
            navigateTo(targetId);
        });
    });

    // Search
    const searchInput = document.getElementById('searchInput');
    if(searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            if (query.length > 0) renderProducts(null, query);
            else { renderCategories(); renderProducts(currentCategory); }
        });
    }
    
    document.getElementById('clearSearchBtn')?.addEventListener('click', () => {
        if(searchInput) searchInput.value = '';
        renderCategories();
        renderProducts(currentCategory);
    });
    
    // Cart buttons
    document.getElementById('btnConfirmVariant')?.addEventListener('click', confirmVariantSelection);
    document.getElementById('btnClearCart')?.addEventListener('click', () => {
        customConfirm("Clear the cart?", () => { cart = []; saveCart(); updateCartUI(); });
    });
    
    // Cash Payment
    document.getElementById('btnPayCash')?.addEventListener('click', openCashPaymentModal);
    document.getElementById('btnConfirmCashPayment')?.addEventListener('click', confirmCashPayment);
    
    // Hold order
    document.getElementById('btnHoldOrder')?.addEventListener('click', () => processCheckout('Hold'));
    document.getElementById('btnPrintPreview')?.addEventListener('click', () => showReceipt(cart, orderCounter, currentTable, null, false));
    
    document.getElementById('btnPrintAction')?.addEventListener('click', () => {
        const rc = document.getElementById('receiptContent');
        if(rc) printReceiptHTML(rc.innerHTML);
    });
    
    document.getElementById('btnPrintOrderDetails')?.addEventListener('click', function() {
        const orderId = parseInt(document.getElementById('orderDetailsNumber').textContent.replace('#', ''));
        const order = ordersList.find(o => o.id === orderId);
        if(order) {
            showReceipt(order.items, order.id, order.table, order.total, true);
            showCustomAlert('Print', 'Printing receipt...');
        }
    });
    
    document.getElementById('btnRefreshOrders')?.addEventListener('click', renderOrdersTable);
    document.getElementById('btnClearAllOrders')?.addEventListener('click', () => {
        customConfirm("Delete ALL order history?", () => {
            ordersList = [];
            safeSetItem('olivia_orders', JSON.stringify(ordersList));
            renderOrdersTable();
            updateActiveOrdersBadge();
            showCustomAlert("Success", "All orders cleared.");
        });
    });

    document.getElementById('btnSaveRate')?.addEventListener('click', () => {
        const elRate = document.getElementById('settingsExchangeRate');
        if(elRate) {
            const newRate = parseFloat(elRate.value);
            if(newRate > 0) {
                usdToLbpRate = newRate;
                safeSetItem('olivia_usd_rate', usdToLbpRate);
                updateCartUI();
                showCustomAlert("Settings", "Exchange rate updated!");
            } else {
                showCustomAlert("Error", "Please enter a valid rate.");
            }
        }
    });
    
    // Table selection with conflict check
    document.querySelectorAll('#tableSelectMenu .dropdown-item').forEach(item => {
        item.addEventListener('click', function(e) {
            const tableNum = parseInt(this.textContent.replace('Table ', '').replace('🔴', '').replace('🟢', '').trim());
            if (isTableOccupied(tableNum)) {
                showCustomAlert("Table Occupied", `Table ${tableNum} is already occupied! Please choose another table.`);
                e.preventDefault();
                return false;
            }
            selectMenuTable(tableNum);
        });
    });
    
    // Dark mode toggle
    function toggleDarkMode() {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        document.body.setAttribute('data-theme', isDark ? 'light' : 'dark');
        safeSetItem('olivia_theme', isDark ? 'light' : 'dark');
        const icon = isDark ? 'moon-fill' : 'sun-fill';
        const label = isDark ? 'Dark Mode' : 'Light Mode';
        
        document.querySelectorAll('.theme-toggle').forEach(el => {
            el.innerHTML = `<i class="bi bi-${icon}"></i>`;
        });
        
        const settingsBtn = document.getElementById('darkModeToggleSettings');
        if(settingsBtn) {
            settingsBtn.innerHTML = `<i class="bi bi-${icon} me-2"></i> ${label}`;
        }
        
        setTimeout(() => {
            updateRevenueChartWithPurchases();
        }, 300);
    }
    
    document.getElementById('darkModeToggle')?.addEventListener('click', toggleDarkMode);
    document.getElementById('darkModeToggleSettings')?.addEventListener('click', toggleDarkMode);

    // Fullscreen
    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            if(document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(e=>console.log(e));
            }
        } else {
            if (document.exitFullscreen) document.exitFullscreen();
        }
    }
    
    document.getElementById('fullscreenToggle')?.addEventListener('click', toggleFullscreen);
    document.getElementById('fullscreenToggleSettings')?.addEventListener('click', toggleFullscreen);

    // Reset appearance
    document.getElementById('resetAppearanceBtn')?.addEventListener('click', function() {
        document.body.removeAttribute('data-theme');
        safeRemoveItem('olivia_theme');
        document.querySelectorAll('.theme-toggle').forEach(el => {
            el.innerHTML = '<i class="bi bi-moon-fill"></i>';
        });
        const settingsBtn = document.getElementById('darkModeToggleSettings');
        if(settingsBtn) {
            settingsBtn.innerHTML = '<i class="bi bi-moon-fill me-2"></i> Dark Mode';
        }
        if (document.fullscreenElement) {
            document.exitFullscreen();
        }
        showCustomAlert('Appearance', 'Appearance reset to default.');
    });

    // Alert modal confirm button
    document.getElementById('btnAlertConfirm')?.addEventListener('click', () => {
        if (alertConfirmCallback) {
            const callback = alertConfirmCallback;
            alertConfirmCallback = null;
            callback();
        }
    });
    
    // Order type toggle
    document.getElementById('btnDineIn')?.addEventListener('click', function() { 
        this.classList.add('active'); 
        const ta = document.getElementById('btnTakeAway');
        if(ta) ta.classList.remove('active'); 
    });
    document.getElementById('btnTakeAway')?.addEventListener('click', function() { 
        this.classList.add('active'); 
        const di = document.getElementById('btnDineIn');
        if(di) di.classList.remove('active'); 
    });
    
    // Add item search
    document.getElementById('addItemSearchInput')?.addEventListener('input', function() {
        renderAddItemProducts(this.value.trim());
    });
    
    // Day Management
    document.getElementById('btnStartNewDay')?.addEventListener('click', startNewDay);
    document.getElementById('btnEndDay')?.addEventListener('click', endDay);
    document.getElementById('btnViewDayHistory')?.addEventListener('click', viewDayHistory);
    
    // Custom date range
    document.getElementById('btnApplyCustomRange')?.addEventListener('click', function() {
        const start = document.getElementById('reportStartDate').value;
        const end = document.getElementById('reportEndDate').value;
        if (start && end) {
            renderReportsWithCustomRange(start, end);
        } else {
            showCustomAlert("Error", "Please select both start and end dates.");
        }
    });
    
    // Order filters
    document.getElementById('btnShowAllOrders')?.addEventListener('click', function() {
        showOnlyActiveOrders = false;
        this.classList.add('active');
        document.getElementById('btnShowActiveOrders')?.classList.remove('active');
        renderOrdersTable();
    });
    
    document.getElementById('btnShowActiveOrders')?.addEventListener('click', function() {
        showOnlyActiveOrders = true;
        this.classList.add('active');
        document.getElementById('btnShowAllOrders')?.classList.remove('active');
        renderOrdersTable();
    });

    // Test print
    document.getElementById('btnTestPrint')?.addEventListener('click', function() {
        const testContent = `
            <div class="receipt-header">
                <div class="receipt-logo">☕ OLIVIA</div>
                <div style="font-size:0.8rem; font-weight:600; letter-spacing:3px; color:#556B2F;">COFFEE LOUNGE</div>
                <div class="receipt-address">Test Print • ${new Date().toLocaleString()}</div>
            </div>
            <div style="text-align:center; padding:20px 0;">
                <div style="font-size:1.2rem; font-weight:bold;">✅ Test Successful!</div>
                <div style="font-size:0.8rem; color:#666; margin-top:10px;">Your printer is working correctly.</div>
            </div>
            <div class="receipt-footer">
                <div style="font-weight:600; letter-spacing:1px;">☕ Thank You! ☕</div>
            </div>
        `;
        printReceiptHTML(testContent);
        showCustomAlert('Printer', 'Test print sent!');
    });

    // Receipt settings - auto-save
    document.getElementById('settingsReceiptFooter')?.addEventListener('change', function() {
        safeSetItem('olivia_receipt_footer', this.value);
    });
    
    document.getElementById('settingsReceiptHeader')?.addEventListener('change', function() {
        safeSetItem('olivia_receipt_header', this.value);
    });
    
    document.getElementById('settingsShowBarcode')?.addEventListener('change', function() {
        safeSetItem('olivia_show_barcode', this.checked);
    });
    
    document.getElementById('settingsShowLogo')?.addEventListener('change', function() {
        safeSetItem('olivia_show_logo', this.checked);
    });
    
    document.getElementById('settingsPrinterType')?.addEventListener('change', function() {
        safeSetItem('olivia_printer_type', this.value);
    });
    
    document.getElementById('settingsPrintCopies')?.addEventListener('change', function() {
        safeSetItem('olivia_print_copies', this.value);
    });
    
    // Load saved receipt settings
    loadReceiptSettings();

    // Cash payment real-time calculation
    const cashReceived = document.getElementById('cashReceived');
    if (cashReceived) {
        cashReceived.addEventListener('input', function() {
            calculateCashChange();
        });
        
        cashReceived.addEventListener('keyup', function() {
            calculateCashChange();
        });
        
        cashReceived.addEventListener('click', function() {
            this.select();
        });
    }
    
    // Recalculate when modal is shown
    document.getElementById('cashPaymentModal')?.addEventListener('shown.bs.modal', function() {
        const received = document.getElementById('cashReceived');
        if (received) {
            received.focus();
            received.select();
        }
        calculateCashChange();
    });
}

// --- Load Receipt Settings ---
function loadReceiptSettings() {
    const footer = safeGetItem('olivia_receipt_footer');
    if (footer) {
        const el = document.getElementById('settingsReceiptFooter');
        if (el) el.value = footer;
    }
    
    const header = safeGetItem('olivia_receipt_header');
    if (header) {
        const el = document.getElementById('settingsReceiptHeader');
        if (el) el.value = header;
    }
    
    const barcode = safeGetItem('olivia_show_barcode');
    if (barcode !== null) {
        const el = document.getElementById('settingsShowBarcode');
        if (el) el.checked = barcode === 'true';
    }
    
    const logo = safeGetItem('olivia_show_logo');
    if (logo !== null) {
        const el = document.getElementById('settingsShowLogo');
        if (el) el.checked = logo === 'true';
    }
    
    const printer = safeGetItem('olivia_printer_type');
    if (printer) {
        const el = document.getElementById('settingsPrinterType');
        if (el) el.value = printer;
    }
    
    const copies = safeGetItem('olivia_print_copies');
    if (copies) {
        const el = document.getElementById('settingsPrintCopies');
        if (el) el.value = copies;
    }
}

// --- Purchase Form Listeners ---
function setupPurchaseFormListeners() {
    document.getElementById('purchaseQty')?.addEventListener('input', calculatePurchaseTotal);
    document.getElementById('purchaseUnitPrice')?.addEventListener('input', calculatePurchaseTotal);
}

function calculatePurchaseTotal() {
    const qty = parseFloat(document.getElementById('purchaseQty').value) || 0;
    const unitPrice = parseFloat(document.getElementById('purchaseUnitPrice').value) || 0;
    const total = qty * unitPrice;
    document.getElementById('purchaseTotal').value = total.toFixed(2);
}

// ==========================================
// CASH PAYMENT FUNCTIONS
// ==========================================

// --- Open Cash Payment Modal for Cart ---
function openCashPaymentModal() {
    if (cart.length === 0) {
        showCustomAlert("Cart Empty", "Your cart is empty! Add items before payment.");
        return;
    }
    
    if (isTableOccupied(currentTable)) {
        showCustomAlert("Table Occupied", `Table ${currentTable} is occupied! Please choose another table.`);
        return;
    }
    
    const total = calculateTotal(cart);
    pendingCashPayment = {
        total: total,
        totalLBP: total * usdToLbpRate,
        orderType: (document.getElementById('btnDineIn')?.classList.contains('active')) ? 'Dine In' : 'Take Away',
        isOrderPayment: false
    };
    
    // Set the total amount
    document.getElementById('cashTotalAmount').textContent = '$' + total.toFixed(2);
    document.getElementById('cashTotalLBP').textContent = (total * usdToLbpRate).toLocaleString() + ' LBP';
    
    // Clear previous values
    document.getElementById('cashReceived').value = '';
    document.getElementById('cashChange').value = '';
    document.getElementById('cashChangeLBP').style.display = 'none';
    document.getElementById('btnConfirmCashPayment').disabled = true;
    
    // Reset modal title
    document.querySelector('#cashPaymentModal .modal-title').innerHTML = 
        `<i class="bi bi-cash-stack me-2"></i>Cash Payment`;
    
    // Focus on the amount received field
    setTimeout(() => {
        document.getElementById('cashReceived').focus();
    }, 300);
    
    if (cashPaymentModal) cashPaymentModal.show();
}

// --- Open Payment Modal for Existing Order ---
function openOrderPaymentModal(order) {
    const total = order.total || 0;
    
    // Set up pending payment data
    pendingCashPayment = {
        orderId: order.id,
        total: total,
        totalLBP: total * usdToLbpRate,
        orderType: order.type || 'Dine In',
        isOrderPayment: true
    };
    
    // Set the total amount
    document.getElementById('cashTotalAmount').textContent = '$' + total.toFixed(2);
    document.getElementById('cashTotalLBP').textContent = (total * usdToLbpRate).toLocaleString() + ' LBP';
    
    // Clear previous values
    document.getElementById('cashReceived').value = '';
    document.getElementById('cashChange').value = '';
    document.getElementById('cashChangeLBP').style.display = 'none';
    document.getElementById('btnConfirmCashPayment').disabled = true;
    
    // Update modal title to indicate it's for an order
    document.querySelector('#cashPaymentModal .modal-title').innerHTML = 
        `<i class="bi bi-cash-stack me-2"></i>Pay Order #${order.id.toString().padStart(3, '0')}`;
    
    // Focus on the amount received field
    setTimeout(() => {
        document.getElementById('cashReceived').focus();
    }, 300);
    
    if (cashPaymentModal) cashPaymentModal.show();
}

// --- Calculate Cash Change ---
function calculateCashChange() {
    const receivedInput = document.getElementById('cashReceived');
    const received = parseFloat(receivedInput.value) || 0;
    const total = pendingCashPayment ? pendingCashPayment.total : 0;
    const change = received - total;
    
    const changeDisplay = document.getElementById('cashChange');
    const changeLBPDisplay = document.getElementById('cashChangeLBP');
    const changeLBPAmount = document.getElementById('cashChangeLBPAmount');
    const confirmBtn = document.getElementById('btnConfirmCashPayment');
    
    if (received <= 0) {
        changeDisplay.value = '';
        changeDisplay.style.color = 'var(--text-muted)';
        changeLBPDisplay.style.display = 'none';
        confirmBtn.disabled = true;
        return;
    }
    
    if (change < 0) {
        changeDisplay.value = '⚠️ Insufficient';
        changeDisplay.style.color = '#dc3545';
        changeLBPDisplay.style.display = 'none';
        confirmBtn.disabled = true;
    } else {
        changeDisplay.value = '$' + change.toFixed(2);
        changeDisplay.style.color = 'var(--olive)';
        changeLBPDisplay.style.display = 'block';
        changeLBPAmount.textContent = (change * usdToLbpRate).toLocaleString();
        confirmBtn.disabled = false;
    }
}

// --- Confirm Cash Payment ---
function confirmCashPayment() {
    if (!pendingCashPayment) {
        showCustomAlert("Error", "Payment data not found. Please try again.");
        return;
    }
    
    const receivedInput = document.getElementById('cashReceived');
    const received = parseFloat(receivedInput.value) || 0;
    const total = pendingCashPayment.total;
    
    if (received < total) {
        showCustomAlert("Insufficient Amount", 'Please enter the full amount to complete payment.');
        receivedInput.focus();
        return;
    }
    
    const change = received - total;
    
    if (pendingCashPayment.isOrderPayment) {
        const orderId = pendingCashPayment.orderId;
        const order = ordersList.find(o => o.id === orderId);
        
        if (!order) {
            showCustomAlert("Error", "Order not found.");
            return;
        }
        
        order.status = 'Paid (Cash)';
        order.cashReceived = received;
        order.cashChange = change;
        
        safeSetItem('olivia_orders', JSON.stringify(ordersList));
        
        showReceiptWithChange(order.items, order.id, order.table, total, received, change, true);
        
        if (change > 0) {
            showCustomAlert("Payment Complete", 
                `✅ Payment successful for Order #${order.id.toString().padStart(3, '0')}!\n\n` +
                `💰 Total: $${total.toFixed(2)}\n` +
                `💵 Received: $${received.toFixed(2)}\n` +
                `🔄 Change: $${change.toFixed(2)} (${(change * usdToLbpRate).toLocaleString()} LBP)`
            );
        } else {
            showCustomAlert("Payment Complete", 
                `✅ Payment successful for Order #${order.id.toString().padStart(3, '0')}!\n` +
                `💰 Total: $${total.toFixed(2)}`
            );
        }
        
        renderOrdersTable();
        renderTableMenu();
        updateActiveOrdersBadge();
        updateDashboardStats();
        updateSettingsInfo();
        
    } else {
        const btnDineIn = document.getElementById('btnDineIn');
        const orderType = (btnDineIn && btnDineIn.classList.contains('active')) ? 'Dine In' : 'Take Away';
        
        const newOrder = {
            id: orderCounter,
            table: currentTable,
            type: orderType,
            status: 'Paid (Cash)',
            items: [...cart],
            total: total,
            timestamp: new Date().getTime(),
            dateStr: new Date().toISOString().split('T')[0],
            timeStr: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            cashReceived: received,
            cashChange: change
        };
        
        ordersList.push(newOrder);
        safeSetItem('olivia_orders', JSON.stringify(ordersList));
        
        showReceiptWithChange(cart, orderCounter, currentTable, total, received, change, true);
        
        if (change > 0) {
            showCustomAlert("Payment Complete", 
                `✅ Payment successful!\n\n` +
                `💰 Total: $${total.toFixed(2)}\n` +
                `💵 Received: $${received.toFixed(2)}\n` +
                `🔄 Change: $${change.toFixed(2)} (${(change * usdToLbpRate).toLocaleString()} LBP)`
            );
        } else {
            showCustomAlert("Payment Complete", 
                `✅ Payment successful!\n` +
                `💰 Total: $${total.toFixed(2)}`
            );
        }
        
        cart = [];
        saveCart();
        updateCartUI();
        orderCounter++;
        const numEl = document.getElementById('orderNumber');
        if(numEl) numEl.innerText = `#${orderCounter.toString().padStart(3, '0')}`;
        
        renderOrdersTable();
        renderTableMenu();
        updateActiveOrdersBadge();
        updateDashboardStats();
        updateSettingsInfo();
    }
    
    if (cashPaymentModal) cashPaymentModal.hide();
    pendingCashPayment = null;
}

// --- Mark Order as Paid ---
window.markOrderAsPaid = function(orderId) {
    const order = ordersList.find(o => o.id === orderId);
    if(!order) { 
        showCustomAlert("Error", "Order not found."); 
        return; 
    }
    
    if(order.status && order.status.includes('Paid')) {
        showCustomAlert("Notice", "This order is already paid.");
        return;
    }
    
    openOrderPaymentModal(order);
}

// --- Show Receipt with Change ---
function showReceiptWithChange(items, orderNum, tableNum, total, received, change, autoPrint = false) {
    if (!items || items.length === 0) return;
    const content = document.getElementById('receiptContent');
    if(!content) return;
    let itemsHTML = '';
    const totalLBP = total * usdToLbpRate;
    const changeLBP = change * usdToLbpRate;
    
    const footerMsg = safeGetItem('olivia_receipt_footer') || 'Thank you for visiting Olivia Coffee Lounge!';
    const headerMsg = safeGetItem('olivia_receipt_header') || 'OLIVIA COFFEE LOUNGE';
    const showBarcode = safeGetItem('olivia_show_barcode') !== 'false';
    const showLogo = safeGetItem('olivia_show_logo') !== 'false';
    
    items.forEach(item => {
        const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
        const itemTotal = itemPrice * (item.quantity || 1);
        const itemTotalLBP = itemTotal * usdToLbpRate;
        itemsHTML += `
            <div class="receipt-item">
                <span class="receipt-item-name">${item.name} x${item.quantity || 1}</span>
                <span class="receipt-item-price">$${itemTotal.toFixed(2)}</span>
            </div>
            <div style="font-size:0.6rem; color:#888; text-align:right; padding-right:2px; margin-top:-2px; margin-bottom:4px;">
                ${itemTotalLBP.toLocaleString()} LBP
            </div>
            ${item.notes ? `<div class="receipt-sub">- ${item.notes}</div>` : ''}
        `;
    });
    
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB');
    const timeStr = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    content.innerHTML = `
        <div class="receipt-header">
            ${showLogo ? `
                <div class="receipt-logo">☕ OLIVIA</div>
                <div style="font-size:0.8rem; font-weight:600; letter-spacing:3px; color:#556B2F;">${headerMsg}</div>
            ` : ''}
            <div class="receipt-address">Mazboud • ${dateStr} ${timeStr}</div>
            <div style="font-size:0.7rem; margin-top:6px;">
                Table ${tableNum || 1} • Order #${orderNum.toString().padStart(3, '0')}
            </div>
        </div>
        <div style="margin-bottom:6px; font-size:0.75rem; font-weight:bold;">ITEMS</div>
        ${itemsHTML}
        <div class="receipt-divider"></div>
        <div class="receipt-totals">
            <div class="receipt-total-row">
                <span>Subtotal</span>
                <span>$${total.toFixed(2)}</span>
            </div>
            <div class="receipt-total-row">
                <span>Cash Received</span>
                <span>$${received.toFixed(2)}</span>
            </div>
            <div class="receipt-total-row receipt-grand-total" style="color: #556B2F; font-size: 1.2rem;">
                <span>💰 Change</span>
                <span>$${change.toFixed(2)}</span>
            </div>
            <div style="font-size:0.8rem; color:#556B2F; text-align:right; font-weight:bold; margin-top:4px; border-top:1px dashed #000; padding-top:4px;">
                Change (LBP): ${changeLBP.toLocaleString()} LBP
            </div>
        </div>
        ${showBarcode ? `
            <div class="receipt-barcode">
                <div class="barcode-symbol">||||||||||||||||||||</div>
                <div class="barcode-number">${orderNum.toString().padStart(3, '0')}-${new Date().getTime().toString().slice(-6)}</div>
            </div>
        ` : ''}
        <div class="receipt-footer">
            <div style="font-weight:600; letter-spacing:1px;">☕ ${footerMsg} ☕</div>
            <div style="font-size:0.6rem; margin-top:3px;">@OLIVIACOFFEELOUNGE</div>
            <div style="font-size:0.55rem; color:#888; margin-top:2px;">Come back soon!</div>
        </div>
    `;
    
    const copies = parseInt(safeGetItem('olivia_print_copies') || '1');
    if (autoPrint) {
        setTimeout(() => {
            for (let i = 0; i < copies; i++) {
                setTimeout(() => printReceiptHTML(content.innerHTML), i * 500);
            }
        }, 300);
    } else if(receiptModal) receiptModal.show();
}

// --- Order Details Functions ---
window.viewOrderDetails = function(orderId) {
    const order = ordersList.find(o => o.id === orderId);
    if(!order) {
        showCustomAlert("Error", "Order not found.");
        return;
    }
    
    document.getElementById('orderDetailsNumber').textContent = '#' + order.id.toString().padStart(3, '0');
    document.getElementById('orderDetailsTable').textContent = 'Table ' + order.table;
    document.getElementById('orderDetailsType').textContent = order.type || 'Dine In';
    
    const statusBadge = document.getElementById('orderDetailsStatus');
    let badgeClass = 'bg-secondary';
    if (order.status && order.status.includes('Paid')) badgeClass = 'bg-success';
    if (order.status === 'Hold' || order.status === 'Unpaid') badgeClass = 'bg-warning text-dark';
    statusBadge.className = 'badge ' + badgeClass;
    statusBadge.textContent = order.status || 'Unknown';
    
    const itemsBody = document.getElementById('orderDetailsItemsBody');
    itemsBody.innerHTML = '';
    
    let subtotal = 0;
    if (order.items && order.items.length > 0) {
        order.items.forEach(item => {
            const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
            const itemTotal = itemPrice * (item.quantity || 1);
            subtotal += itemTotal;
            
            itemsBody.innerHTML += `
                <tr>
                    <td>${item.name}</td>
                    <td>${item.quantity || 1}</td>
                    <td>$${itemPrice.toFixed(2)}</td>
                    <td>$${itemTotal.toFixed(2)}</td>
                </tr>
            `;
        });
    } else {
        itemsBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No items in this order</td></tr>';
    }
    
    const total = order.total || subtotal;
    document.getElementById('orderDetailsSubtotal').textContent = '$' + subtotal.toFixed(2);
    document.getElementById('orderDetailsTotal').textContent = '$' + total.toFixed(2);
    
    if (orderDetailsModal) orderDetailsModal.show();
}

// --- Report Filters ---
function setupReportFilters() {
    document.querySelectorAll('.report-filter').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.report-filter').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentReportFilter = this.dataset.filter;
            
            const customRange = document.getElementById('customDateRange');
            if (currentReportFilter === 'custom') {
                customRange.classList.remove('d-none');
                const today = new Date();
                const startDate = new Date();
                startDate.setDate(today.getDate() - 7);
                document.getElementById('reportStartDate').value = startDate.toISOString().split('T')[0];
                document.getElementById('reportEndDate').value = today.toISOString().split('T')[0];
            } else {
                customRange.classList.add('d-none');
                renderReports();
            }
        });
    });
}

// --- Custom Date Range Reports ---
function renderReportsWithCustomRange(startDate, endDate) {
    const filteredOrders = ordersList.filter(o => {
        if (!o.status || !o.status.includes('Paid')) return false;
        return o.dateStr >= startDate && o.dateStr <= endDate;
    });
    const filteredPurchases = purchasesList.filter(p => p.date >= startDate && p.date <= endDate);
    renderReportData(filteredOrders, filteredPurchases);
}

// --- Enhanced Report Rendering ---
function renderReports() {
    const now = new Date();
    let filteredOrders = ordersList.filter(o => o.status && o.status.includes('Paid'));
    let filteredPurchases = [...purchasesList];
    
    if(currentReportFilter === 'today') {
        const todayStr = now.toISOString().split('T')[0];
        filteredOrders = filteredOrders.filter(o => o.dateStr === todayStr);
        filteredPurchases = filteredPurchases.filter(p => p.date === todayStr);
    } else if(currentReportFilter === 'week') {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekAgoStr = weekAgo.toISOString().split('T')[0];
        filteredOrders = filteredOrders.filter(o => o.dateStr >= weekAgoStr);
        filteredPurchases = filteredPurchases.filter(p => p.date >= weekAgoStr);
    } else if(currentReportFilter === 'month') {
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        const monthAgoStr = monthAgo.toISOString().split('T')[0];
        filteredOrders = filteredOrders.filter(o => o.dateStr >= monthAgoStr);
        filteredPurchases = filteredPurchases.filter(p => p.date >= monthAgoStr);
    } else if(currentReportFilter === 'custom') {
        return;
    }
    renderReportData(filteredOrders, filteredPurchases);
}

function renderReportData(filteredOrders, filteredPurchases) {
    let totalRevenue = 0;
    let totalItems = 0;
    let uniqueItems = new Set();
    let salesCount = {};
    let typeRevenue = { 'Dine In': 0, 'Take Away': 0 };
    let categoryRevenue = {};
    let heldOrders = 0;
    let paidOrders = 0;
    let dailyRevenue = {};
    
    filteredOrders.forEach(o => {
        const total = o.total || 0;
        totalRevenue += total;
        paidOrders++;
        
        const dateKey = o.dateStr || 'unknown';
        if (!dailyRevenue[dateKey]) dailyRevenue[dateKey] = 0;
        dailyRevenue[dateKey] += total;
        
        if(typeRevenue[o.type] !== undefined) typeRevenue[o.type] += total;
        
        if(o.items) {
            o.items.forEach(item => {
                const qty = item.quantity || 1;
                totalItems += qty;
                uniqueItems.add(item.name);
                
                if(!salesCount[item.name]) salesCount[item.name] = 0;
                salesCount[item.name] += qty;
                
                const cat = menuData.find(c => c.items && c.items.some(i => i.id === item.id || (i.name === item.name && i.price === item.price)));
                if(cat) {
                    if(!categoryRevenue[cat.category]) categoryRevenue[cat.category] = 0;
                    const itemTotal = (item.price || 0) * qty;
                    const usdValue = item.isUSD ? itemTotal : (itemTotal / usdToLbpRate);
                    categoryRevenue[cat.category] += usdValue;
                }
            });
        }
    });
    
    ordersList.forEach(o => {
        if (o.status === 'Hold' || o.status === 'Unpaid') {
            heldOrders++;
        }
    });
    
    const totalPurchases = calculateTotalPurchases(filteredPurchases);
    const netProfit = totalRevenue - totalPurchases;
    
    document.getElementById('reportTotalRev').innerText = '$' + totalRevenue.toFixed(2);
    document.getElementById('reportTotalRevLBP').innerText = (totalRevenue * usdToLbpRate).toLocaleString() + ' LBP';
    document.getElementById('reportTotalOrders').innerText = filteredOrders.length;
    document.getElementById('reportTotalOrdersBreakdown').innerText = `${paidOrders} paid / ${heldOrders} held`;
    document.getElementById('reportTotalPurchases').innerText = '$' + totalPurchases.toFixed(2);
    document.getElementById('reportTotalPurchasesLBP').innerText = (totalPurchases * usdToLbpRate).toLocaleString() + ' LBP';
    document.getElementById('reportNetProfit').innerText = '$' + netProfit.toFixed(2);
    document.getElementById('reportNetProfitLBP').innerText = (netProfit * usdToLbpRate).toLocaleString() + ' LBP';
    
    updateRevenueChartWithPurchases();
    updateDistributionChart(typeRevenue, categoryRevenue);
    updateTopItemsList(salesCount);
    updateOrderTypesList(typeRevenue);
    updateCategorySalesList(categoryRevenue, totalRevenue);
}

// --- Chart Functions ---
function updateRevenueChartWithPurchases() {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;
    
    const now = new Date();
    const dates = [];
    const revenueData = [];
    const purchaseData = [];
    
    for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        dates.push(dateStr);
        
        let dayRevenue = 0;
        ordersList.filter(o => o.status && o.status.includes('Paid') && o.dateStr === dateStr).forEach(o => {
            dayRevenue += o.total || 0;
        });
        revenueData.push(dayRevenue);
        
        let dayPurchases = 0;
        purchasesList.filter(p => p.date === dateStr).forEach(p => {
            dayPurchases += p.total || 0;
        });
        purchaseData.push(dayPurchases);
    }
    
    const labels = dates.map(d => {
        const dt = new Date(d + 'T00:00:00');
        return dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });
    });
    
    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }
    
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#E8E4DC' : '#2C241C';
    
    revenueChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Revenue (USD)',
                    data: revenueData,
                    backgroundColor: 'rgba(85, 107, 47, 0.7)',
                    borderColor: '#556B2F',
                    borderWidth: 2,
                    borderRadius: 4
                },
                {
                    label: 'Purchases (USD)',
                    data: purchaseData,
                    backgroundColor: 'rgba(220, 53, 69, 0.5)',
                    borderColor: '#dc3545',
                    borderWidth: 2,
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: textColor,
                        font: { size: 11 }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: textColor,
                        callback: function(value) { return '$' + value.toFixed(0); }
                    },
                    grid: {
                        color: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: textColor,
                        maxRotation: 45,
                        font: { size: 10 }
                    },
                    grid: {
                        color: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
                    }
                }
            }
        }
    });
}

function updateDistributionChart(typeRevenue, categoryRevenue) {
    const ctx = document.getElementById('distributionChart');
    if (!ctx) return;
    
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#E8E4DC' : '#2C241C';
    
    const labels = [];
    const data = [];
    const colors = [];
    
    Object.entries(typeRevenue).forEach(([key, value]) => {
        if (value > 0) {
            labels.push(key);
            data.push(value);
            colors.push(key === 'Dine In' ? '#556B2F' : '#8BA86C');
        }
    });
    
    const sortedCat = Object.entries(categoryRevenue).sort((a, b) => b[1] - a[1]);
    sortedCat.slice(0, 5).forEach(([cat, rev], index) => {
        if (rev > 0) {
            labels.push(cat);
            data.push(rev);
            const hues = ['#C4A35A', '#E8DCC8', '#6B8E23', '#A0522D', '#8B7355'];
            colors.push(hues[index % hues.length]);
        }
    });
    
    if (labels.length === 0) {
        labels.push('No Data');
        data.push(1);
        colors.push('#ccc');
    }
    
    if (distributionChartInstance) {
        distributionChartInstance.destroy();
    }
    
    distributionChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: isDark ? '#1A1A16' : '#EDE8DE'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: textColor,
                        font: { size: 10 },
                        boxWidth: 12,
                        padding: 8
                    }
                }
            },
            cutout: '60%'
        }
    });
}

// --- List Update Functions ---
function updateTopItemsList(salesCount) {
    const topItemsList = document.getElementById('topItemsList');
    if(topItemsList) {
        topItemsList.innerHTML = '';
        const sortedItems = Object.entries(salesCount).sort((a,b) => b[1] - a[1]).slice(0, 10);
        document.getElementById('topItemsCount').innerText = sortedItems.reduce((sum, item) => sum + item[1], 0) + ' items sold';
        
        if(sortedItems.length === 0) {
            topItemsList.innerHTML = '<li class="list-group-item text-muted bg-transparent border-secondary">No sales data for this period.</li>';
        } else {
            const medals = ['🥇', '🥈', '🥉'];
            sortedItems.forEach((item, index) => {
                const medal = index < 3 ? medals[index] : `${index+1}.`;
                topItemsList.innerHTML += `
                    <li class="list-group-item d-flex justify-content-between align-items-center bg-transparent text-dark border-secondary">
                        <span><span class="fw-bold">${medal}</span> ${item[0]}</span>
                        <span class="badge bg-olive rounded-pill">${item[1]} sold</span>
                    </li>
                `;
            });
        }
    }
}

function updateOrderTypesList(typeRevenue) {
    const orderTypesList = document.getElementById('orderTypesList');
    if(orderTypesList) {
        const totalDineIn = typeRevenue['Dine In'] || 0;
        const totalTakeAway = typeRevenue['Take Away'] || 0;
        const totalAll = totalDineIn + totalTakeAway;
        
        orderTypesList.innerHTML = `
            <li class="list-group-item d-flex justify-content-between align-items-center bg-transparent text-dark border-secondary">
                <span><i class="bi bi-house-fill text-olive me-2"></i>Dine In</span>
                <span class="fw-bold">$${totalDineIn.toFixed(2)}</span>
            </li>
            <li class="list-group-item d-flex justify-content-between align-items-center bg-transparent text-dark border-secondary">
                <span><i class="bi bi-box-arrow-right text-info me-2"></i>Take Away</span>
                <span class="fw-bold">$${totalTakeAway.toFixed(2)}</span>
            </li>
            ${totalAll > 0 ? `
            <li class="list-group-item d-flex justify-content-between align-items-center bg-transparent text-dark border-secondary">
                <span><i class="bi bi-pie-chart text-warning me-2"></i>Dine In %</span>
                <span class="fw-bold">${((totalDineIn / totalAll) * 100).toFixed(1)}%</span>
            </li>
            <li class="list-group-item d-flex justify-content-between align-items-center bg-transparent text-dark border-secondary">
                <span><i class="bi bi-pie-chart text-primary me-2"></i>Take Away %</span>
                <span class="fw-bold">${((totalTakeAway / totalAll) * 100).toFixed(1)}%</span>
            </li>
            ` : ''}
        `;
    }
}

function updateCategorySalesList(categoryRevenue, totalRevenue) {
    const categorySalesList = document.getElementById('categorySalesList');
    if(categorySalesList) {
        categorySalesList.innerHTML = '';
        const sortedCat = Object.entries(categoryRevenue).sort((a,b) => b[1] - a[1]);
        if(sortedCat.length === 0) {
            categorySalesList.innerHTML = '<li class="list-group-item text-muted bg-transparent border-secondary">No category data for this period.</li>';
        } else {
            sortedCat.forEach(([cat, rev]) => {
                const percentage = totalRevenue > 0 ? ((rev / totalRevenue) * 100).toFixed(1) : 0;
                categorySalesList.innerHTML += `
                    <li class="list-group-item bg-transparent text-dark border-secondary">
                        <div class="d-flex justify-content-between align-items-center">
                            <span><i class="bi bi-tag me-2 text-olive"></i>${cat}</span>
                            <span class="fw-bold">$${rev.toFixed(2)}</span>
                        </div>
                        <div class="progress mt-1" style="height: 6px;">
                            <div class="progress-bar bg-olive" style="width: ${percentage}%;"></div>
                        </div>
                        <small class="text-muted">${percentage}% of total revenue</small>
                    </li>
                `;
            });
        }
    }
}

// --- Printing ---
function printReceiptHTML(htmlContent) {
    const frame = document.getElementById('printFrame');
    if(!frame) return;
    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(`
        <html>
        <head>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { 
                    font-family: 'Courier New', Courier, monospace; 
                    font-size: 12px; 
                    margin: 0; 
                    padding: 0; 
                    width: 80mm; 
                    background: #fff;
                }
                .receipt-paper { 
                    padding: 10px; 
                    width: 100%;
                    max-width: 80mm;
                    margin: 0 auto;
                }
                .receipt-header { 
                    text-align: center; 
                    border-bottom: 2px dashed #000; 
                    padding-bottom: 10px; 
                    margin-bottom: 10px; 
                }
                .receipt-logo { 
                    font-size: 1.6rem; 
                    font-weight: 900; 
                    letter-spacing: 2px; 
                    color: #556B2F; 
                }
                .receipt-address { 
                    font-size: 0.7rem; 
                    color: #555; 
                }
                .receipt-divider { 
                    border: none; 
                    border-top: 1px dashed #000; 
                    margin: 8px 0; 
                }
                .receipt-item { 
                    display: flex; 
                    justify-content: space-between; 
                    margin-bottom: 3px; 
                    line-height: 1.3; 
                    padding: 2px 0; 
                }
                .receipt-item-name { 
                    flex: 1; 
                    padding-right: 8px; 
                    word-wrap: break-word;
                }
                .receipt-item-price { 
                    font-weight: bold; 
                    white-space: nowrap; 
                }
                .receipt-totals { 
                    border-top: 2px dashed #000; 
                    padding-top: 10px; 
                    margin-top: 10px; 
                }
                .receipt-total-row { 
                    display: flex; 
                    justify-content: space-between; 
                    padding: 4px 0; 
                    font-weight: bold; 
                }
                .receipt-grand-total { 
                    font-size: 1.2rem; 
                    color: #556B2F; 
                }
                .receipt-footer { 
                    text-align: center; 
                    border-top: 1px dashed #000; 
                    padding-top: 10px; 
                    margin-top: 10px; 
                    font-size: 0.7rem; 
                    color: #444; 
                }
                .receipt-sub { 
                    font-size: 0.65rem; 
                    color: #666; 
                    margin-left: 10px; 
                    padding-bottom: 4px; 
                }
                .text-right { text-align: right; }
                .text-center { text-align: center; }
                .mt-1 { margin-top: 5px; }
                .mb-1 { margin-bottom: 5px; }
            </style>
        </head>
        <body>
            <div class="receipt-paper">
                ${htmlContent}
            </div>
            <script>
                window.onload = function() {
                    window.print();
                }
            <\/script>
        </body>
        </html>
    `);
    doc.close();
}

// --- Core UI Rendering ---
function renderTableMenu() {
    const menu = document.getElementById('tableSelectMenu');
    if(!menu) return;
    menu.innerHTML = '';
    TABLE_NUMBERS.forEach(num => {
        const isOccupied = isTableOccupied(num);
        menu.innerHTML += `<li><a class="dropdown-item ${isOccupied ? 'text-danger' : ''}" href="#" onclick="selectMenuTable(${num})">
            Table ${num} ${isOccupied ? '🔴' : '🟢'}
        </a></li>`;
    });
    const display = document.getElementById('selectedTableDisplay');
    if(display) display.innerText = currentTable;
}

window.selectMenuTable = function(num) {
    if (isTableOccupied(num)) {
        showCustomAlert("Table Occupied", `Table ${num} is already occupied!`);
        return;
    }
    currentTable = num;
    const el = document.getElementById('selectedTableDisplay');
    if(el) el.innerText = num;
    renderTableMenu();
}

function formatPrice(price, isUSD = false) {
    if (price === 0) return isUSD ? "$0" : "0 LBP";
    if (isUSD) return "$" + price.toFixed(2);
    return price.toLocaleString() + " LBP";
}

function renderCategories() {
    const categoryContainer = document.getElementById('categoryContainer');
    if(!categoryContainer) return;
    categoryContainer.innerHTML = '';
    
    const wrapper = document.createElement('div');
    wrapper.className = 'categories-grid d-flex flex-wrap gap-2';
    
    menuData.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = `btn category-btn ${cat.category === currentCategory ? 'active' : ''}`;
        btn.innerHTML = `<i class="bi ${cat.icon} me-1"></i>${cat.category}`;
        btn.onclick = () => {
            currentCategory = cat.category;
            renderCategories();
            renderProducts(currentCategory);
            const searchInput = document.getElementById('searchInput');
            if(searchInput) searchInput.value = '';
        };
        wrapper.appendChild(btn);
    });
    
    categoryContainer.appendChild(wrapper);
}

function renderProducts(categoryName, searchQuery = "") {
    const productsGrid = document.getElementById('productsGrid');
    if(!productsGrid) return;
    productsGrid.innerHTML = '';
    let itemsToRender = [];
    
    if (searchQuery) {
        menuData.forEach(cat => {
            if(cat.items) {
                const matches = cat.items.filter(item => item.name && item.name.toLowerCase().includes(searchQuery.toLowerCase()));
                matches.forEach(m => itemsToRender.push({ ...m, isUSD: cat.isUSD }));
            }
        });
        document.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'));
    } else {
        const categoryObj = menuData.find(c => c.category === categoryName);
        if (categoryObj && categoryObj.items) itemsToRender = categoryObj.items.map(item => ({ ...item, isUSD: categoryObj.isUSD }));
    }

    if (itemsToRender.length === 0) {
        productsGrid.innerHTML = '<div class="col-12 text-center mt-5 text-muted"><p>No products found.</p></div>';
        return;
    }

    itemsToRender.forEach((item) => {
        const col = document.createElement('div');
        col.className = 'col-6 col-md-4 col-lg-3';
        
        let displayPrice = formatPrice(item.price || 0, item.isUSD);
        if(item.hasVariants) {
            displayPrice = `From ${formatPrice(item.basePrice || (item.options && item.options[0] ? item.options[0].price : 0), item.isUSD)}`;
        }
        if(item.isAskServer) displayPrice = "Ask Server";

        const safeId = item.id.replace(/'/g, "\\'");
        
        col.innerHTML = `
            <div class="product-card d-flex flex-column" onclick="handleProductClickById('${safeId}')">
                <div class="product-img-container"><i class="bi ${item.hasVariants ? 'bi-star-fill' : 'bi-cup-hot'}"></i></div>
                <div class="product-info flex-grow-1 d-flex flex-column justify-content-between">
                    <h6 class="product-title">${item.name || 'Unnamed'}</h6>
                    <div class="d-flex justify-content-between align-items-center mt-1">
                        <span class="product-price">${displayPrice}</span>
                        <button class="btn-add-product"><i class="bi bi-plus-lg"></i></button>
                    </div>
                </div>
            </div>
        `;
        productsGrid.appendChild(col);
    });
}

window.handleProductClickById = function(productId) {
    let foundItem = null;
    let foundCategory = null;
    
    for (let cat of menuData) {
        if (cat.items) {
            const item = cat.items.find(i => i.id === productId);
            if (item) {
                foundItem = item;
                foundCategory = cat;
                break;
            }
        }
    }
    
    if (!foundItem) {
        showCustomAlert("Error", "Product not found.");
        return;
    }
    
    const item = { ...foundItem, isUSD: foundCategory.isUSD };
    handleProductClick(item);
}

window.handleProductClick = function(item) {
    if (item.isAskServer) { 
        showCustomAlert("Ask Server", "Please ask server for this item's price."); 
        return; 
    }
    if (item.hasVariants) {
        openVariantModal(item);
    } else {
        addToCart({ 
            id: item.id, 
            name: item.name, 
            price: item.price || 0, 
            isUSD: item.isUSD || false, 
            quantity: 1, 
            notes: "" 
        });
    }
}

// --- Cart Logic ---
function openVariantModal(item) {
    currentItemForVariant = item;
    const container = document.getElementById('variantOptionsContainer');
    const title = document.getElementById('variantModalTitle');
    const notes = document.getElementById('itemNotes');
    
    if(title) title.innerText = item.name;
    if(notes) notes.value = '';
    if(container) container.innerHTML = '';
    
    if(item.options && container) {
        item.options.forEach((opt, index) => {
            const priceText = item.variantsType === 'flavors' ? '' : formatPrice(opt.price || 0, item.isUSD);
            container.innerHTML += `
                <div>
                    <input type="radio" name="variantOpt" id="opt_${index}" value="${index}" class="variant-option-input" ${index === 0 ? 'checked' : ''}>
                    <label for="opt_${index}" class="variant-option-label d-flex justify-content-between align-items-center">
                        <span>${opt.name}</span><span class="fw-bold">${priceText}</span>
                    </label>
                </div>
            `;
        });
    }
    if(variantModal) variantModal.show();
}

function confirmVariantSelection() {
    const selectedInput = document.querySelector('input[name="variantOpt"]:checked');
    if (!selectedInput) return;
    
    const optIndex = parseInt(selectedInput.value);
    const selectedOpt = currentItemForVariant.options[optIndex];
    const notesEl = document.getElementById('itemNotes');
    const notes = notesEl ? notesEl.value.trim() : "";
    
    let finalPrice = currentItemForVariant.variantsType === 'flavors' ? (currentItemForVariant.basePrice || 0) : (selectedOpt.price || 0);
    let finalName = currentItemForVariant.variantsType === 'flavors' ? `${selectedOpt.name} ${currentItemForVariant.name}` : `${currentItemForVariant.name} (${selectedOpt.name})`;
    
    addToCart({
        id: `${currentItemForVariant.id}_${optIndex}`, 
        name: finalName, 
        price: finalPrice, 
        isUSD: currentItemForVariant.isUSD, 
        quantity: 1, 
        notes: notes
    });
    if(variantModal) variantModal.hide();
}

function addToCart(newItem) {
    if (isTableOccupied(currentTable)) {
        showCustomAlert("Table Occupied", `Table ${currentTable} is occupied! Please choose another table.`);
        return;
    }
    
    const existingIndex = cart.findIndex(item => item.id === newItem.id && item.notes === newItem.notes);
    if (existingIndex > -1) cart[existingIndex].quantity += 1;
    else cart.push(newItem);
    
    saveCart();
    updateCartUI();
}

window.updateQty = function(index, change) {
    cart[index].quantity += change;
    if (cart[index].quantity <= 0) cart.splice(index, 1);
    saveCart(); updateCartUI();
}

window.removeItem = function(index) { 
    cart.splice(index, 1); 
    saveCart(); 
    updateCartUI(); 
}

function saveCart() { 
    safeSetItem('olivia_cart', JSON.stringify(cart)); 
}

function calculateTotal(cartItems) {
    let totalUSD = 0;
    cartItems.forEach(item => {
        const itemTotal = (item.price || 0) * (item.quantity || 1);
        if (item.isUSD) {
            totalUSD += itemTotal;
        } else {
            totalUSD += itemTotal / usdToLbpRate;
        }
    });
    return totalUSD;
}

function updateCartUI() {
    const cartItemsList = document.getElementById('cartItemsList');
    if(!cartItemsList) return;
    cartItemsList.innerHTML = '';
    
    if (cart.length === 0) {
        cartItemsList.innerHTML = `<div class="text-center text-muted mt-5 empty-cart-msg"><i class="bi bi-cart3 fs-2 d-block mb-2"></i>Cart is empty</div>`;
        const gt = document.getElementById('grandTotalAmount'); 
        if(gt) gt.innerText = '$0';
        const gtLBP = document.getElementById('grandTotalLBP');
        if(gtLBP) gtLBP.innerText = '0 LBP';
        return;
    }

    cart.forEach((item, index) => {
        const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
        cartItemsList.innerHTML += `
            <div class="cart-item">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <div class="cart-item-title">${item.name}</div>
                        ${item.notes ? `<div class="cart-item-meta fst-italic text-info"><i class="bi bi-info-circle"></i> ${item.notes}</div>` : ''}
                        <div class="cart-item-price mt-1">$${itemPrice.toFixed(2)}</div>
                    </div>
                    <div class="text-end">
                        <button class="btn-remove-item" onclick="removeItem(${index})"><i class="bi bi-x-lg"></i></button>
                        <div class="mt-2 qty-control">
                            <button class="qty-btn" onclick="updateQty(${index}, -1)"><i class="bi bi-dash"></i></button>
                            <span class="qty-val">${item.quantity}</span>
                            <button class="qty-btn" onclick="updateQty(${index}, 1)"><i class="bi bi-plus"></i></button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    const total = calculateTotal(cart);
    const gt = document.getElementById('grandTotalAmount'); 
    if(gt) gt.innerText = '$' + total.toFixed(2);
    
    const gtLBP = document.getElementById('grandTotalLBP');
    if(gtLBP) gtLBP.innerText = (total * usdToLbpRate).toLocaleString() + ' LBP';
    
    cartItemsList.scrollTop = cartItemsList.scrollHeight;
}

// --- Order Processing (Legacy - Kept for Hold) ---
function processCheckout(status) {
    if (cart.length === 0) { 
        showCustomAlert("Cart Empty", "Cart is empty!"); 
        return; 
    }
    
    if (isTableOccupied(currentTable)) {
        showCustomAlert("Table Occupied", `Table ${currentTable} is occupied! Please choose another table.`);
        return;
    }
    
    const btnDineIn = document.getElementById('btnDineIn');
    const orderType = (btnDineIn && btnDineIn.classList.contains('active')) ? 'Dine In' : 'Take Away';
    const total = calculateTotal(cart);
    
    const newOrder = {
        id: orderCounter, 
        table: currentTable, 
        type: orderType, 
        status: status,
        items: [...cart], 
        total: total,
        timestamp: new Date().getTime(),
        dateStr: new Date().toISOString().split('T')[0],
        timeStr: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
    };
    
    ordersList.push(newOrder);
    safeSetItem('olivia_orders', JSON.stringify(ordersList));
    
    if (status !== 'Hold') {
        showReceipt(cart, orderCounter, currentTable, total, true);
        showCustomAlert("Order Complete", `Order paid.`);
    } else {
        showCustomAlert("Order on Hold", `Order saved. You can pay later.`);
    }
    
    cart = []; saveCart(); updateCartUI();
    orderCounter++;
    const numEl = document.getElementById('orderNumber');
    if(numEl) numEl.innerText = `#${orderCounter.toString().padStart(3, '0')}`;
    renderOrdersTable();
    renderTableMenu();
    updateActiveOrdersBadge();
    updateDashboardStats();
    updateSettingsInfo();
}

// --- DELETE Order ---
window.deleteOrderFromList = function(orderId) {
    customConfirm(`⚠️ DELETE ORDER PERMANENTLY?`, () => {
        ordersList = ordersList.filter(o => o.id !== orderId);
        safeSetItem('olivia_orders', JSON.stringify(ordersList));
        renderOrdersTable();
        renderTableMenu();
        updateActiveOrdersBadge();
        updateDashboardStats();
        updateSettingsInfo();
        showCustomAlert("Deleted", `Order has been permanently deleted.`);
    });
}

// --- DELETE Purchase ---
window.deletePurchase = function(index) {
    customConfirm("Delete this purchase entry?", () => {
        purchasesList.splice(index, 1);
        savePurchases();
        renderPurchasesTable('');
        updatePurchaseStats();
        updateDashboardStats();
        updateSettingsInfo();
        showCustomAlert("Deleted", "Purchase removed.");
    });
}

// --- Edit Purchase ---
window.openEditPurchase = function(index) {
    const purchase = purchasesList[index];
    if(!purchase) return;
    
    document.getElementById('editPurchaseIndex').value = index;
    document.getElementById('purchaseModalTitle').innerText = 'Edit Purchase';
    document.getElementById('purchaseSupplier').value = purchase.supplier || '';
    document.getElementById('purchaseDate').value = purchase.date || '';
    document.getElementById('purchaseItem').value = purchase.item || '';
    document.getElementById('purchaseCategory').value = purchase.category || 'Other';
    document.getElementById('purchaseQty').value = purchase.qty || 1;
    document.getElementById('purchaseUnitPrice').value = purchase.unitPrice || 0;
    document.getElementById('purchaseNotes').value = purchase.notes || '';
    calculatePurchaseTotal();
    
    if(purchaseModal) purchaseModal.show();
}

// --- Save Purchase ---
window.savePurchase = function() {
    const supplier = document.getElementById('purchaseSupplier').value.trim();
    const date = document.getElementById('purchaseDate').value;
    const item = document.getElementById('purchaseItem').value.trim();
    const category = document.getElementById('purchaseCategory').value;
    const qty = parseInt(document.getElementById('purchaseQty').value) || 1;
    const unitPrice = parseFloat(document.getElementById('purchaseUnitPrice').value) || 0;
    const notes = document.getElementById('purchaseNotes').value.trim();
    const total = qty * unitPrice;
    const editIndex = parseInt(document.getElementById('editPurchaseIndex').value);
    
    if(!supplier || !date || !item) {
        showCustomAlert("Error", "Please fill in all required fields.");
        return;
    }
    
    const purchaseData = {
        supplier,
        date,
        item,
        category,
        qty,
        unitPrice,
        total,
        notes,
        timestamp: new Date().getTime()
    };
    
    if(editIndex >= 0) {
        purchasesList[editIndex] = purchaseData;
        showCustomAlert("Success", "Purchase updated!");
    } else {
        purchasesList.push(purchaseData);
        showCustomAlert("Success", "Purchase added!");
    }
    
    savePurchases();
    renderPurchasesTable('');
    updatePurchaseStats();
    updateDashboardStats();
    updateSettingsInfo();
    
    if(purchaseModal) purchaseModal.hide();
    document.getElementById('editPurchaseIndex').value = '-1';
    document.getElementById('purchaseModalTitle').innerText = 'Add Purchase';
    document.getElementById('purchaseForm').reset();
}

window.openAddPurchaseModal = function() {
    document.getElementById('editPurchaseIndex').value = '-1';
    document.getElementById('purchaseModalTitle').innerText = 'Add Purchase';
    document.getElementById('purchaseForm').reset();
    document.getElementById('purchaseDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('purchaseQty').value = 1;
    document.getElementById('purchaseUnitPrice').value = 0;
    document.getElementById('purchaseTotal').value = '0.00';
    if(purchaseModal) purchaseModal.show();
}

// --- Render Purchases Table ---
function renderPurchasesTable(searchQuery = "") {
    const tbody = document.getElementById('purchasesTableBody');
    const noMessage = document.getElementById('noPurchasesMessage');
    if(!tbody) return;
    
    tbody.innerHTML = '';
    
    let filtered = [...purchasesList];
    if (searchQuery) {
        filtered = filtered.filter(p => 
            p.supplier.toLowerCase().includes(searchQuery) ||
            p.item.toLowerCase().includes(searchQuery) ||
            p.category.toLowerCase().includes(searchQuery)
        );
    }
    
    if (filtered.length === 0) {
        if(noMessage) noMessage.classList.remove('d-none');
        return;
    }
    if(noMessage) noMessage.classList.add('d-none');
    
    const sorted = filtered.sort((a, b) => b.date.localeCompare(a.date) || b.timestamp - a.timestamp);
    
    sorted.forEach((purchase, index) => {
        const actualIndex = purchasesList.indexOf(purchase);
        const totalLBP = purchase.total * usdToLbpRate;
        
        tbody.innerHTML += `
            <tr>
                <td>${new Date(purchase.date + 'T00:00:00').toLocaleDateString('en-GB')}</td>
                <td class="fw-bold">${purchase.supplier}</td>
                <td>${purchase.item}</td>
                <td><span class="badge bg-secondary">${purchase.category}</span></td>
                <td>${purchase.qty}</td>
                <td>$${purchase.unitPrice.toFixed(2)}</td>
                <td class="fw-bold text-danger">$${purchase.total.toFixed(2)}</td>
                <td class="text-muted small">${totalLBP.toLocaleString()} LBP</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-olive me-1" onclick="openEditPurchase(${actualIndex})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deletePurchase(${actualIndex})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

// --- Update Purchase Stats ---
function updatePurchaseStats() {
    const total = calculateTotalPurchases(purchasesList);
    const monthPurchases = getMonthPurchases();
    const todayPurchases = getTodayPurchases();
    const totalItems = purchasesList.length;
    
    document.getElementById('purchaseTotal').innerText = '$' + total.toFixed(2);
    document.getElementById('purchaseTotalLBP').innerText = (total * usdToLbpRate).toLocaleString() + ' LBP';
    document.getElementById('purchaseMonthTotal').innerText = '$' + calculateTotalPurchases(monthPurchases).toFixed(2);
    document.getElementById('purchaseMonthCount').innerText = monthPurchases.length + ' purchases';
    document.getElementById('purchaseTodayTotal').innerText = '$' + calculateTotalPurchases(todayPurchases).toFixed(2);
    document.getElementById('purchaseTodayCount').innerText = todayPurchases.length + ' purchases';
    document.getElementById('purchaseTotalItems').innerText = totalItems;
}

// --- Render Orders Table ---
function renderOrdersTable() {
    const tbody = document.getElementById('ordersTableBody');
    const noOrders = document.getElementById('noOrdersMessage');
    if(!tbody) return;
    
    tbody.innerHTML = '';
    
    let filteredOrders = ordersList;
    if (showOnlyActiveOrders) {
        filteredOrders = getActiveOrders();
    }
    
    if (filteredOrders.length === 0) { 
        if(noOrders) {
            noOrders.classList.remove('d-none');
            if (showOnlyActiveOrders) {
                noOrders.innerHTML = `
                    <i class="bi bi-check-circle fs-1 d-block mb-3 opacity-50 text-success"></i>
                    <h5 class="fw-bold">No Active Orders</h5>
                    <p>All orders have been paid or completed.</p>
                `;
            } else {
                noOrders.innerHTML = `
                    <i class="bi bi-receipt fs-1 d-block mb-3 opacity-50"></i>
                    <h5 class="fw-bold">No Orders Yet</h5>
                    <p>Orders will appear here once they are placed.</p>
                `;
            }
        }
        return; 
    }
    if(noOrders) noOrders.classList.add('d-none');
    
    const sorted = [...filteredOrders].sort((a,b) => b.id - a.id);
    
    sorted.forEach(order => {
        let badgeClass = 'bg-secondary';
        if (order.status && order.status.includes('Paid')) badgeClass = 'bg-success';
        if (order.status === 'Hold' || order.status === 'Unpaid') badgeClass = 'bg-warning text-dark';
        
        const total = order.total || 0;
        const totalLBP = total * usdToLbpRate;
        const itemCount = order.items ? order.items.reduce((sum, item) => sum + (item.quantity || 1), 0) : 0;
        
        const isPaid = order.status && order.status.includes('Paid');
        const isHold = order.status === 'Hold' || order.status === 'Unpaid';
        
        const payBtn = isHold ? 
            `<button class="btn btn-sm btn-success me-1" onclick="markOrderAsPaid(${order.id})" title="Pay Order">
                <i class="bi bi-cash"></i> Pay
            </button>` : '';
        
        tbody.innerHTML += `
            <tr class="${!isPaid ? 'table-warning' : ''}">
                <td>${order.timeStr || ''}</td>
                <td>${order.type || ''}</td>
                <td>Table ${order.table || '1'}</td>
                <td>${itemCount}</td>
                <td class="fw-bold text-success">$${total.toFixed(2)}</td>
                <td class="text-muted small">${totalLBP.toLocaleString()} LBP</td>
                <td><span class="badge ${badgeClass}">${order.status || 'Unknown'}</span></td>
                <td class="text-end">
                    ${payBtn}
                    <button class="btn btn-sm btn-outline-info me-1" onclick="viewOrderDetails(${order.id})" title="View Details">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-info me-1" onclick="reprintOrder(${order.id})" title="Reprint">
                        <i class="bi bi-printer"></i>
                    </button>
                    <button class="btn btn-sm btn-olive me-1" onclick="openEditOrder(${order.id})" title="Edit">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteOrderFromList(${order.id})" title="Delete">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    updateActiveOrdersBadge();
}

window.reprintOrder = function(orderId) {
    const order = ordersList.find(o => o.id === orderId);
    if(order) {
        showReceipt(order.items, order.id, order.table, order.total, true);
        showCustomAlert("Printing", `Reprinting order`);
    }
}

// --- Edit Order Functions ---
window.openEditOrder = function(orderId) {
    const order = ordersList.find(o => o.id === orderId);
    if(!order) { 
        showCustomAlert("Error", "Order not found."); 
        return; 
    }
    
    editingOrderId = orderId;
    
    const idInput = document.getElementById('editOrderIdInput');
    if(idInput) idInput.value = orderId;
    
    const typeSelect = document.getElementById('editOrderType');
    if(typeSelect) typeSelect.value = order.type || 'Dine In';
    
    const tableSelect = document.getElementById('editOrderTable');
    if(tableSelect) {
        tableSelect.innerHTML = '';
        TABLE_NUMBERS.forEach(num => {
            const opt = document.createElement('option');
            opt.value = num;
            opt.textContent = `Table ${num}`;
            if(num === order.table) opt.selected = true;
            if (isTableOccupied(num, orderId)) {
                opt.disabled = true;
                opt.textContent += ' 🔴';
            }
            tableSelect.appendChild(opt);
        });
    }
    
    const statusSelect = document.getElementById('editOrderStatus');
    if(statusSelect) statusSelect.value = order.status || 'Hold';
    
    window._editOrderItems = JSON.parse(JSON.stringify(order.items || []));
    renderEditOrderItems();
    recalcEditOrderTotal();
    
    if(editOrderModal) editOrderModal.show();
}

window.updateEditOrderItem = function(index, field, value) {
    if(!window._editOrderItems) return;
    if(window._editOrderItems[index]) {
        if(field === 'quantity') {
            window._editOrderItems[index].quantity = parseInt(value) || 1;
        } else if(field === 'price') {
            window._editOrderItems[index].price = parseFloat(value) || 0;
        }
        recalcEditOrderTotal();
    }
}

window.removeEditOrderItem = function(index) {
    if(window._editOrderItems) {
        window._editOrderItems.splice(index, 1);
        renderEditOrderItems();
        recalcEditOrderTotal();
    }
}

function renderEditOrderItems() {
    const itemsBody = document.getElementById('editOrderItemsBody');
    if(!itemsBody || !window._editOrderItems) return;
    itemsBody.innerHTML = '';
    window._editOrderItems.forEach((item, idx) => {
        const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
        const total = itemPrice * (item.quantity || 1);
        itemsBody.innerHTML += `
            <tr>
                <td>${item.name}</td>
                <td>
                    <input type="number" class="form-control form-control-sm" style="width: 60px;" 
                           value="${item.quantity || 1}" min="1" 
                           onchange="updateEditOrderItem(${idx}, 'quantity', this.value)">
                </td>
                <td>
                    <input type="number" class="form-control form-control-sm" style="width: 80px;" 
                           value="${itemPrice.toFixed(2)}" step="0.01" 
                           onchange="updateEditOrderItem(${idx}, 'price', this.value)">
                </td>
                <td>$${total.toFixed(2)}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="removeEditOrderItem(${idx})">
                        <i class="bi bi-x"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

function recalcEditOrderTotal() {
    if(!window._editOrderItems) return;
    let total = 0;
    window._editOrderItems.forEach(item => {
        const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
        total += itemPrice * (item.quantity || 1);
    });
    
    document.getElementById('editOrderSubtotal').value = total.toFixed(2);
    document.getElementById('editOrderTotal').value = total.toFixed(2);
}

// --- Add Item to Order ---
window.openAddItemToOrderModal = function() {
    if(addItemToOrderModal) {
        document.getElementById('addItemSearchInput').value = '';
        document.getElementById('addItemSelectedContainer').style.display = 'none';
        addItemCurrentCategory = menuData.length > 0 ? menuData[0].category : '';
        renderAddItemCategories();
        renderAddItemProducts();
        addItemToOrderModal.show();
    }
}

function renderAddItemCategories() {
    const container = document.getElementById('addItemCategoryContainer');
    if(!container) return;
    container.innerHTML = '';
    
    menuData.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = `btn category-btn ${cat.category === addItemCurrentCategory ? 'active' : ''}`;
        btn.innerHTML = `<i class="bi ${cat.icon} me-1"></i>${cat.category}`;
        btn.onclick = () => {
            addItemCurrentCategory = cat.category;
            renderAddItemCategories();
            renderAddItemProducts();
            document.getElementById('addItemSearchInput').value = '';
        };
        container.appendChild(btn);
    });
}

function renderAddItemProducts(searchQuery = "") {
    const grid = document.getElementById('addItemProductsGrid');
    if(!grid) return;
    grid.innerHTML = '';
    let itemsToRender = [];
    
    if (searchQuery) {
        menuData.forEach(cat => {
            if(cat.items) {
                const matches = cat.items.filter(item => item.name && item.name.toLowerCase().includes(searchQuery.toLowerCase()));
                matches.forEach(m => itemsToRender.push({ ...m, isUSD: cat.isUSD }));
            }
        });
        document.querySelectorAll('#addItemCategoryContainer .category-btn').forEach(btn => btn.classList.remove('active'));
    } else {
        const categoryObj = menuData.find(c => c.category === addItemCurrentCategory);
        if (categoryObj && categoryObj.items) itemsToRender = categoryObj.items.map(item => ({ ...item, isUSD: categoryObj.isUSD }));
    }

    if (itemsToRender.length === 0) {
        grid.innerHTML = '<div class="col-12 text-center text-muted py-3"><p>No products found.</p></div>';
        return;
    }

    itemsToRender.forEach((item) => {
        const col = document.createElement('div');
        col.className = 'col-6 col-md-4 col-lg-3';
        
        let displayPrice = formatPrice(item.price || 0, item.isUSD);
        if(item.hasVariants) {
            displayPrice = `From ${formatPrice(item.basePrice || (item.options && item.options[0] ? item.options[0].price : 0), item.isUSD)}`;
        }
        if(item.isAskServer) displayPrice = "Ask Server";
        
        col.innerHTML = `
            <div class="product-card d-flex flex-column" onclick="selectAddItemProduct('${item.id}')">
                <div class="product-img-container" style="height: 60px;">
                    <i class="bi ${item.hasVariants ? 'bi-star-fill' : 'bi-cup-hot'}" style="font-size: 1.8rem;"></i>
                </div>
                <div class="product-info" style="padding: 8px 10px;">
                    <h6 class="product-title" style="font-size: 0.75rem;">${item.name || 'Unnamed'}</h6>
                    <div class="d-flex justify-content-between align-items-center mt-1">
                        <span class="product-price" style="font-size: 0.7rem;">${displayPrice}</span>
                        <button class="btn-add-product" style="width: 24px; height: 24px; font-size: 0.7rem;">
                            <i class="bi bi-plus-lg"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        grid.appendChild(col);
    });
}

window.selectAddItemProduct = function(productId) {
    let foundItem = null;
    let foundCategory = null;
    
    for (let cat of menuData) {
        if (cat.items) {
            const item = cat.items.find(i => i.id === productId);
            if (item) {
                foundItem = item;
                foundCategory = cat;
                break;
            }
        }
    }
    
    if (!foundItem) { 
        showCustomAlert("Error", "Product not found."); 
        return; 
    }
    if (foundItem.isAskServer) { 
        showCustomAlert("Ask Server", "Please ask server for price."); 
        return; 
    }
    
    const container = document.getElementById('addItemSelectedContainer');
    const nameInput = document.getElementById('addItemSelectedName');
    const idInput = document.getElementById('addItemSelectedId');
    const isUSDInput = document.getElementById('addItemSelectedIsUSD');
    const priceInput = document.getElementById('addItemSelectedPrice');
    const qtyInput = document.getElementById('addItemQuantity');
    const priceField = document.getElementById('addItemPrice');
    
    if(container) container.style.display = 'block';
    if(nameInput) nameInput.value = foundItem.name;
    if(idInput) idInput.value = foundItem.id;
    if(isUSDInput) isUSDInput.value = foundCategory.isUSD;
    if(priceInput) priceInput.value = foundItem.price || 0;
    if(qtyInput) qtyInput.value = 1;
    if(priceField) priceField.value = foundItem.price || 0;
}

window.confirmAddItemToOrder = function() {
    const nameInput = document.getElementById('addItemSelectedName');
    const idInput = document.getElementById('addItemSelectedId');
    const isUSDInput = document.getElementById('addItemSelectedIsUSD');
    const qtyInput = document.getElementById('addItemQuantity');
    const priceField = document.getElementById('addItemPrice');
    
    if(!nameInput || !nameInput.value) { 
        showCustomAlert("Error", "Please select a product first."); 
        return; 
    }
    
    const newItem = {
        id: idInput.value + '_manual',
        name: nameInput.value,
        price: parseFloat(priceField.value) || 0,
        isUSD: isUSDInput.value === 'true',
        quantity: parseInt(qtyInput.value) || 1,
        notes: "Added manually"
    };
    
    if(!window._editOrderItems) window._editOrderItems = [];
    window._editOrderItems.push(newItem);
    renderEditOrderItems();
    recalcEditOrderTotal();
    
    document.getElementById('addItemSelectedContainer').style.display = 'none';
    document.getElementById('addItemSelectedName').value = '';
    
    if(addItemToOrderModal) addItemToOrderModal.hide();
    showCustomAlert("Item Added", `${newItem.name} added to order.`);
}

window.saveEditedOrder = function() {
    const orderId = parseInt(document.getElementById('editOrderIdInput').value);
    const order = ordersList.find(o => o.id === orderId);
    if(!order) { 
        showCustomAlert("Error", "Order not found."); 
        return; 
    }
    
    const newTable = parseInt(document.getElementById('editOrderTable').value);
    if (newTable !== order.table && isTableOccupied(newTable, orderId)) {
        showCustomAlert("Table Occupied", `Table ${newTable} is already occupied!`);
        return;
    }
    
    order.type = document.getElementById('editOrderType').value;
    order.table = newTable;
    order.status = document.getElementById('editOrderStatus').value;
    
    if(window._editOrderItems) {
        order.items = window._editOrderItems;
    }
    
    const total = parseFloat(document.getElementById('editOrderTotal').value) || 0;
    order.total = total;
    
    safeSetItem('olivia_orders', JSON.stringify(ordersList));
    renderOrdersTable();
    renderTableMenu();
    updateActiveOrdersBadge();
    window._editOrderItems = null;
    if(editOrderModal) editOrderModal.hide();
    showCustomAlert("Success", `Order updated successfully!`);
}

// --- Products Management ---
function renderCategoriesTable(searchQuery = "") {
    const tbody = document.getElementById('categoriesTableBody');
    const noMessage = document.getElementById('noCategoriesMessage');
    const countBadge = document.getElementById('categoriesCountBadge');
    
    if (!tbody) return;
    tbody.innerHTML = '';
    
    let filteredCategories = menuData;
    
    if (searchQuery) {
        filteredCategories = menuData.filter(cat => 
            cat.category && cat.category.toLowerCase().includes(searchQuery)
        );
    }
    
    if (countBadge) {
        countBadge.textContent = `${filteredCategories.length} categor${filteredCategories.length !== 1 ? 'ies' : 'y'}`;
    }
    
    if (filteredCategories.length === 0) {
        if (noMessage) noMessage.classList.remove('d-none');
        return;
    }
    if (noMessage) noMessage.classList.add('d-none');
    
    filteredCategories.forEach((cat, index) => {
        const originalIndex = menuData.findIndex(c => c.category === cat.category);
        const itemCount = cat.items ? cat.items.length : 0;
        
        tbody.innerHTML += `
            <tr>
                <td class="fw-bold"><i class="bi ${cat.icon} me-2 text-olive"></i>${cat.category}</td>
                <td><code>${cat.icon}</code></td>
                <td><span class="badge ${cat.isUSD ? 'bg-olive' : 'bg-secondary'}">${cat.isUSD ? 'USD' : 'LBP'}</span></td>
                <td>${itemCount}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-olive me-1" onclick="openEditCategoryModal(${originalIndex})"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-danger" onclick="deleteCategory(${originalIndex})"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

window.openAddCategoryModal = function() {
    const frm = document.getElementById('categoryForm');
    if(frm) frm.reset();
    document.getElementById('editCategoryIndex').value = '-1';
    document.getElementById('catModalTitle').innerText = 'Add Category';
    if(categoryModal) categoryModal.show();
}

window.openEditCategoryModal = function(index) {
    const cat = menuData[index];
    if(!cat) return;
    document.getElementById('editCategoryIndex').value = index;
    document.getElementById('catName').value = cat.category;
    document.getElementById('catIcon').value = cat.icon;
    document.getElementById('catIsUSD').checked = cat.isUSD;
    document.getElementById('catModalTitle').innerText = 'Edit Category';
    if(categoryModal) categoryModal.show();
}

window.saveCategory = function() {
    const nameEl = document.getElementById('catName');
    if(!nameEl) return;
    const name = nameEl.value.trim();
    const iconEl = document.getElementById('catIcon');
    const icon = iconEl ? iconEl.value.trim() : 'bi-star';
    const isUSDEl = document.getElementById('catIsUSD');
    const isUSD = isUSDEl ? isUSDEl.checked : false;
    const editIndex = parseInt(document.getElementById('editCategoryIndex').value);
    
    if(!name) { 
        showCustomAlert("Error", "Category name is required."); 
        return; 
    }
    
    if(editIndex === -1) {
        if(menuData.some(c => c.category.toLowerCase() === name.toLowerCase())) {
            showCustomAlert("Error", "Category already exists!");
            return;
        }
        menuData.push({ category: name, icon: icon || 'bi-star', isUSD: isUSD, items: [] });
        showCustomAlert("Success", "Category added!");
    } else {
        menuData[editIndex].category = name;
        menuData[editIndex].icon = icon || 'bi-star';
        menuData[editIndex].isUSD = isUSD;
        showCustomAlert("Success", "Category updated!");
    }
    
    saveMenuData();
    renderCategoriesTable('');
    renderCategories();
    updateSettingsInfo();
    if(categoryModal) categoryModal.hide();
}

window.deleteCategory = function(index) {
    customConfirm("Delete category and all its products?", () => {
        menuData.splice(index, 1);
        saveMenuData();
        renderCategoriesTable('');
        renderCategories();
        updateSettingsInfo();
        showCustomAlert("Deleted", "Category removed.");
    });
}

function renderProductsTable(searchQuery = "") {
    const tbody = document.getElementById('productsTableBody');
    const noMessage = document.getElementById('noProductsMessage');
    const countBadge = document.getElementById('productsCountBadge');
    
    if (!tbody) return;
    tbody.innerHTML = '';
    
    let allProducts = [];
    let totalProducts = 0;
    
    menuData.forEach((cat, catIndex) => {
        if (!cat.items) return;
        cat.items.forEach((item, itemIndex) => {
            const itemData = {
                ...item,
                category: cat.category,
                categoryIndex: catIndex,
                itemIndex: itemIndex,
                isUSD: cat.isUSD
            };
            allProducts.push(itemData);
        });
    });
    
    if (searchQuery) {
        allProducts = allProducts.filter(p => {
            const nameMatch = p.name && p.name.toLowerCase().includes(searchQuery);
            const idMatch = p.id && p.id.toLowerCase().includes(searchQuery);
            return nameMatch || idMatch;
        });
    }
    
    totalProducts = allProducts.length;
    
    if (countBadge) {
        countBadge.textContent = `${totalProducts} product${totalProducts !== 1 ? 's' : ''}`;
    }
    
    if (allProducts.length === 0) {
        if (noMessage) noMessage.classList.remove('d-none');
        return;
    }
    if (noMessage) noMessage.classList.add('d-none');
    
    allProducts.forEach((item) => {
        let priceDisplay = item.hasVariants ? "Variants" : (item.price || 0);
        if (item.isAskServer) priceDisplay = "Ask Server";
        
        tbody.innerHTML += `
            <tr>
                <td class="text-muted small">${item.id}</td>
                <td class="fw-bold">${item.name}</td>
                <td><span class="badge bg-secondary">${item.category}</span></td>
                <td>${priceDisplay}</td>
                <td>${item.isUSD ? 'USD' : 'LBP'}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-olive me-1" onclick="openEditProductModal(${item.categoryIndex}, ${item.itemIndex})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteProduct(${item.categoryIndex}, ${item.itemIndex})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

window.openAddProductModal = function() {
    const catSelect = document.getElementById('prodCat');
    if(!catSelect) return;
    catSelect.innerHTML = '';
    if(menuData.length === 0) {
        showCustomAlert("Error", "Please create a Category first.");
        return;
    }
    menuData.forEach((cat, i) => { 
        catSelect.innerHTML += `<option value="${i}">${cat.category} (${cat.isUSD ? 'USD' : 'LBP'})</option>`; 
    });
    
    const frm = document.getElementById('productForm');
    if(frm) frm.reset();
    
    const idEl = document.getElementById('prodId');
    if(idEl) idEl.value = 'p' + Math.floor(Math.random()*10000);
    
    document.getElementById('productModalTitle').innerText = 'Add Product';
    if(productModal) productModal.show();
}

window.saveProduct = function() {
    const idEl = document.getElementById('prodId');
    const nameEl = document.getElementById('prodName');
    const catSelect = document.getElementById('prodCat');
    const priceEl = document.getElementById('prodPrice');
    const askServerEl = document.getElementById('prodAskServer');
    
    if(!idEl || !nameEl || !catSelect) return;
    
    const id = idEl.value.trim();
    const name = nameEl.value.trim();
    const catIndex = parseInt(catSelect.value);
    let price = priceEl ? (parseFloat(priceEl.value) || 0) : 0;
    const askServer = askServerEl ? askServerEl.checked : false;
    
    if(!id || !name) { 
        showCustomAlert("Error", "ID and Name required."); 
        return; 
    }
    if(!menuData[catIndex]) { 
        showCustomAlert("Error", "Invalid category."); 
        return; 
    }
    
    if(menuData[catIndex].items.some(item => item.id === id)) {
        showCustomAlert("Error", "Product ID already exists in this category.");
        return;
    }
    
    if(!menuData[catIndex].items) menuData[catIndex].items = [];
    menuData[catIndex].items.push({ id: id, name: name, price: price, isAskServer: askServer });
    saveMenuData();
    renderProductsTable('');
    if(menuData[catIndex].category === currentCategory) renderProducts(currentCategory);
    updateSettingsInfo();
    if(productModal) productModal.hide();
    showCustomAlert("Success", "Product added!");
}

window.deleteProduct = function(catIndex, itemIndex) {
    customConfirm("Delete this product?", () => {
        menuData[catIndex].items.splice(itemIndex, 1);
        saveMenuData();
        renderProductsTable('');
        renderProducts(currentCategory);
        updateSettingsInfo();
        showCustomAlert("Deleted", "Product removed.");
    });
}

window.openEditProductModal = function(catIndex, itemIndex) {
    const cat = menuData[catIndex];
    const item = cat.items[itemIndex];
    
    if(!item) return;
    
    document.getElementById('editCatIndex').value = catIndex;
    document.getElementById('editItemIndex').value = itemIndex;
    document.getElementById('editProdId').value = item.id || '';
    document.getElementById('editProdName').value = item.name || '';
    
    let displayPrice = item.price || 0;
    if(!cat.isUSD) {
        displayPrice = item.price / usdToLbpRate;
    }
    document.getElementById('editProdPrice').value = displayPrice.toFixed(2);
    document.getElementById('editProdAskServer').checked = item.isAskServer || false;
    
    if(editProductModal) editProductModal.show();
}

window.saveEditedProduct = function() {
    const catIndex = parseInt(document.getElementById('editCatIndex').value);
    const itemIndex = parseInt(document.getElementById('editItemIndex').value);
    const name = document.getElementById('editProdName').value.trim();
    let price = parseFloat(document.getElementById('editProdPrice').value) || 0;
    const askServer = document.getElementById('editProdAskServer').checked;
    
    if(!name) { 
        showCustomAlert("Error", "Product name is required."); 
        return; 
    }
    
    if(!menuData[catIndex] || !menuData[catIndex].items[itemIndex]) {
        showCustomAlert("Error", "Product not found.");
        return;
    }
    
    if(!menuData[catIndex].isUSD) {
        price = price * usdToLbpRate;
    }
    
    menuData[catIndex].items[itemIndex].name = name;
    menuData[catIndex].items[itemIndex].price = price;
    menuData[catIndex].items[itemIndex].isAskServer = askServer;
    
    saveMenuData();
    renderProductsTable('');
    renderProducts(currentCategory);
    updateSettingsInfo();
    if(editProductModal) editProductModal.hide();
    showCustomAlert("Success", "Product updated!");
}

// --- Dashboard ---
function updateDashboardStats() {
    const today = new Date().toISOString().split('T')[0];
    let todaySales = 0;
    let todayOrdersCount = 0;
    let heldOrdersCount = 0;
    let totalItemsToday = 0;
    let activeOrders = 0;
    let todayPurchasesTotal = 0;
    let todayPurchasesCount = 0;
    
    ordersList.forEach(o => {
        const isActive = o.status === 'Hold' || o.status === 'Unpaid' || 
                        (o.status && !o.status.includes('Paid'));
        if (isActive) activeOrders++;
        
        if(o.dateStr === today) {
            if(o.status && o.status.includes('Paid')) { 
                todaySales += (o.total || 0); 
                todayOrdersCount++;
                if(o.items) {
                    o.items.forEach(item => {
                        totalItemsToday += (item.quantity || 1);
                    });
                }
            }
            if(o.status === 'Hold' || o.status === 'Unpaid') heldOrdersCount++;
        }
    });
    
    purchasesList.forEach(p => {
        if(p.date === today) {
            todayPurchasesTotal += p.total || 0;
            todayPurchasesCount++;
        }
    });
    
    const netProfit = todaySales - todayPurchasesTotal;
    const profitMargin = todaySales > 0 ? ((netProfit / todaySales) * 100) : 0;
    
    const dashTotalSales = document.getElementById('dashTotalSales');
    const dashSalesCount = document.getElementById('dashSalesCount');
    const dashTotalOrders = document.getElementById('dashTotalOrders');
    const dashTotalItems = document.getElementById('dashTotalItems');
    const dashTotalPurchases = document.getElementById('dashTotalPurchases');
    const dashPurchasesCount = document.getElementById('dashPurchasesCount');
    const dashNetProfit = document.getElementById('dashNetProfit');
    const dashProfitMargin = document.getElementById('dashProfitMargin');
    
    if (dashTotalSales) dashTotalSales.innerText = '$' + todaySales.toFixed(2);
    if (dashSalesCount) dashSalesCount.innerText = `${todayOrdersCount} orders`;
    if (dashTotalOrders) dashTotalOrders.innerText = todayOrdersCount;
    if (dashTotalItems) dashTotalItems.innerText = totalItemsToday;
    if (dashTotalPurchases) dashTotalPurchases.innerText = '$' + todayPurchasesTotal.toFixed(2);
    if (dashPurchasesCount) dashPurchasesCount.innerText = `${todayPurchasesCount} purchases`;
    if (dashNetProfit) dashNetProfit.innerText = '$' + netProfit.toFixed(2);
    if (dashProfitMargin) dashProfitMargin.innerText = `Margin: ${profitMargin.toFixed(1)}%`;
}

// --- Receipt ---
function showReceipt(items, orderNum, tableNum, totalAmount, autoPrint = false) {
    if (!items || items.length === 0) return;
    const content = document.getElementById('receiptContent');
    if(!content) return;
    let itemsHTML = '';
    let total = totalAmount || calculateTotal(items);
    const totalLBP = total * usdToLbpRate;
    
    const footerMsg = safeGetItem('olivia_receipt_footer') || 'Thank you for visiting Olivia Coffee Lounge!';
    const headerMsg = safeGetItem('olivia_receipt_header') || 'OLIVIA COFFEE LOUNGE';
    const showBarcode = safeGetItem('olivia_show_barcode') !== 'false';
    const showLogo = safeGetItem('olivia_show_logo') !== 'false';
    
    items.forEach(item => {
        const itemPrice = item.isUSD ? item.price : (item.price / usdToLbpRate);
        const itemTotal = itemPrice * (item.quantity || 1);
        const itemTotalLBP = itemTotal * usdToLbpRate;
        itemsHTML += `
            <div class="receipt-item">
                <span class="receipt-item-name">${item.name} x${item.quantity || 1}</span>
                <span class="receipt-item-price">$${itemTotal.toFixed(2)}</span>
            </div>
            <div style="font-size:0.6rem; color:#888; text-align:right; padding-right:2px; margin-top:-2px; margin-bottom:4px;">
                ${itemTotalLBP.toLocaleString()} LBP
            </div>
            ${item.notes ? `<div class="receipt-sub">- ${item.notes}</div>` : ''}
        `;
    });
    
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB');
    const timeStr = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    content.innerHTML = `
        <div class="receipt-header">
            ${showLogo ? `
                <div class="receipt-logo">☕ OLIVIA</div>
                <div style="font-size:0.8rem; font-weight:600; letter-spacing:3px; color:#556B2F;">${headerMsg}</div>
            ` : ''}
            <div class="receipt-address">Mazboud • ${dateStr} ${timeStr}</div>
            <div style="font-size:0.7rem; margin-top:6px;">
                Table ${tableNum || 1} • Order #${orderNum.toString().padStart(3, '0')}
            </div>
        </div>
        <div style="margin-bottom:6px; font-size:0.75rem; font-weight:bold;">ITEMS</div>
        ${itemsHTML}
        <div class="receipt-divider"></div>
        <div class="receipt-totals">
            <div class="receipt-total-row receipt-grand-total">
                <span>TOTAL (USD)</span>
                <span>$${total.toFixed(2)}</span>
            </div>
            <div style="font-size:0.8rem; color:#556B2F; text-align:right; font-weight:bold; margin-top:4px; border-top:1px dashed #000; padding-top:4px;">
                TOTAL (LBP): ${totalLBP.toLocaleString()} LBP
            </div>
        </div>
        ${showBarcode ? `
            <div class="receipt-barcode">
                <div class="barcode-symbol">||||||||||||||||||||</div>
                <div class="barcode-number">${orderNum.toString().padStart(3, '0')}-${new Date().getTime().toString().slice(-6)}</div>
            </div>
        ` : ''}
        <div class="receipt-footer">
            <div style="font-weight:600; letter-spacing:1px;">☕ ${footerMsg} ☕</div>
            <div style="font-size:0.6rem; margin-top:3px;">@OLIVIACOFFEELOUNGE</div>
            <div style="font-size:0.55rem; color:#888; margin-top:2px;">Come back soon!</div>
        </div>
    `;
    
    const copies = parseInt(safeGetItem('olivia_print_copies') || '1');
    if (autoPrint) {
        setTimeout(() => {
            for (let i = 0; i < copies; i++) {
                setTimeout(() => printReceiptHTML(content.innerHTML), i * 500);
            }
        }, 300);
    } else if(receiptModal) receiptModal.show();
}

// --- Utilities ---
function updateDateTime() {
    const now = new Date();
    const elDate = document.getElementById('currentDate');
    const elTime = document.getElementById('currentTime');
    if(elDate) elDate.innerText = now.toLocaleDateString('en-GB');
    if(elTime) elTime.innerText = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Run init
document.addEventListener('DOMContentLoaded', init);