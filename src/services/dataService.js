// Local Storage Service for Finance Dashboard
// Using localStorage as a simple database (syncs to Google Sheets periodically)

const STORAGE_KEYS = {
    CENTERS: 'fd_centers',
    VENDORS: 'fd_vendors',
    LANDLORDS: 'fd_landlords',
    BILLS: 'fd_bills',
    PAYMENTS: 'fd_payments',
    DOCUMENTS: 'fd_documents',
    MEMBERS: 'fd_members',
    STAFF: 'fd_staff',
    SALARY_PAYMENTS: 'fd_salary_payments',
    COMPANY_FUND: 'fd_company_fund',
    AUDIT_LOG: 'fd_audit_log',
    SETTINGS: 'fd_settings',
    CURRENT_USER: 'fd_current_user',
    IS_SETUP_COMPLETE: 'fd_setup_complete'
};

// Initialize with sample data if empty
const initializeData = () => {
    // Sample centers
    if (!localStorage.getItem(STORAGE_KEYS.CENTERS)) {
        const sampleCenters = [
            {
                id: 'CTR001',
                name: 'Main Office',
                category: 'office',
                address: '123 Business Park',
                city: 'Mumbai',
                state: 'Maharashtra',
                contactPerson: 'Rahul Sharma',
                phone: '9876543210',
                email: 'main@company.com',
                status: 'active',
                createdAt: new Date().toISOString()
            },
            {
                id: 'CTR002',
                name: 'Pune Branch',
                category: 'branch',
                address: '456 Tech Hub',
                city: 'Pune',
                state: 'Maharashtra',
                contactPerson: 'Priya Patel',
                phone: '9876543211',
                email: 'pune@company.com',
                status: 'active',
                createdAt: new Date().toISOString()
            }
        ];
        localStorage.setItem(STORAGE_KEYS.CENTERS, JSON.stringify(sampleCenters));
    }

    // Sample members
    if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
        const sampleMembers = [
            {
                id: 'MEM001',
                name: 'Admin User',
                email: 'admin@company.com',
                role: 'admin',
                assignedCenters: ['all'],
                password: 'admin123', // In production, this should be hashed
                createdAt: new Date().toISOString(),
                lastLogin: null
            }
        ];
        localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(sampleMembers));
    }

    // Initialize empty arrays for other collections
    if (!localStorage.getItem(STORAGE_KEYS.VENDORS)) {
        localStorage.setItem(STORAGE_KEYS.VENDORS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.LANDLORDS)) {
        localStorage.setItem(STORAGE_KEYS.LANDLORDS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.BILLS)) {
        localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.PAYMENTS)) {
        localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.DOCUMENTS)) {
        localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.AUDIT_LOG)) {
        localStorage.setItem(STORAGE_KEYS.AUDIT_LOG, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.STAFF)) {
        localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SALARY_PAYMENTS)) {
        localStorage.setItem(STORAGE_KEYS.SALARY_PAYMENTS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.COMPANY_FUND)) {
        localStorage.setItem(STORAGE_KEYS.COMPANY_FUND, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({
            companyName: 'My Company',
            currency: 'INR',
            language: 'en',
            theme: 'dark'
        }));
    }
};

// Generic CRUD operations
const getData = (key) => {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
};

// Helper to strip document/file data from objects (for audit logs)
const stripDocumentData = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    const stripped = { ...obj };
    const docFields = ['data', 'attachmentData', 'screenshotData', 'documents',
        'photo', 'resume', 'idProof', 'aadharDoc', 'panCardDoc',
        'rentAgreement', 'bankPassbook', 'panDoc', 'aadharFront',
        'aadharBack', 'gstCertificate', 'cancelCheque',
        'msmeCertificate', 'msmeDeclaration', 'panCard'];
    docFields.forEach(field => {
        if (stripped[field]) {
            if (Array.isArray(stripped[field])) {
                stripped[field] = `[${stripped[field].length} documents]`;
            } else if (typeof stripped[field] === 'object') {
                stripped[field] = `[Document: ${stripped[field].name || 'Attached'}]`;
            } else if (typeof stripped[field] === 'string' && stripped[field].length > 100) {
                stripped[field] = `[Data: ${stripped[field].length} bytes]`;
            }
        }
    });
    return stripped;
};

// Helper to clean up localStorage when quota exceeded
const cleanupStorage = () => {
    try {
        // Clear audit log (least critical data)
        const auditLog = getData(STORAGE_KEYS.AUDIT_LOG);
        if (auditLog.length > 100) {
            setDataDirect(STORAGE_KEYS.AUDIT_LOG, auditLog.slice(0, 50));
            console.log('Cleaned up audit log to free space');
            return true;
        }
    } catch (e) {
        console.error('Failed to cleanup storage:', e);
    }
    return false;
};

// Direct set without retry (used by cleanup)
const setDataDirect = (key, data) => {
    localStorage.setItem(key, JSON.stringify(data));
};

const setData = (key, data) => {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        if (error.name === 'QuotaExceededError' ||
            error.message?.includes('quota') ||
            error.code === 22) {
            console.warn('localStorage quota exceeded, attempting cleanup...');

            // Try cleanup and retry
            if (cleanupStorage()) {
                try {
                    localStorage.setItem(key, JSON.stringify(data));
                    return;
                } catch (retryError) {
                    console.error('Still failed after cleanup');
                }
            }

            // Show user-friendly error
            const errorMsg = 'Storage limit exceeded. Please reduce the number of uploaded documents or clear some old data.';
            console.error(errorMsg);
            throw new Error(errorMsg);
        }
        throw error;
    }
};

// Audit log helper
const logAudit = (user, action, module, recordId, oldValue = null, newValue = null) => {
    try {
        const auditLog = getData(STORAGE_KEYS.AUDIT_LOG);
        auditLog.unshift({
            id: `AUD${Date.now()}`,
            timestamp: new Date().toISOString(),
            user: user?.name || 'System',
            userId: user?.id || 'SYSTEM',
            action,
            module,
            recordId,
            // Strip document data to save storage space
            oldValue: oldValue ? JSON.stringify(stripDocumentData(oldValue)) : null,
            newValue: newValue ? JSON.stringify(stripDocumentData(newValue)) : null
        });
        // Keep only last 500 entries (reduced from 1000 to save space)
        setData(STORAGE_KEYS.AUDIT_LOG, auditLog.slice(0, 500));
    } catch (error) {
        console.error('Failed to log audit:', error);
        // Don't throw - audit logging failure shouldn't break main operations
    }
};

// Centers API
export const centersApi = {
    getAll: () => getData(STORAGE_KEYS.CENTERS),

    getById: (id) => getData(STORAGE_KEYS.CENTERS).find(c => c.id === id),

    create: (center, user) => {
        const centers = getData(STORAGE_KEYS.CENTERS);
        const newCenter = {
            ...center,
            id: `CTR${Date.now()}`,
            createdAt: new Date().toISOString(),
            createdBy: user?.id
        };
        centers.push(newCenter);
        setData(STORAGE_KEYS.CENTERS, centers);
        logAudit(user, 'CREATE', 'Centers', newCenter.id, null, newCenter);
        return newCenter;
    },

    update: (id, updates, user) => {
        const centers = getData(STORAGE_KEYS.CENTERS);
        const index = centers.findIndex(c => c.id === id);
        if (index === -1) throw new Error('Center not found');

        const oldCenter = { ...centers[index] };
        centers[index] = {
            ...centers[index],
            ...updates,
            updatedAt: new Date().toISOString(),
            updatedBy: user?.id
        };
        setData(STORAGE_KEYS.CENTERS, centers);
        logAudit(user, 'UPDATE', 'Centers', id, oldCenter, centers[index]);
        return centers[index];
    },

    delete: (id, user) => {
        const centers = getData(STORAGE_KEYS.CENTERS);
        const center = centers.find(c => c.id === id);
        const filtered = centers.filter(c => c.id !== id);
        setData(STORAGE_KEYS.CENTERS, filtered);
        logAudit(user, 'DELETE', 'Centers', id, center, null);
        return true;
    }
};

// Vendors API
export const vendorsApi = {
    getAll: () => getData(STORAGE_KEYS.VENDORS),

    getByCenter: (centerId) => getData(STORAGE_KEYS.VENDORS).filter(v => v.centerId === centerId),

    getById: (id) => getData(STORAGE_KEYS.VENDORS).find(v => v.id === id),

    create: (vendor, user) => {
        const vendors = getData(STORAGE_KEYS.VENDORS);
        const newVendor = {
            ...vendor,
            id: `VND${Date.now()}`,
            createdAt: new Date().toISOString(),
            createdBy: user?.id
        };
        vendors.push(newVendor);
        setData(STORAGE_KEYS.VENDORS, vendors);
        logAudit(user, 'CREATE', 'Vendors', newVendor.id, null, newVendor);
        return newVendor;
    },

    update: (id, updates, user) => {
        const vendors = getData(STORAGE_KEYS.VENDORS);
        const index = vendors.findIndex(v => v.id === id);
        if (index === -1) throw new Error('Vendor not found');

        const oldVendor = { ...vendors[index] };
        vendors[index] = {
            ...vendors[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        setData(STORAGE_KEYS.VENDORS, vendors);
        logAudit(user, 'UPDATE', 'Vendors', id, oldVendor, vendors[index]);
        return vendors[index];
    },

    delete: (id, user) => {
        const vendors = getData(STORAGE_KEYS.VENDORS);
        const vendor = vendors.find(v => v.id === id);
        const filtered = vendors.filter(v => v.id !== id);
        setData(STORAGE_KEYS.VENDORS, filtered);
        logAudit(user, 'DELETE', 'Vendors', id, vendor, null);
        return true;
    }
};

// Landlords API
export const landlordsApi = {
    getAll: () => getData(STORAGE_KEYS.LANDLORDS),

    getByCenter: (centerId) => getData(STORAGE_KEYS.LANDLORDS).filter(l => l.centerId === centerId),

    getById: (id) => getData(STORAGE_KEYS.LANDLORDS).find(l => l.id === id),

    create: (landlord, user) => {
        const landlords = getData(STORAGE_KEYS.LANDLORDS);
        const newLandlord = {
            ...landlord,
            id: `LND${Date.now()}`,
            createdAt: new Date().toISOString()
        };
        landlords.push(newLandlord);
        setData(STORAGE_KEYS.LANDLORDS, landlords);
        logAudit(user, 'CREATE', 'Landlords', newLandlord.id, null, newLandlord);
        return newLandlord;
    },

    update: (id, updates, user) => {
        const landlords = getData(STORAGE_KEYS.LANDLORDS);
        const index = landlords.findIndex(l => l.id === id);
        if (index === -1) throw new Error('Landlord not found');

        const oldLandlord = { ...landlords[index] };
        landlords[index] = {
            ...landlords[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        setData(STORAGE_KEYS.LANDLORDS, landlords);
        logAudit(user, 'UPDATE', 'Landlords', id, oldLandlord, landlords[index]);
        return landlords[index];
    },

    delete: (id, user) => {
        const landlords = getData(STORAGE_KEYS.LANDLORDS);
        const landlord = landlords.find(l => l.id === id);
        const filtered = landlords.filter(l => l.id !== id);
        setData(STORAGE_KEYS.LANDLORDS, filtered);
        logAudit(user, 'DELETE', 'Landlords', id, landlord, null);
        return true;
    }
};

// Bills API
export const billsApi = {
    getAll: () => getData(STORAGE_KEYS.BILLS),

    getByCenter: (centerId) => getData(STORAGE_KEYS.BILLS).filter(b => b.centerId === centerId),

    getById: (id) => getData(STORAGE_KEYS.BILLS).find(b => b.id === id),

    getPending: () => getData(STORAGE_KEYS.BILLS).filter(b => b.status === 'pending'),

    getOverdue: () => {
        const today = new Date().toISOString().split('T')[0];
        return getData(STORAGE_KEYS.BILLS).filter(b =>
            b.status === 'pending' && b.dueDate < today
        );
    },

    create: (bill, user) => {
        const bills = getData(STORAGE_KEYS.BILLS);
        const newBill = {
            ...bill,
            id: `BIL${Date.now()}`,
            status: 'pending',
            createdAt: new Date().toISOString(),
            createdBy: user?.id
        };
        bills.push(newBill);
        setData(STORAGE_KEYS.BILLS, bills);
        logAudit(user, 'CREATE', 'Bills', newBill.id, null, newBill);
        return newBill;
    },

    update: (id, updates, user) => {
        const bills = getData(STORAGE_KEYS.BILLS);
        const index = bills.findIndex(b => b.id === id);
        if (index === -1) throw new Error('Bill not found');

        const oldBill = { ...bills[index] };
        bills[index] = {
            ...bills[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        setData(STORAGE_KEYS.BILLS, bills);
        logAudit(user, 'UPDATE', 'Bills', id, oldBill, bills[index]);
        return bills[index];
    },

    markPaid: (id, paymentDetails, user) => {
        const bills = getData(STORAGE_KEYS.BILLS);
        const index = bills.findIndex(b => b.id === id);
        if (index === -1) throw new Error('Bill not found');

        const oldBill = { ...bills[index] };
        bills[index] = {
            ...bills[index],
            status: 'paid',
            paidDate: new Date().toISOString(),
            paymentMode: paymentDetails.paymentMode,
            transactionRef: paymentDetails.transactionRef
        };
        setData(STORAGE_KEYS.BILLS, bills);
        logAudit(user, 'MARK_PAID', 'Bills', id, oldBill, bills[index]);
        return bills[index];
    },

    markUnpaid: (id, user) => {
        const bills = getData(STORAGE_KEYS.BILLS);
        const index = bills.findIndex(b => b.id === id);
        if (index === -1) throw new Error('Bill not found');

        const oldBill = { ...bills[index] };
        bills[index] = {
            ...bills[index],
            status: 'pending',
            paidDate: null,
            paymentMode: null,
            transactionRef: null
        };
        setData(STORAGE_KEYS.BILLS, bills);
        logAudit(user, 'MARK_UNPAID', 'Bills', id, oldBill, bills[index]);
        return bills[index];
    },

    getNextInvoiceNumber: () => {
        const bills = getData(STORAGE_KEYS.BILLS);
        const now = new Date();
        const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const currentMonth = monthNames[now.getMonth()];
        const currentYear = now.getFullYear().toString().slice(-2);

        // Count bills for current month
        const currentMonthBills = bills.filter(b => {
            if (!b.invoiceNumber) return false;
            return b.invoiceNumber.startsWith(currentMonth);
        });

        const nextNum = currentMonthBills.length + 1;
        return `${currentMonth}-${nextNum.toString().padStart(2, '0')}`;
    },

    delete: (id, user) => {
        const bills = getData(STORAGE_KEYS.BILLS);
        const bill = bills.find(b => b.id === id);
        const filtered = bills.filter(b => b.id !== id);
        setData(STORAGE_KEYS.BILLS, filtered);
        logAudit(user, 'DELETE', 'Bills', id, bill, null);
        return true;
    }
};

// Payments API
export const paymentsApi = {
    getAll: () => getData(STORAGE_KEYS.PAYMENTS),

    getByCenter: (centerId) => getData(STORAGE_KEYS.PAYMENTS).filter(p => p.centerId === centerId),

    getByBill: (billId) => getData(STORAGE_KEYS.PAYMENTS).filter(p => p.billId === billId),

    getById: (id) => getData(STORAGE_KEYS.PAYMENTS).find(p => p.id === id),

    create: (payment, user) => {
        const payments = getData(STORAGE_KEYS.PAYMENTS);
        const newPayment = {
            ...payment,
            id: `PAY${Date.now()}`,
            createdAt: new Date().toISOString(),
            createdBy: user?.id
        };
        payments.push(newPayment);
        setData(STORAGE_KEYS.PAYMENTS, payments);
        logAudit(user, 'CREATE', 'Payments', newPayment.id, null, newPayment);
        return newPayment;
    },

    delete: (id, user) => {
        const payments = getData(STORAGE_KEYS.PAYMENTS);
        const payment = payments.find(p => p.id === id);
        const filtered = payments.filter(p => p.id !== id);
        setData(STORAGE_KEYS.PAYMENTS, filtered);
        logAudit(user, 'DELETE', 'Payments', id, payment, null);
        return true;
    }
};

// Documents API
export const documentsApi = {
    getAll: () => getData(STORAGE_KEYS.DOCUMENTS),

    getByCenter: (centerId) => getData(STORAGE_KEYS.DOCUMENTS).filter(d => d.centerId === centerId),

    getById: (id) => getData(STORAGE_KEYS.DOCUMENTS).find(d => d.id === id),

    getExpiringSoon: (days = 30) => {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + days);
        const futureDateStr = futureDate.toISOString().split('T')[0];
        const today = new Date().toISOString().split('T')[0];

        return getData(STORAGE_KEYS.DOCUMENTS).filter(d =>
            d.expiryDate && d.expiryDate >= today && d.expiryDate <= futureDateStr
        );
    },

    create: (doc, user) => {
        const documents = getData(STORAGE_KEYS.DOCUMENTS);
        const newDoc = {
            ...doc,
            id: `DOC${Date.now()}`,
            uploadedAt: new Date().toISOString(),
            uploadedBy: user?.id
        };
        documents.push(newDoc);
        setData(STORAGE_KEYS.DOCUMENTS, documents);
        logAudit(user, 'CREATE', 'Documents', newDoc.id, null, newDoc);
        return newDoc;
    },

    update: (id, updates, user) => {
        const documents = getData(STORAGE_KEYS.DOCUMENTS);
        const index = documents.findIndex(d => d.id === id);
        if (index === -1) throw new Error('Document not found');

        const oldDoc = { ...documents[index] };
        documents[index] = {
            ...documents[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        setData(STORAGE_KEYS.DOCUMENTS, documents);
        logAudit(user, 'UPDATE', 'Documents', id, oldDoc, documents[index]);
        return documents[index];
    },

    delete: (id, user) => {
        const documents = getData(STORAGE_KEYS.DOCUMENTS);
        const doc = documents.find(d => d.id === id);
        const filtered = documents.filter(d => d.id !== id);
        setData(STORAGE_KEYS.DOCUMENTS, filtered);
        logAudit(user, 'DELETE', 'Documents', id, doc, null);
        return true;
    }
};

// Members API
export const membersApi = {
    getAll: () => getData(STORAGE_KEYS.MEMBERS),

    getById: (id) => getData(STORAGE_KEYS.MEMBERS).find(m => m.id === id),

    getByEmail: (email) => getData(STORAGE_KEYS.MEMBERS).find(m => m.email === email),

    create: (member, user) => {
        const members = getData(STORAGE_KEYS.MEMBERS);
        const newMember = {
            ...member,
            id: `MEM${Date.now()}`,
            createdAt: new Date().toISOString()
        };
        members.push(newMember);
        setData(STORAGE_KEYS.MEMBERS, members);
        logAudit(user, 'CREATE', 'Members', newMember.id, null, { ...newMember, password: '***' });
        return newMember;
    },

    update: (id, updates, user) => {
        const members = getData(STORAGE_KEYS.MEMBERS);
        const index = members.findIndex(m => m.id === id);
        if (index === -1) throw new Error('Member not found');

        const oldMember = { ...members[index], password: '***' };
        members[index] = {
            ...members[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        setData(STORAGE_KEYS.MEMBERS, members);
        logAudit(user, 'UPDATE', 'Members', id, oldMember, { ...members[index], password: '***' });
        return members[index];
    },

    delete: (id, user) => {
        const members = getData(STORAGE_KEYS.MEMBERS);
        const member = members.find(m => m.id === id);
        const filtered = members.filter(m => m.id !== id);
        setData(STORAGE_KEYS.MEMBERS, filtered);
        logAudit(user, 'DELETE', 'Members', id, { ...member, password: '***' }, null);
        return true;
    }
};

// Audit Log API
export const auditApi = {
    getAll: () => getData(STORAGE_KEYS.AUDIT_LOG),

    getByModule: (module) => getData(STORAGE_KEYS.AUDIT_LOG).filter(a => a.module === module),

    getByUser: (userId) => getData(STORAGE_KEYS.AUDIT_LOG).filter(a => a.userId === userId),

    getRecent: (count = 50) => getData(STORAGE_KEYS.AUDIT_LOG).slice(0, count)
};

// Auth API
export const authApi = {
    login: (email, password) => {
        const member = membersApi.getByEmail(email);
        if (!member) {
            throw new Error('User not found');
        }
        if (member.password !== password) {
            throw new Error('Invalid password');
        }

        // Update last login
        membersApi.update(member.id, { lastLogin: new Date().toISOString() }, member);

        const user = { ...member };
        delete user.password;
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        return user;
    },

    logout: () => {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    },

    getCurrentUser: () => {
        const user = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
        return user ? JSON.parse(user) : null;
    },

    isAuthenticated: () => {
        return !!localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    }
};

// Settings API
export const settingsApi = {
    get: () => {
        const settings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
        return settings ? JSON.parse(settings) : {};
    },

    update: (updates, user) => {
        const settings = settingsApi.get();
        const newSettings = { ...settings, ...updates };
        setData(STORAGE_KEYS.SETTINGS, newSettings);
        logAudit(user, 'UPDATE', 'Settings', 'SETTINGS', settings, newSettings);
        return newSettings;
    }
};

// Staff/Teachers API
export const staffApi = {
    getAll: () => getData(STORAGE_KEYS.STAFF),

    getByCenter: (centerId) => getData(STORAGE_KEYS.STAFF).filter(s => s.centerId === centerId),

    getById: (id) => getData(STORAGE_KEYS.STAFF).find(s => s.id === id),

    getActive: () => getData(STORAGE_KEYS.STAFF).filter(s => s.status === 'active'),

    create: (staff, user) => {
        const staffList = getData(STORAGE_KEYS.STAFF);
        const newStaff = {
            ...staff,
            id: `STF${Date.now()}`,
            status: staff.status || 'active',
            createdAt: new Date().toISOString(),
            createdBy: user?.id
        };
        staffList.push(newStaff);
        setData(STORAGE_KEYS.STAFF, staffList);
        logAudit(user, 'CREATE', 'Staff', newStaff.id, null, newStaff);
        return newStaff;
    },

    update: (id, updates, user) => {
        const staffList = getData(STORAGE_KEYS.STAFF);
        const index = staffList.findIndex(s => s.id === id);
        if (index === -1) throw new Error('Staff not found');

        const oldStaff = { ...staffList[index] };
        staffList[index] = {
            ...staffList[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        setData(STORAGE_KEYS.STAFF, staffList);
        logAudit(user, 'UPDATE', 'Staff', id, oldStaff, staffList[index]);
        return staffList[index];
    },

    delete: (id, user) => {
        const staffList = getData(STORAGE_KEYS.STAFF);
        const staff = staffList.find(s => s.id === id);
        const filtered = staffList.filter(s => s.id !== id);
        setData(STORAGE_KEYS.STAFF, filtered);
        logAudit(user, 'DELETE', 'Staff', id, staff, null);
        return true;
    }
};

// Salary Payments API
export const salaryPaymentsApi = {
    getAll: () => getData(STORAGE_KEYS.SALARY_PAYMENTS),

    getByStaff: (staffId) => getData(STORAGE_KEYS.SALARY_PAYMENTS).filter(p => p.staffId === staffId),

    getByMonth: (month) => getData(STORAGE_KEYS.SALARY_PAYMENTS).filter(p => p.month === month),

    getByCenter: (centerId) => {
        const staff = staffApi.getByCenter(centerId);
        const staffIds = staff.map(s => s.id);
        return getData(STORAGE_KEYS.SALARY_PAYMENTS).filter(p => staffIds.includes(p.staffId));
    },

    getById: (id) => getData(STORAGE_KEYS.SALARY_PAYMENTS).find(p => p.id === id),

    create: (payment, user) => {
        const payments = getData(STORAGE_KEYS.SALARY_PAYMENTS);
        const newPayment = {
            ...payment,
            id: `SAL${Date.now()}`,
            createdAt: new Date().toISOString(),
            createdBy: user?.id
        };
        payments.push(newPayment);
        setData(STORAGE_KEYS.SALARY_PAYMENTS, payments);
        logAudit(user, 'CREATE', 'SalaryPayments', newPayment.id, null, newPayment);
        return newPayment;
    },

    delete: (id, user) => {
        const payments = getData(STORAGE_KEYS.SALARY_PAYMENTS);
        const payment = payments.find(p => p.id === id);
        const filtered = payments.filter(p => p.id !== id);
        setData(STORAGE_KEYS.SALARY_PAYMENTS, filtered);
        logAudit(user, 'DELETE', 'SalaryPayments', id, payment, null);
        return true;
    },

    getMonthlyTotal: () => {
        const staff = staffApi.getActive();
        return staff.reduce((sum, s) => sum + parseFloat(s.salary || 0), 0);
    },

    isPaid: (staffId, month) => {
        const payments = getData(STORAGE_KEYS.SALARY_PAYMENTS);
        return payments.some(p => p.staffId === staffId && p.month === month);
    }
};

// Company Fund API (Internal/Petty Cash Tracking)
export const companyFundApi = {
    getAll: () => getData(STORAGE_KEYS.COMPANY_FUND),

    getById: (id) => getData(STORAGE_KEYS.COMPANY_FUND).find(f => f.id === id),

    getByType: (type) => getData(STORAGE_KEYS.COMPANY_FUND).filter(f => f.type === type),

    create: (fund, user) => {
        const funds = getData(STORAGE_KEYS.COMPANY_FUND);
        const newFund = {
            ...fund,
            id: `CFD${Date.now()}`,
            createdAt: new Date().toISOString(),
            createdBy: user?.id
        };
        funds.push(newFund);
        setData(STORAGE_KEYS.COMPANY_FUND, funds);
        logAudit(user, 'CREATE', 'CompanyFund', newFund.id, null, newFund);
        return newFund;
    },

    update: (id, updates, user) => {
        const funds = getData(STORAGE_KEYS.COMPANY_FUND);
        const index = funds.findIndex(f => f.id === id);
        if (index === -1) throw new Error('Fund entry not found');

        const oldFund = { ...funds[index] };
        funds[index] = {
            ...funds[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        setData(STORAGE_KEYS.COMPANY_FUND, funds);
        logAudit(user, 'UPDATE', 'CompanyFund', id, oldFund, funds[index]);
        return funds[index];
    },

    delete: (id, user) => {
        const funds = getData(STORAGE_KEYS.COMPANY_FUND);
        const fund = funds.find(f => f.id === id);
        const filtered = funds.filter(f => f.id !== id);
        setData(STORAGE_KEYS.COMPANY_FUND, filtered);
        logAudit(user, 'DELETE', 'CompanyFund', id, fund, null);
        return true;
    },

    getBalance: () => {
        const funds = getData(STORAGE_KEYS.COMPANY_FUND);
        const deposits = funds.filter(f => f.type === 'deposit').reduce((sum, f) => sum + parseFloat(f.amount || 0), 0);
        const withdrawals = funds.filter(f => f.type === 'withdrawal').reduce((sum, f) => sum + parseFloat(f.amount || 0), 0);
        return deposits - withdrawals;
    },

    getTotalDeposits: () => {
        const funds = getData(STORAGE_KEYS.COMPANY_FUND);
        return funds.filter(f => f.type === 'deposit').reduce((sum, f) => sum + parseFloat(f.amount || 0), 0);
    },

    getTotalWithdrawals: () => {
        const funds = getData(STORAGE_KEYS.COMPANY_FUND);
        return funds.filter(f => f.type === 'withdrawal').reduce((sum, f) => sum + parseFloat(f.amount || 0), 0);
    }
};

// Analytics helpers
export const analyticsApi = {
    getTotalExpensesByCenter: () => {
        const bills = billsApi.getAll();
        const payments = paymentsApi.getAll();
        const centers = centersApi.getAll();

        const expenseByCenter = {};
        centers.forEach(c => {
            expenseByCenter[c.id] = { name: c.name, total: 0, paid: 0, pending: 0 };
        });

        bills.forEach(bill => {
            if (expenseByCenter[bill.centerId]) {
                expenseByCenter[bill.centerId].total += parseFloat(bill.total || 0);
                if (bill.status === 'paid') {
                    expenseByCenter[bill.centerId].paid += parseFloat(bill.total || 0);
                } else {
                    expenseByCenter[bill.centerId].pending += parseFloat(bill.total || 0);
                }
            }
        });

        return Object.entries(expenseByCenter).map(([id, data]) => ({
            centerId: id,
            ...data
        }));
    },

    getExpensesByCategory: (centerId = null) => {
        let bills = billsApi.getAll();
        if (centerId) {
            bills = bills.filter(b => b.centerId === centerId);
        }

        const byCategory = {};
        bills.forEach(bill => {
            const cat = bill.category || 'miscellaneous';
            if (!byCategory[cat]) {
                byCategory[cat] = 0;
            }
            byCategory[cat] += parseFloat(bill.total || 0);
        });

        return byCategory;
    },

    getMonthlyExpenses: (months = 6) => {
        const bills = billsApi.getAll();
        const monthlyData = {};

        for (let i = 0; i < months; i++) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            monthlyData[key] = 0;
        }

        bills.forEach(bill => {
            const billDate = new Date(bill.createdAt);
            const key = `${billDate.getFullYear()}-${String(billDate.getMonth() + 1).padStart(2, '0')}`;
            if (monthlyData[key] !== undefined) {
                monthlyData[key] += parseFloat(bill.total || 0);
            }
        });

        return Object.entries(monthlyData)
            .map(([month, total]) => ({ month, total }))
            .reverse();
    },

    getDashboardStats: () => {
        const centers = centersApi.getAll();
        const bills = billsApi.getAll();
        const vendors = vendorsApi.getAll();
        const payments = paymentsApi.getAll();

        const totalExpenses = bills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0);
        const pendingBills = bills.filter(b => b.status === 'pending');
        const pendingAmount = pendingBills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0);

        const today = new Date().toISOString().split('T')[0];
        const overdueBills = pendingBills.filter(b => b.dueDate && b.dueDate < today);

        return {
            totalCenters: centers.length,
            activeCenters: centers.filter(c => c.status === 'active').length,
            totalVendors: vendors.length,
            totalExpenses,
            pendingBills: pendingBills.length,
            pendingAmount,
            overdueBills: overdueBills.length,
            totalPayments: payments.length
        };
    }
};

// Initialize data on import
initializeData();

export { STORAGE_KEYS, initializeData };
