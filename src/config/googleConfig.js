// Google API Configuration
// Your Master Drive folder link
export const GOOGLE_CONFIG = {
    // Master Drive folder ID extracted from the URL
    MASTER_FOLDER_ID: '1knMvP2Pfe9GysNfqmWjAjyWQb5i-iTwt',

    // Google Sheets API (using public CORS proxy for demo)
    // In production, you should use your own backend or Google Apps Script
    SHEETS_API_URL: 'https://sheets.googleapis.com/v4/spreadsheets',
    DRIVE_API_URL: 'https://www.googleapis.com/drive/v3',

    // Sheet names
    SHEET_NAMES: {
        CENTERS: 'Centers',
        VENDORS: 'Vendors',
        LANDLORDS: 'Landlords',
        BILLS: 'Bills',
        PAYMENTS: 'Payments',
        DOCUMENTS: 'Documents',
        MEMBERS: 'Members',
        AUDIT_LOG: 'Audit_Log',
        SETTINGS: 'Settings'
    },

    // Document folder names
    FOLDER_NAMES: {
        DOCUMENTS: 'Documents',
        AGREEMENTS: 'Agreements',
        GST_DOCUMENTS: 'GST_Documents',
        BILLS_RECEIPTS: 'Bills_Receipts',
        VENDOR_DOCS: 'Vendor_Docs',
        LANDLORD_DOCS: 'Landlord_Docs',
        EXPORTS: 'Exports'
    },

    // Bill categories - English only
    BILL_CATEGORIES: [
        { id: 'rent', name: 'Rent' },
        { id: 'electricity', name: 'Electricity' },
        { id: 'water', name: 'Water' },
        { id: 'internet', name: 'Internet' },
        { id: 'maintenance', name: 'Maintenance' },
        { id: 'salaries', name: 'Salaries' },
        { id: 'equipment', name: 'Equipment' },
        { id: 'supplies', name: 'Supplies' },
        { id: 'transport', name: 'Transport' },
        { id: 'miscellaneous', name: 'Miscellaneous' }
    ],

    // Payment modes - English only
    PAYMENT_MODES: [
        { id: 'cash', name: 'Cash', icon: 'banknote' },
        { id: 'upi', name: 'UPI', icon: 'smartphone' },
        { id: 'bank_transfer', name: 'Bank Transfer', icon: 'building-2' },
        { id: 'card', name: 'Card', icon: 'credit-card' },
        { id: 'company_card', name: 'Company Card', icon: 'wallet' }
    ],

    // User roles - English only
    USER_ROLES: [
        { id: 'admin', name: 'Admin', permissions: ['all'] },
        { id: 'manager', name: 'Manager', permissions: ['read', 'write', 'delete_own'] },
        { id: 'viewer', name: 'Viewer', permissions: ['read'] }
    ],

    // Center categories - English only
    CENTER_CATEGORIES: [
        { id: 'office', name: 'Office' },
        { id: 'store', name: 'Store' },
        { id: 'warehouse', name: 'Warehouse' },
        { id: 'branch', name: 'Branch' },
        { id: 'other', name: 'Other' }
    ],

    // GST rates
    GST_RATES: [0, 5, 12, 18, 28]
};

// Generate unique ID
export const generateId = (prefix = '') => {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${prefix}${timestamp}${random}`.toUpperCase();
};

// Format currency (Indian Rupees)
export const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount);
};

// Format date
export const formatDate = (date, format = 'short') => {
    const d = new Date(date);
    if (format === 'short') {
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
};

// Format datetime
export const formatDateTime = (date) => {
    return new Date(date).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};
