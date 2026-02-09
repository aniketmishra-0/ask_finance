import { useState, useEffect } from 'react';
import {
    Receipt,
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    CheckCircle,
    Clock,
    AlertCircle,
    IndianRupee,
    Calendar,
    Filter,
    Upload,
    FileText,
    Eye,
    Image,
    Download
} from 'lucide-react';
import { billsApiSheets, centersApiSheets, vendorsApiSheets, paymentsApiSheets, landlordsApiSheets, driveApi } from '../services/sheetsService';
import { isImageFile } from '../services/driveService';
import { GOOGLE_CONFIG, formatCurrency, formatDate } from '../config/googleConfig';
import { useAuth } from '../App';
import DocumentViewer from '../components/DocumentViewer';
import { exportBills, exportToPDF } from '../utils/exportUtils';

const Bills = () => {
    const [bills, setBills] = useState([]);
    const [centers, setCenters] = useState([]);
    const [vendors, setVendors] = useState([]);
    const [landlords, setLandlords] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCenter, setFilterCenter] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterVendor, setFilterVendor] = useState('');
    const [filterLandlord, setFilterLandlord] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [filterDateFrom, setFilterDateFrom] = useState('');
    const [filterDateTo, setFilterDateTo] = useState('');
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [showPayModal, setShowPayModal] = useState(false);
    const [editingBill, setEditingBill] = useState(null);
    const [payingBill, setPayingBill] = useState(null);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [viewingFile, setViewingFile] = useState(null);
    const [formData, setFormData] = useState({
        centerId: '',
        vendorId: '',
        landlordId: '',
        category: 'miscellaneous',
        description: '',
        amount: '',
        gstRate: '0',
        gstAmount: '0',
        total: '',
        dueDate: '',
        invoiceNumber: '',
        notes: '',
        attachmentId: '',
        attachmentName: '',
        attachmentData: '',
        attachmentMimeType: ''
    });
    const [paymentData, setPaymentData] = useState({
        paymentMode: 'upi',
        transactionRef: '',
        notes: '',
        paidBy: '',
        isPersonalFund: false,
        screenshotName: '',
        screenshotData: '',
        screenshotType: ''
    });

    const { user } = useAuth();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [billsData, centersData, vendorsData, landlordsData] = await Promise.all([
                billsApiSheets.getAll(),
                centersApiSheets.getAll(),
                vendorsApiSheets.getAll(),
                landlordsApiSheets.getAll()
            ]);
            setBills(billsData || []);
            setCenters(centersData || []);
            setVendors(vendorsData || []);
            setLandlords(landlordsData || []);
        } catch (error) {
            console.error('Error loading data:', error);
            alert('Failed to load data from Google Sheets');
        } finally {
            setLoading(false);
        }
    };

    // Helper to get landlord name
    const getLandlordName = (id) => landlords.find(l => l.id === id)?.name || '';

    const filteredBills = bills.filter(bill => {
        // Enhanced search - search by description, category, invoice number, vendor name, landlord name
        const vendorName = vendors.find(v => v.id === bill.vendorId)?.name?.toLowerCase() || '';
        const landlordName = landlords.find(l => l.id === bill.landlordId)?.name?.toLowerCase() || '';
        const matchesSearch = !searchTerm ||
            bill.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bill.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            bill.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            vendorName.includes(searchTerm.toLowerCase()) ||
            landlordName.includes(searchTerm.toLowerCase()) ||
            bill.total?.toString().includes(searchTerm);

        const matchesCenter = !filterCenter || bill.centerId === filterCenter;
        const matchesStatus = !filterStatus || bill.status === filterStatus;
        const matchesVendor = !filterVendor || bill.vendorId === filterVendor;
        const matchesLandlord = !filterLandlord || bill.landlordId === filterLandlord;
        const matchesCategory = !filterCategory || bill.category === filterCategory;

        // Date range filter
        const billDate = bill.createdAt ? new Date(bill.createdAt) : null;
        const matchesDateFrom = !filterDateFrom || (billDate && billDate >= new Date(filterDateFrom));
        const matchesDateTo = !filterDateTo || (billDate && billDate <= new Date(filterDateTo + 'T23:59:59'));

        return matchesSearch && matchesCenter && matchesStatus && matchesVendor && matchesLandlord && matchesCategory && matchesDateFrom && matchesDateTo;
    });

    // Calculate stats
    const stats = {
        total: filteredBills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0),
        paid: filteredBills.filter(b => b.status === 'paid').reduce((sum, b) => sum + parseFloat(b.total || 0), 0),
        pending: filteredBills.filter(b => b.status === 'pending').reduce((sum, b) => sum + parseFloat(b.total || 0), 0),
        overdue: filteredBills.filter(b => b.status === 'pending' && b.dueDate && new Date(b.dueDate) < new Date()).length
    };

    const calculateGST = (amount, rate) => {
        const amt = parseFloat(amount) || 0;
        const gstRate = parseFloat(rate) || 0;
        const gstAmount = (amt * gstRate) / 100;
        const total = amt + gstAmount;
        return { gstAmount: gstAmount.toFixed(2), total: total.toFixed(2) };
    };

    const handleAmountChange = (amount) => {
        const { gstAmount, total } = calculateGST(amount, formData.gstRate);
        setFormData({ ...formData, amount, gstAmount, total });
    };

    const handleGSTChange = (rate) => {
        const { gstAmount, total } = calculateGST(formData.amount, rate);
        setFormData({ ...formData, gstRate: rate, gstAmount, total });
    };

    const resetForm = () => {
        setFormData({
            centerId: centers[0]?.id || '',
            vendorId: '',
            landlordId: '',
            category: 'miscellaneous',
            description: '',
            amount: '',
            gstRate: '0',
            gstAmount: '0',
            total: '',
            dueDate: '',
            invoiceNumber: billsApi.getNextInvoiceNumber(),
            notes: '',
            attachmentId: '',
            attachmentName: '',
            attachmentData: '',
            attachmentMimeType: ''
        });
        setEditingBill(null);
    };

    const handleOpenModal = (bill = null) => {
        if (bill) {
            setEditingBill(bill);
            setFormData({
                centerId: bill.centerId || '',
                vendorId: bill.vendorId || '',
                landlordId: bill.landlordId || '',
                category: bill.category || 'miscellaneous',
                description: bill.description || '',
                amount: bill.amount || '',
                gstRate: bill.gstRate || '0',
                gstAmount: bill.gstAmount || '0',
                total: bill.total || '',
                dueDate: bill.dueDate || '',
                invoiceNumber: bill.invoiceNumber || '',
                notes: bill.notes || '',
                attachmentId: bill.attachmentId || '',
                attachmentName: bill.attachmentName || '',
                attachmentData: bill.attachmentData || '',
                attachmentMimeType: bill.attachmentMimeType || ''
            });
        } else {
            resetForm();
            setFormData(prev => ({ ...prev, centerId: centers[0]?.id || '' }));
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        resetForm();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            // Validate required fields
            if (!formData.centerId) {
                alert('Please select a center');
                setSaving(false);
                return;
            }
            if (!formData.description) {
                alert('Please enter a description');
                setSaving(false);
                return;
            }
            if (!formData.amount || parseFloat(formData.amount) <= 0) {
                alert('Please enter a valid amount');
                setSaving(false);
                return;
            }

            // Calculate total if not set
            const billData = {
                ...formData,
                amount: parseFloat(formData.amount),
                gstAmount: parseFloat(formData.gstAmount) || 0,
                total: parseFloat(formData.total) || parseFloat(formData.amount),
                attachmentFileId: formData.attachmentId || ''
            };
            // Don't send base64 data to sheets
            delete billData.attachmentData;

            if (editingBill) {
                await billsApiSheets.update(editingBill.id, billData);
            } else {
                await billsApiSheets.create(billData);
            }

            await loadData();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving bill:', error);
            alert('Error saving bill. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this bill?')) {
            try {
                await billsApiSheets.delete(id);
                await loadData();
            } catch (error) {
                console.error('Error deleting bill:', error);
                alert('Failed to delete bill');
            }
        }
    };

    const handlePayBill = (bill) => {
        setPayingBill(bill);
        setPaymentData({
            paymentMode: 'upi',
            transactionRef: '',
            notes: '',
            paidBy: user?.name || '',
            isPersonalFund: false,
            screenshotName: '',
            screenshotData: '',
            screenshotType: ''
        });
        setShowPayModal(true);
    };

    const handleUnpayBill = (bill) => {
        if (window.confirm('Are you sure you want to mark this bill as unpaid?')) {
            billsApi.markUnpaid(bill.id, user);
            loadData();
        }
    };

    const handlePaySubmit = (e) => {
        e.preventDefault();

        // Generate filename for screenshot based on invoice number (e.g., JAN-01.jpg)
        const invoiceRef = payingBill.invoiceNumber || `BILL-${payingBill.id.slice(-6).toUpperCase()}`;
        const fileExt = paymentData.screenshotName ? paymentData.screenshotName.split('.').pop() : 'jpg';
        const screenshotFilename = paymentData.screenshotName ? `${invoiceRef}.${fileExt}` : '';

        // Mark bill as paid with screenshot
        billsApi.markPaid(payingBill.id, {
            ...paymentData,
            screenshotName: screenshotFilename || paymentData.screenshotName
        }, user);

        // Create payment record with screenshot
        paymentsApi.create({
            centerId: payingBill.centerId,
            billId: payingBill.id,
            invoiceNumber: invoiceRef,
            amount: payingBill.total,
            paymentMode: paymentData.paymentMode,
            transactionRef: paymentData.transactionRef,
            paidBy: paymentData.paidBy || user?.name,
            isPersonalFund: paymentData.isPersonalFund,
            paidDate: new Date().toISOString(),
            notes: paymentData.notes,
            screenshotName: screenshotFilename,
            screenshotData: paymentData.screenshotData,
            screenshotType: paymentData.screenshotType
        }, user);

        // If paid from personal fund, add to Company Fund ledger
        if (paymentData.isPersonalFund && paymentData.paidBy) {
            const companyFund = JSON.parse(localStorage.getItem('fd_company_fund') || '[]');
            companyFund.push({
                id: Date.now().toString(),
                type: 'credit',
                amount: parseFloat(payingBill.total),
                description: `Bill paid from personal fund - ${invoiceRef} - ${payingBill.description}`,
                paidBy: paymentData.paidBy,
                billId: payingBill.id,
                invoiceNumber: invoiceRef,
                centerId: payingBill.centerId,
                createdAt: new Date().toISOString(),
                createdBy: user?.name
            });
            localStorage.setItem('fd_company_fund', JSON.stringify(companyFund));
        }

        loadData();
        setShowPayModal(false);
        setPayingBill(null);
    };

    // Handle file upload with Google Drive naming
    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        try {
            // Upload to Google Drive (simulated)
            const result = await uploadToGoogleDrive(file, 'BILLS', {
                prefix: 'Bill',
                category: formData.category,
                centerId: formData.centerId,
                description: formData.description,
                uploadedBy: user?.name
            });

            if (result.success) {
                setFormData({
                    ...formData,
                    attachmentId: result.fileId,
                    attachmentName: result.fileName,
                    attachmentData: result.viewUrl,
                    attachmentMimeType: file.type
                });
            }
        } catch (error) {
            console.error('Error uploading file:', error);
            alert('Failed to upload file. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    // View attachment
    const handleViewAttachment = (bill) => {
        if (bill.attachmentData) {
            setViewingFile({
                id: bill.attachmentId,
                name: bill.attachmentName,
                mimeType: bill.attachmentMimeType,
                data: bill.attachmentData,
                uploadedAt: bill.createdAt,
                metadata: {
                    category: bill.category
                }
            });
        }
    };

    const getCenterName = (id) => centers.find(c => c.id === id)?.name || 'Unknown';
    const getVendorName = (id) => vendors.find(v => v.id === id)?.name || '-';
    const getCategoryLabel = (id) => GOOGLE_CONFIG.BILL_CATEGORIES.find(c => c.id === id)?.name || id;

    const isOverdue = (bill) => bill.status === 'pending' && bill.dueDate && new Date(bill.dueDate) < new Date();

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Bills</h1>
                    <p className="page-subtitle">Manage all expenses and bills</p>
                </div>
                <div className="flex gap-2">
                    <button
                        className="btn btn-secondary"
                        onClick={() => exportBills(filteredBills, centers)}
                        title="Export to Excel"
                    >
                        <Download size={18} />
                        Export
                    </button>
                    <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                        <Plus size={18} />
                        Add Bill
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="stats-grid mb-6">
                <div className="stat-card">
                    <div className="stat-icon purple"><Receipt size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Bills</div>
                        <div className="stat-value">{formatCurrency(stats.total)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><CheckCircle size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Paid</div>
                        <div className="stat-value">{formatCurrency(stats.paid)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Clock size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pending</div>
                        <div className="stat-value">{formatCurrency(stats.pending)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red"><AlertCircle size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Overdue</div>
                        <div className="stat-value">{stats.overdue}</div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 200 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search bills..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="form-select"
                        style={{ width: 180 }}
                        value={filterCenter}
                        onChange={(e) => setFilterCenter(e.target.value)}
                    >
                        <option value="">All Centers</option>
                        {centers.map(center => (
                            <option key={center.id} value={center.id}>{center.name}</option>
                        ))}
                    </select>
                    <select
                        className="form-select"
                        style={{ width: 150 }}
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                    >
                        <option value="">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                    </select>
                    <button
                        type="button"
                        className={`btn ${showAdvancedFilters ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                    >
                        <Filter size={18} />
                        Advanced
                    </button>
                    {(filterVendor || filterLandlord || filterCategory || filterDateFrom || filterDateTo) && (
                        <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => {
                                setFilterVendor('');
                                setFilterLandlord('');
                                setFilterCategory('');
                                setFilterDateFrom('');
                                setFilterDateTo('');
                            }}
                        >
                            <X size={16} /> Clear Filters
                        </button>
                    )}
                </div>

                {/* Advanced Filters Panel */}
                {showAdvancedFilters && (
                    <div className="advanced-filters" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                        <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                            <select
                                className="form-select"
                                style={{ width: 180 }}
                                value={filterVendor}
                                onChange={(e) => setFilterVendor(e.target.value)}
                            >
                                <option value="">All Vendors</option>
                                {vendors.map(vendor => (
                                    <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                                ))}
                            </select>
                            <select
                                className="form-select"
                                style={{ width: 180 }}
                                value={filterLandlord}
                                onChange={(e) => setFilterLandlord(e.target.value)}
                            >
                                <option value="">All Landlords</option>
                                {landlords.map(landlord => (
                                    <option key={landlord.id} value={landlord.id}>{landlord.name}</option>
                                ))}
                            </select>
                            <select
                                className="form-select"
                                style={{ width: 180 }}
                                value={filterCategory}
                                onChange={(e) => setFilterCategory(e.target.value)}
                            >
                                <option value="">All Categories</option>
                                <option value="rent">Rent</option>
                                <option value="utilities">Utilities</option>
                                <option value="salary">Salary</option>
                                <option value="maintenance">Maintenance</option>
                                <option value="supplies">Supplies</option>
                                <option value="equipment">Equipment</option>
                                <option value="miscellaneous">Miscellaneous</option>
                            </select>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>From:</span>
                                <input
                                    type="date"
                                    className="form-input"
                                    style={{ width: 150 }}
                                    value={filterDateFrom}
                                    onChange={(e) => setFilterDateFrom(e.target.value)}
                                />
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>To:</span>
                                <input
                                    type="date"
                                    className="form-input"
                                    style={{ width: 150 }}
                                    value={filterDateTo}
                                    onChange={(e) => setFilterDateTo(e.target.value)}
                                />
                            </div>
                        </div>
                        <div style={{ marginTop: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            Showing {filteredBills.length} of {bills.length} bills
                        </div>
                    </div>
                )}
            </div>

            {/* Bills Table */}
            {filteredBills.length > 0 ? (
                <div className="card">
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Invoice #</th>
                                    <th>Description</th>
                                    <th>Vendor</th>
                                    <th>Center</th>
                                    <th>Category</th>
                                    <th>Amount</th>
                                    <th>Total</th>
                                    <th>Due Date</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredBills.map(bill => (
                                    <tr key={bill.id}>
                                        <td>
                                            <span style={{ fontWeight: 600, color: 'var(--primary)', fontFamily: 'monospace' }}>
                                                {bill.invoiceNumber || '-'}
                                            </span>
                                        </td>
                                        <td>
                                            <div>
                                                <div style={{ fontWeight: 500 }}>{bill.description || bill.category}</div>
                                                {bill.attachmentName && (
                                                    <div
                                                        className="attachment-link"
                                                        onClick={() => handleViewAttachment(bill)}
                                                    >
                                                        {isImageFile(bill.attachmentMimeType) ? (
                                                            <Image size={12} />
                                                        ) : (
                                                            <FileText size={12} />
                                                        )}
                                                        <span>{bill.attachmentName}</span>
                                                        <Eye size={12} className="view-icon" />
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td>{getVendorName(bill.vendorId) || '-'}</td>
                                        <td><span className="badge badge-default">{getCenterName(bill.centerId)}</span></td>
                                        <td>{getCategoryLabel(bill.category)}</td>
                                        <td>{formatCurrency(bill.amount)}</td>
                                        <td style={{ fontWeight: 600 }}>{formatCurrency(bill.total)}</td>
                                        <td>
                                            {bill.dueDate ? (
                                                <div className="flex gap-2" style={{ alignItems: 'center' }}>
                                                    <Calendar size={14} />
                                                    {formatDate(bill.dueDate)}
                                                </div>
                                            ) : '-'}
                                        </td>
                                        <td>
                                            <span
                                                className={`badge ${bill.status === 'paid' ? 'badge-success' :
                                                    isOverdue(bill) ? 'badge-danger' : 'badge-warning'
                                                    }`}
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => {
                                                    if (bill.status === 'paid') {
                                                        handleUnpayBill(bill);
                                                    } else {
                                                        handlePayBill(bill);
                                                    }
                                                }}
                                                title={bill.status === 'paid' ? 'Click to mark as Unpaid' : 'Click to mark as Paid'}
                                            >
                                                {bill.status === 'paid' ? 'Paid' : isOverdue(bill) ? 'Overdue' : 'Pending'}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="table-actions">
                                                {bill.attachmentData && (
                                                    <button
                                                        className="btn-icon btn-ghost sm"
                                                        onClick={() => handleViewAttachment(bill)}
                                                        title="View Attachment"
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                )}
                                                {bill.status === 'pending' && (
                                                    <button
                                                        className="btn btn-sm btn-primary"
                                                        onClick={() => handlePayBill(bill)}
                                                    >
                                                        Pay
                                                    </button>
                                                )}
                                                {bill.status === 'paid' && (
                                                    <button
                                                        className="btn btn-sm btn-secondary"
                                                        onClick={() => handleUnpayBill(bill)}
                                                        title="Mark as Unpaid"
                                                    >
                                                        Unpay
                                                    </button>
                                                )}
                                                <button
                                                    className="btn-icon btn-ghost sm"
                                                    onClick={() => handleOpenModal(bill)}
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    className="btn-icon btn-ghost sm"
                                                    onClick={() => handleDelete(bill.id)}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon"><Receipt size={40} /></div>
                        <h3 className="empty-state-title">No bills found</h3>
                        <p className="empty-state-description">Start tracking your expenses by adding bills</p>
                        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                            <Plus size={18} /> Add Bill
                        </button>
                    </div>
                </div>
            )}

            {/* Add/Edit Bill Modal */}
            <div className={`modal-overlay ${showModal ? 'open' : ''}`} onClick={handleCloseModal}>
                <div className="modal lg" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">{editingBill ? 'Edit Bill' : 'Add New Bill'}</h2>
                        <button className="modal-close" onClick={handleCloseModal}><X size={20} /></button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="modal-body">
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label required">Center</label>
                                    <select
                                        className="form-select"
                                        value={formData.centerId}
                                        onChange={(e) => setFormData({ ...formData, centerId: e.target.value })}
                                        required
                                    >
                                        <option value="">Select Center</option>
                                        {centers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label required">Category</label>
                                    <select
                                        className="form-select"
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        required
                                    >
                                        {GOOGLE_CONFIG.BILL_CATEGORIES.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label required">Description</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Enter bill description"
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label required">Amount (₹)</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={formData.amount}
                                        onChange={(e) => handleAmountChange(e.target.value)}
                                        placeholder="0.00"
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">GST Rate</label>
                                    <select
                                        className="form-select"
                                        value={formData.gstRate}
                                        onChange={(e) => handleGSTChange(e.target.value)}
                                    >
                                        {GOOGLE_CONFIG.GST_RATES.map(rate => (
                                            <option key={rate} value={rate}>{rate}%</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Total</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.total ? `₹${formData.total}` : '₹0'}
                                        disabled
                                        style={{ fontWeight: 600, color: 'var(--accent-primary)' }}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Due Date</label>
                                    <input
                                        type="date"
                                        className="form-input"
                                        value={formData.dueDate}
                                        onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Vendor</label>
                                    <select
                                        className="form-select"
                                        value={formData.vendorId}
                                        onChange={(e) => setFormData({ ...formData, vendorId: e.target.value, landlordId: '' })}
                                    >
                                        <option value="">Select Vendor</option>
                                        {vendors.filter(v => !formData.centerId || v.centerId === formData.centerId)
                                            .map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Landlord & Invoice */}
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Landlord (for Rent)</label>
                                    <select
                                        className="form-select"
                                        value={formData.landlordId}
                                        onChange={(e) => setFormData({ ...formData, landlordId: e.target.value, vendorId: '' })}
                                    >
                                        <option value="">Select Landlord</option>
                                        {landlords.filter(l => !formData.centerId || l.centerId === formData.centerId)
                                            .map(l => <option key={l.id} value={l.id}>{l.name} - ₹{l.rentAmount}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Invoice Number</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="INV-001"
                                        value={formData.invoiceNumber}
                                        onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                                    />
                                </div>
                            </div>

                            {/* File Upload Section */}
                            <div className="form-group">
                                <label className="form-label">Attach Bill / Receipt</label>
                                <div className="file-upload-area">
                                    <input
                                        type="file"
                                        id="bill-attachment"
                                        accept="image/*,.pdf"
                                        onChange={handleFileUpload}
                                        style={{ display: 'none' }}
                                        disabled={uploading}
                                    />
                                    <label htmlFor="bill-attachment" className="file-upload-label">
                                        {uploading ? (
                                            <>
                                                <div className="loading-spinner" style={{ width: 24, height: 24 }}></div>
                                                <span>Uploading to Google Drive...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Upload size={24} />
                                                <span>Click to upload document</span>
                                                <span className="file-hint">Files will be saved as: Bill_Name_DD-MMM-YYYY.ext</span>
                                            </>
                                        )}
                                    </label>
                                    {formData.attachmentName && (
                                        <div className="file-preview">
                                            {isImageFile(formData.attachmentMimeType) ? (
                                                <div className="file-thumbnail">
                                                    <img src={formData.attachmentData} alt="Preview" />
                                                </div>
                                            ) : (
                                                <FileText size={20} />
                                            )}
                                            <div className="file-info">
                                                <span className="file-name">{formData.attachmentName}</span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-ghost"
                                                    onClick={() => setViewingFile({
                                                        name: formData.attachmentName,
                                                        mimeType: formData.attachmentMimeType,
                                                        data: formData.attachmentData,
                                                        uploadedAt: new Date().toISOString()
                                                    })}
                                                >
                                                    <Eye size={14} /> View
                                                </button>
                                            </div>
                                            <button
                                                type="button"
                                                className="btn-icon btn-ghost sm"
                                                onClick={() => setFormData({
                                                    ...formData,
                                                    attachmentId: '',
                                                    attachmentName: '',
                                                    attachmentData: '',
                                                    attachmentMimeType: ''
                                                })}
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Cancel</button>
                            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                                {saving ? (
                                    <>
                                        <div className="loading-spinner" style={{ width: 16, height: 16 }}></div>
                                        Saving...
                                    </>
                                ) : (
                                    editingBill ? 'Update Bill' : 'Add Bill'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Pay Bill Modal */}
            <div className={`modal-overlay ${showPayModal ? 'open' : ''}`} onClick={() => setShowPayModal(false)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">Pay Bill</h2>
                        <button className="modal-close" onClick={() => setShowPayModal(false)}><X size={20} /></button>
                    </div>

                    <form onSubmit={handlePaySubmit}>
                        <div className="modal-body">
                            {payingBill && (
                                <div className="pay-summary">
                                    <div className="pay-amount">{formatCurrency(payingBill.total)}</div>
                                    <div className="pay-desc">{payingBill.description}</div>
                                </div>
                            )}

                            <div className="form-group">
                                <label className="form-label required">Payment Mode</label>
                                <div className="payment-modes">
                                    {GOOGLE_CONFIG.PAYMENT_MODES.map(mode => (
                                        <label key={mode.id} className={`payment-mode-option ${paymentData.paymentMode === mode.id ? 'selected' : ''}`}>
                                            <input
                                                type="radio"
                                                name="paymentMode"
                                                value={mode.id}
                                                checked={paymentData.paymentMode === mode.id}
                                                onChange={(e) => setPaymentData({ ...paymentData, paymentMode: e.target.value })}
                                            />
                                            <span>{mode.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Transaction Reference</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={paymentData.transactionRef}
                                    onChange={(e) => setPaymentData({ ...paymentData, transactionRef: e.target.value })}
                                    placeholder="UPI ID, Cheque No., etc."
                                />
                            </div>

                            {/* Paid By Section */}
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Paid By</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={paymentData.paidBy}
                                        onChange={(e) => setPaymentData({ ...paymentData, paidBy: e.target.value })}
                                        placeholder="Enter name"
                                    />
                                </div>
                                <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                                    <label className="checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                        <input
                                            type="checkbox"
                                            checked={paymentData.isPersonalFund}
                                            onChange={(e) => setPaymentData({ ...paymentData, isPersonalFund: e.target.checked })}
                                        />
                                        <span>Personal Fund (Add to Company Fund)</span>
                                    </label>
                                </div>
                            </div>

                            {/* Payment Screenshot Upload */}
                            <div className="form-group">
                                <label className="form-label">Payment Screenshot</label>
                                <div className="file-upload-wrapper">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files[0];
                                            if (file) {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                    setPaymentData({
                                                        ...paymentData,
                                                        screenshotName: file.name,
                                                        screenshotData: reader.result,
                                                        screenshotType: file.type
                                                    });
                                                };
                                                reader.readAsDataURL(file);
                                            }
                                        }}
                                        className="form-input"
                                    />
                                    {paymentData.screenshotData ? (
                                        <div className="file-preview uploaded" style={{ marginTop: '8px' }}>
                                            <a href={paymentData.screenshotData} target="_blank" rel="noopener noreferrer" className="file-preview-link">
                                                <Image size={20} />
                                                <span>{paymentData.screenshotName}</span>
                                            </a>
                                            <button
                                                type="button"
                                                className="btn-icon sm danger"
                                                onClick={() => setPaymentData({
                                                    ...paymentData,
                                                    screenshotName: '',
                                                    screenshotData: '',
                                                    screenshotType: ''
                                                })}
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="form-hint" style={{ marginTop: '4px' }}>
                                            File will be saved as: {payingBill?.invoiceNumber || 'JAN-01'}.jpg
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary">
                                <CheckCircle size={18} /> Mark as Paid
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Document Viewer */}
            {viewingFile && (
                <DocumentViewer
                    file={viewingFile}
                    onClose={() => setViewingFile(null)}
                />
            )}

            <style>{`
                .attachment-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 0.8rem;
                    color: var(--accent-primary);
                    cursor: pointer;
                    padding: 4px 8px;
                    background: rgba(99, 102, 241, 0.1);
                    border-radius: var(--radius-sm);
                    margin-top: 4px;
                    transition: all var(--transition-fast);
                }
                
                .attachment-link:hover {
                    background: rgba(99, 102, 241, 0.2);
                }
                
                .attachment-link .view-icon {
                    opacity: 0;
                    transition: opacity var(--transition-fast);
                }
                
                .attachment-link:hover .view-icon {
                    opacity: 1;
                }
                
                .pay-summary {
                    background: var(--bg-tertiary);
                    padding: 24px;
                    border-radius: var(--radius-md);
                    text-align: center;
                    margin-bottom: 24px;
                }
                
                .pay-amount {
                    font-size: 2rem;
                    font-weight: 700;
                    color: var(--accent-primary);
                }
                
                .pay-desc {
                    color: var(--text-secondary);
                    margin-top: 4px;
                }
                
                .payment-modes {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
                    gap: 10px;
                }
                
                .payment-mode-option {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px;
                    background: var(--bg-tertiary);
                    border: 2px solid var(--border-color);
                    border-radius: var(--radius-md);
                    cursor: pointer;
                    transition: all var(--transition-fast);
                }
                
                .payment-mode-option:hover {
                    border-color: var(--accent-primary);
                }
                
                .payment-mode-option.selected {
                    border-color: var(--accent-primary);
                    background: linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%);
                }
                
                .payment-mode-option input {
                    display: none;
                }
                
                .payment-mode-option span {
                    font-size: 0.8rem;
                    font-weight: 500;
                }

                .file-upload-area {
                    border: 2px dashed var(--border-color);
                    border-radius: var(--radius-md);
                    padding: 16px;
                    text-align: center;
                    transition: all var(--transition-fast);
                }

                .file-upload-area:hover {
                    border-color: var(--accent-primary);
                }

                .file-upload-label {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 8px;
                    cursor: pointer;
                    color: var(--text-secondary);
                    padding: 12px;
                }

                .file-upload-label:hover {
                    color: var(--accent-primary);
                }

                .file-hint {
                    font-size: 0.75rem;
                    color: var(--text-muted);
                }

                .file-preview {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-top: 12px;
                    padding: 12px;
                    background: var(--bg-tertiary);
                    border-radius: var(--radius-md);
                }

                .file-thumbnail {
                    width: 48px;
                    height: 48px;
                    border-radius: var(--radius-sm);
                    overflow: hidden;
                }

                .file-thumbnail img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .file-info {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .file-name {
                    font-size: 0.8rem;
                    font-weight: 500;
                    color: var(--text-primary);
                    word-break: break-all;
                }
            `}</style>
        </div>
    );
};

export default Bills;
