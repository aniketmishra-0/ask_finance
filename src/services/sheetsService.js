/**
 * Google Sheets Service
 * Communicates with Google Apps Script Web App for data operations
 */

import { GOOGLE_CONFIG } from '../config/googleConfig';

// Apps Script Web App URL - Your deployed Google Apps Script
const DEFAULT_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbylWsUycy8K3TAY0tDsiVVxlNezXBtfPimgikbh1ZoGsBWcfxfnsgbiPUGsJsujva8/exec';
const APPS_SCRIPT_URL = localStorage.getItem('fd_apps_script_url') || DEFAULT_APPS_SCRIPT_URL;

// Sheet names mapping
const SHEETS = {
    CENTERS: 'Centers',
    VENDORS: 'Vendors',
    LANDLORDS: 'Landlords',
    STAFF: 'Staff',
    BILLS: 'Bills',
    PAYMENTS: 'Payments',
    SALARY_PAYMENTS: 'SalaryPayments',
    DOCUMENTS: 'Documents',
    AUDIT_LOG: 'AuditLog',
    SETTINGS: 'Settings'
};

// Check if Apps Script URL is configured
const isConfigured = () => !!APPS_SCRIPT_URL;

// Generic API call
const callAppsScript = async (action, params = {}, method = 'GET') => {
    if (!APPS_SCRIPT_URL) {
        console.error('Apps Script URL not configured');
        throw new Error('Google Sheets not configured. Please set up the Apps Script URL in settings.');
    }

    try {
        let response;

        if (method === 'GET') {
            const queryParams = new URLSearchParams({ action, ...params });
            response = await fetch(`${APPS_SCRIPT_URL}?${queryParams}`, {
                redirect: 'follow'
            });
        } else {
            // For POST requests to Google Apps Script:
            // - Don't set Content-Type header (it causes CORS preflight which Apps Script doesn't handle)
            // - Use redirect: 'follow' because Apps Script redirects
            // - Send data as URL-encoded form data or use text/plain
            response = await fetch(APPS_SCRIPT_URL, {
                method: 'POST',
                redirect: 'follow',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8',
                },
                body: JSON.stringify({ action, ...params })
            });
        }

        const text = await response.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.error('Failed to parse response:', text);
            throw new Error('Invalid response from server');
        }

        if (data.error) {
            throw new Error(data.error);
        }

        return data;
    } catch (error) {
        console.error('Apps Script API error:', error);
        throw error;
    }
};

// Set Apps Script URL
export const setAppsScriptUrl = (url) => {
    localStorage.setItem('fd_apps_script_url', url);
    window.location.reload();
};

export const getAppsScriptUrl = () => APPS_SCRIPT_URL;

// Initialize connection
export const initializeSheets = async () => {
    if (!isConfigured()) {
        return { success: false, error: 'Apps Script URL not configured' };
    }

    try {
        const result = await callAppsScript('init');
        return { success: true, ...result };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// Generic CRUD operations for any sheet
export const sheetsApi = {
    // Get all records from a sheet
    getAll: async (sheetName) => {
        if (!isConfigured()) return [];
        try {
            return await callAppsScript('getAll', { sheet: sheetName });
        } catch (error) {
            console.error(`Error getting ${sheetName}:`, error);
            return [];
        }
    },

    // Get single record by ID
    getById: async (sheetName, id) => {
        if (!isConfigured()) return null;
        try {
            return await callAppsScript('getById', { sheet: sheetName, id });
        } catch (error) {
            console.error(`Error getting ${sheetName} by id:`, error);
            return null;
        }
    },

    // Create new record
    create: async (sheetName, record) => {
        if (!isConfigured()) throw new Error('Sheets not configured');
        return await callAppsScript('create', { sheet: sheetName, record }, 'POST');
    },

    // Update existing record
    update: async (sheetName, id, updates) => {
        if (!isConfigured()) throw new Error('Sheets not configured');
        return await callAppsScript('update', { sheet: sheetName, id, record: updates }, 'POST');
    },

    // Delete record
    delete: async (sheetName, id) => {
        if (!isConfigured()) throw new Error('Sheets not configured');
        return await callAppsScript('delete', { sheet: sheetName, id }, 'POST');
    },

    // Bulk create records
    bulkCreate: async (sheetName, records) => {
        if (!isConfigured()) throw new Error('Sheets not configured');
        return await callAppsScript('bulkCreate', { sheet: sheetName, records }, 'POST');
    }
};

// File upload to Drive via Apps Script - Returns lh3 format URL for direct embedding
export const driveApi = {
    // Upload file (base64 encoded) - returns lh3Url for direct image viewing
    upload: async (fileName, mimeType, base64Data, folderName = null) => {
        if (!isConfigured()) throw new Error('Drive not configured');

        // Remove data URL prefix if present
        let cleanBase64 = base64Data;
        if (base64Data.includes(',')) {
            cleanBase64 = base64Data.split(',')[1];
        }

        const result = await callAppsScript('uploadFile', {
            fileName,
            mimeType,
            base64Data: cleanBase64,
            folderName
        }, 'POST');

        // Result now includes: fileId, viewUrl, lh3Url, directUrl, downloadUrl, thumbnailUrl
        return result;
    },

    // Get lh3 format URL for direct image display (no authentication required)
    // Use this for displaying images in <img src="">
    getLh3Url: (fileId) => {
        return `https://lh3.googleusercontent.com/d/${fileId}`;
    },

    // Get direct view URL (alternative)
    getViewUrl: (fileId) => {
        return `https://drive.google.com/uc?export=view&id=${fileId}`;
    },

    // Get thumbnail URL (for smaller previews)
    getThumbnailUrl: (fileId, size = 400) => {
        return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${size}`;
    },

    // Get file URL (legacy - use getLh3Url instead for images)
    getFileUrl: (fileId) => {
        return `https://lh3.googleusercontent.com/d/${fileId}`;
    },

    // Get download URL
    getDownloadUrl: (fileId) => {
        return `https://drive.google.com/uc?export=download&id=${fileId}`;
    }
};

// Entity-specific APIs that mirror localStorage dataService
export const centersApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.CENTERS),
    getById: (id) => sheetsApi.getById(SHEETS.CENTERS, id),
    create: (center) => sheetsApi.create(SHEETS.CENTERS, center),
    update: (id, updates) => sheetsApi.update(SHEETS.CENTERS, id, updates),
    delete: (id) => sheetsApi.delete(SHEETS.CENTERS, id)
};

export const vendorsApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.VENDORS),
    getById: (id) => sheetsApi.getById(SHEETS.VENDORS, id),
    getByCenter: async (centerId) => {
        const all = await sheetsApi.getAll(SHEETS.VENDORS);
        return all.filter(v => v.centerId === centerId);
    },
    create: (vendor) => sheetsApi.create(SHEETS.VENDORS, vendor),
    update: (id, updates) => sheetsApi.update(SHEETS.VENDORS, id, updates),
    delete: (id) => sheetsApi.delete(SHEETS.VENDORS, id)
};

export const landlordsApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.LANDLORDS),
    getById: (id) => sheetsApi.getById(SHEETS.LANDLORDS, id),
    getByCenter: async (centerId) => {
        const all = await sheetsApi.getAll(SHEETS.LANDLORDS);
        return all.filter(l => l.centerId === centerId);
    },
    create: (landlord) => sheetsApi.create(SHEETS.LANDLORDS, landlord),
    update: (id, updates) => sheetsApi.update(SHEETS.LANDLORDS, id, updates),
    delete: (id) => sheetsApi.delete(SHEETS.LANDLORDS, id)
};

export const staffApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.STAFF),
    getById: (id) => sheetsApi.getById(SHEETS.STAFF, id),
    getByCenter: async (centerId) => {
        const all = await sheetsApi.getAll(SHEETS.STAFF);
        return all.filter(s => s.centerId === centerId);
    },
    create: (staff) => sheetsApi.create(SHEETS.STAFF, staff),
    update: (id, updates) => sheetsApi.update(SHEETS.STAFF, id, updates),
    delete: (id) => sheetsApi.delete(SHEETS.STAFF, id)
};

export const billsApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.BILLS),
    getById: (id) => sheetsApi.getById(SHEETS.BILLS, id),
    getByCenter: async (centerId) => {
        const all = await sheetsApi.getAll(SHEETS.BILLS);
        return all.filter(b => b.centerId === centerId);
    },
    getPending: async () => {
        const all = await sheetsApi.getAll(SHEETS.BILLS);
        return all.filter(b => b.status === 'pending');
    },
    create: (bill) => sheetsApi.create(SHEETS.BILLS, bill),
    update: (id, updates) => sheetsApi.update(SHEETS.BILLS, id, updates),
    markPaid: (id, paymentDetails) => sheetsApi.update(SHEETS.BILLS, id, {
        status: 'paid',
        paidDate: new Date().toISOString(),
        ...paymentDetails
    }),
    delete: (id) => sheetsApi.delete(SHEETS.BILLS, id)
};

export const paymentsApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.PAYMENTS),
    getById: (id) => sheetsApi.getById(SHEETS.PAYMENTS, id),
    getByBill: async (billId) => {
        const all = await sheetsApi.getAll(SHEETS.PAYMENTS);
        return all.filter(p => p.billId === billId);
    },
    create: (payment) => sheetsApi.create(SHEETS.PAYMENTS, payment),
    delete: (id) => sheetsApi.delete(SHEETS.PAYMENTS, id)
};

export const salaryPaymentsApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.SALARY_PAYMENTS),
    getByStaff: async (staffId) => {
        const all = await sheetsApi.getAll(SHEETS.SALARY_PAYMENTS);
        return all.filter(p => p.staffId === staffId);
    },
    create: (payment) => sheetsApi.create(SHEETS.SALARY_PAYMENTS, payment),
    delete: (id) => sheetsApi.delete(SHEETS.SALARY_PAYMENTS, id)
};

export const documentsApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.DOCUMENTS),
    getById: (id) => sheetsApi.getById(SHEETS.DOCUMENTS, id),
    getByCenter: async (centerId) => {
        const all = await sheetsApi.getAll(SHEETS.DOCUMENTS);
        return all.filter(d => d.centerId === centerId);
    },
    create: (doc) => sheetsApi.create(SHEETS.DOCUMENTS, doc),
    update: (id, updates) => sheetsApi.update(SHEETS.DOCUMENTS, id, updates),
    delete: (id) => sheetsApi.delete(SHEETS.DOCUMENTS, id)
};

export const auditLogApiSheets = {
    getAll: () => sheetsApi.getAll(SHEETS.AUDIT_LOG),
    log: (userId, userName, action, module, recordId, oldValue = null, newValue = null) =>
        sheetsApi.create(SHEETS.AUDIT_LOG, {
            userId,
            userName,
            action,
            module,
            recordId,
            oldValue: oldValue ? JSON.stringify(oldValue) : '',
            newValue: newValue ? JSON.stringify(newValue) : '',
            timestamp: new Date().toISOString()
        })
};

// Settings API
export const settingsApiSheets = {
    get: async (key) => {
        const all = await sheetsApi.getAll(SHEETS.SETTINGS);
        const setting = all.find(s => s.key === key);
        return setting ? setting.value : null;
    },
    set: async (key, value) => {
        const all = await sheetsApi.getAll(SHEETS.SETTINGS);
        const existing = all.find(s => s.key === key);
        if (existing) {
            return sheetsApi.update(SHEETS.SETTINGS, existing.id, { value, updatedAt: new Date().toISOString() });
        } else {
            return sheetsApi.create(SHEETS.SETTINGS, { key, value });
        }
    }
};

// Export sheet names and configuration check
export { SHEETS };
export { isConfigured as isSheetsConfigured };
