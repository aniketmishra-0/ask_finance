import { useState, useEffect, useRef } from 'react';
import {
    Users,
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    Phone,
    Mail,
    Building2,
    FileText,
    Upload,
    Image,
    CreditCard,
    Eye
} from 'lucide-react';
import { vendorsApiSheets, centersApiSheets, driveApi } from '../services/sheetsService';
import { useAuth } from '../App';
import { useToast } from '../components/common/Toast';
import { useConfirm } from '../components/common/ConfirmDialog';

const Vendors = () => {
    const [vendors, setVendors] = useState([]);
    const [centers, setCenters] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCenter, setFilterCenter] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [viewingVendor, setViewingVendor] = useState(null);
    const [editingVendor, setEditingVendor] = useState(null);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('vendor');
    const [formData, setFormData] = useState({
        name: '',
        centerId: '',
        serviceType: '',
        phone: '',
        email: '',
        address: '',
        gstNumber: '',
        panNumber: '',
        accountNumber: '',
        ifscCode: '',
        bankName: '',
        accountHolderName: '',
        documents: [],
        gstCertificate: null,
        cancelCheque: null,
        msmeCertificate: null,
        msmeDeclaration: null,
        panCard: null
    });

    const fileInputRef = useRef(null);
    const { user } = useAuth();
    const toast = useToast();
    const { confirmDelete } = useConfirm();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [vendorsData, centersData] = await Promise.all([
                vendorsApiSheets.getAll(),
                centersApiSheets.getAll()
            ]);
            setVendors(vendorsData || []);
            setCenters(centersData || []);
        } catch (error) {
            console.error('Error loading data:', error);
            toast.error('Failed to load data from Google Sheets');
        } finally {
            setLoading(false);
        }
    };

    const filteredVendors = vendors.filter(vendor => {
        const matchesSearch = vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            vendor.serviceType?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCenter = !filterCenter || vendor.centerId === filterCenter;
        return matchesSearch && matchesCenter;
    });

    const resetForm = () => {
        setFormData({
            name: '',
            centerId: centers[0]?.id || '',
            serviceType: '',
            phone: '',
            email: '',
            address: '',
            gstNumber: '',
            panNumber: '',
            accountNumber: '',
            ifscCode: '',
            bankName: '',
            accountHolderName: '',
            documents: [],
            gstCertificate: null,
            cancelCheque: null,
            msmeCertificate: null,
            msmeDeclaration: null,
            panCard: null
        });
        setEditingVendor(null);
        setActiveTab('vendor');
    };

    const handleOpenModal = (vendor = null) => {
        if (vendor) {
            setEditingVendor(vendor);
            setFormData({
                name: vendor.name || '',
                centerId: vendor.centerId || '',
                serviceType: vendor.serviceType || '',
                phone: vendor.phone || '',
                email: vendor.email || '',
                address: vendor.address || '',
                gstNumber: vendor.gstNumber || '',
                panNumber: vendor.panNumber || '',
                accountNumber: vendor.accountNumber || '',
                ifscCode: vendor.ifscCode || '',
                bankName: vendor.bankName || '',
                accountHolderName: vendor.accountHolderName || '',
                documents: vendor.documents || [],
                gstCertificate: vendor.gstCertificate || null,
                cancelCheque: vendor.cancelCheque || null,
                msmeCertificate: vendor.msmeCertificate || null,
                msmeDeclaration: vendor.msmeDeclaration || null,
                panCard: vendor.panCard || null
            });
            setActiveTab('vendor');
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

    const handleFileUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        for (const file of files) {
            if (file.size > 100 * 1024 * 1024) {
                toast.error(`${file.name} is too large (max 100MB)`);
                continue;
            }

            try {
                // Read file as base64
                const base64 = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = (e) => resolve(e.target.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });

                // Generate structured filename
                const fileExt = file.name.split('.').pop();
                const newFileName = `${formData.name || 'Vendor'}_Document_${Date.now()}.${fileExt}`;

                // Upload to Google Drive with folder name 'Vendors'
                const result = await driveApi.upload(newFileName, file.type, base64, 'Vendors');

                const newDoc = {
                    id: result.fileId,
                    name: newFileName,
                    type: file.type,
                    fileId: result.fileId,
                    viewUrl: result.viewUrl,
                    uploadedAt: new Date().toISOString()
                };
                setFormData(prev => ({
                    ...prev,
                    documents: [...prev.documents, newDoc]
                }));
                toast.success(`${file.name} uploaded to Drive`);
            } catch (error) {
                console.error('Upload error:', error);
                toast.error(`Failed to upload ${file.name}`);
            }
        }

        // Reset file input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const removeDocument = (docId) => {
        setFormData(prev => ({
            ...prev,
            documents: prev.documents.filter(d => d.id !== docId)
        }));
        toast.info('Document removed');
    };

    // Handle certificate file uploads (GST, Cancel Cheque, MSME, PAN)
    const handleCertificateUpload = async (e, fieldName) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 100 * 1024 * 1024) {
            toast.error(`${file.name} is too large (max 100MB)`);
            return;
        }

        try {
            toast.info(`Uploading ${file.name}...`);

            // Read file as base64
            const base64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (ev) => resolve(ev.target.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });

            // Generate structured filename
            const fileExt = file.name.split('.').pop();
            const newFileName = `${formData.name || 'Vendor'}_${fieldName}.${fileExt}`;

            // Upload to Google Drive with folder name 'Vendors'
            const result = await driveApi.upload(newFileName, file.type, base64, 'Vendors');

            // Update formData with file info including fileId
            setFormData(prev => ({
                ...prev,
                [fieldName]: {
                    name: newFileName,
                    type: file.type,
                    fileId: result.fileId,
                    viewUrl: result.viewUrl || result.lh3Url,
                    uploadedAt: new Date().toISOString()
                }
            }));
            toast.success(`${file.name} uploaded successfully!`);
        } catch (error) {
            console.error('Certificate upload error:', error);
            toast.error(`Failed to upload ${file.name}: ${error.message}`);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            if (!formData.name.trim()) {
                toast.warning('Please enter vendor name');
                setSaving(false);
                return;
            }
            if (!formData.centerId) {
                toast.warning('Please select a center');
                setSaving(false);
                return;
            }

            // Prepare data for Google Sheets (strip large document data, keep only fileIds)
            const sheetsData = {
                ...formData,
                documents: JSON.stringify(formData.documents?.map(d => ({ id: d.id, name: d.name, fileId: d.fileId, viewUrl: d.viewUrl })) || []),
                gstCertificateFileId: formData.gstCertificate?.fileId || '',
                cancelChequeFileId: formData.cancelCheque?.fileId || '',
                msmeCertificateFileId: formData.msmeCertificate?.fileId || '',
                msmeDeclarationFileId: formData.msmeDeclaration?.fileId || '',
                panCardFileId: formData.panCard?.fileId || ''
            };
            // Remove raw document objects
            delete sheetsData.gstCertificate;
            delete sheetsData.cancelCheque;
            delete sheetsData.msmeCertificate;
            delete sheetsData.msmeDeclaration;
            delete sheetsData.panCard;

            if (editingVendor) {
                await vendorsApiSheets.update(editingVendor.id, sheetsData);
                toast.success('Vendor updated successfully!');
            } else {
                await vendorsApiSheets.create(sheetsData);
                toast.success('Vendor added successfully!');
            }

            await loadData();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving vendor:', error);
            toast.error('Error saving vendor. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (vendor) => {
        const confirmed = await confirmDelete(vendor.name);
        if (confirmed) {
            try {
                await vendorsApiSheets.delete(vendor.id);
                await loadData();
                toast.success('Vendor deleted successfully!');
            } catch (error) {
                console.error('Error deleting vendor:', error);
                toast.error('Failed to delete vendor');
            }
        }
    };

    const getCenterName = (centerId) => {
        const center = centers.find(c => c.id === centerId);
        return center ? center.name : 'Unknown';
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Vendors</h1>
                    <p className="page-subtitle">Manage all your vendors and suppliers</p>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} />
                    Add Vendor
                </button>
            </div>

            {/* Search & Filter */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap', padding: '16px' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 250 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search vendors..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="form-select"
                        style={{ width: 200 }}
                        value={filterCenter}
                        onChange={(e) => setFilterCenter(e.target.value)}
                    >
                        <option value="">All Centers</option>
                        {centers.map(center => (
                            <option key={center.id} value={center.id}>{center.name}</option>
                        ))}
                    </select>
                    <span className="badge badge-primary">{filteredVendors.length} vendors</span>
                </div>
            </div>

            {/* Vendors Table */}
            {filteredVendors.length > 0 ? (
                <div className="card">
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Vendor</th>
                                    <th>Center</th>
                                    <th>Service Type</th>
                                    <th>Contact</th>
                                    <th>Bank Details</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredVendors.map(vendor => (
                                    <tr key={vendor.id}>
                                        <td>
                                            <div className="flex gap-3" style={{ alignItems: 'center' }}>
                                                <div className="vendor-avatar">
                                                    <Users size={18} />
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 500 }}>{vendor.name}</div>
                                                    {vendor.gstNumber && (
                                                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                            GST: {vendor.gstNumber}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="badge badge-default">{getCenterName(vendor.centerId)}</span>
                                        </td>
                                        <td>{vendor.serviceType || '-'}</td>
                                        <td>
                                            <div className="contact-info">
                                                {vendor.phone && (
                                                    <div className="flex gap-2" style={{ alignItems: 'center', fontSize: '0.85rem' }}>
                                                        <Phone size={12} /> {vendor.phone}
                                                    </div>
                                                )}
                                                {vendor.email && (
                                                    <div className="flex gap-2" style={{ alignItems: 'center', fontSize: '0.85rem' }}>
                                                        <Mail size={12} /> {vendor.email}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            {vendor.accountNumber ? (
                                                <div className="bank-info">
                                                    <div className="flex gap-2" style={{ alignItems: 'center', fontSize: '0.8rem' }}>
                                                        <CreditCard size={12} />
                                                        <span>A/C: ****{vendor.accountNumber.slice(-4)}</span>
                                                    </div>
                                                    {vendor.ifscCode && (
                                                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                            IFSC: {vendor.ifscCode}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : '-'}
                                        </td>
                                        <td>
                                            <div className="table-actions">
                                                <button
                                                    className="btn-icon btn-ghost sm"
                                                    onClick={() => setViewingVendor(vendor)}
                                                    title="View Details"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                                <button
                                                    className="btn-icon btn-ghost sm"
                                                    onClick={() => handleOpenModal(vendor)}
                                                    title="Edit"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    className="btn-icon btn-ghost sm"
                                                    onClick={() => handleDelete(vendor)}
                                                    title="Delete"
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
                        <div className="empty-state-icon">
                            <Users size={40} />
                        </div>
                        <h3 className="empty-state-title">No vendors found</h3>
                        <p className="empty-state-description">Add vendors to track your expenses with them</p>
                        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                            <Plus size={18} />
                            Add Vendor
                        </button>
                    </div>
                </div>
            )}

            {/* Add/Edit Modal */}
            <div className={`modal-overlay ${showModal ? 'open' : ''}`} onClick={handleCloseModal}>
                <div className="modal xl" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">
                            {editingVendor ? 'Edit Vendor' : 'Add New Vendor'}
                        </h2>
                        <button className="modal-close" onClick={handleCloseModal}>
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="modal-body">
                            {/* Tabs Navigation */}
                            <div className="modal-tabs">
                                <button type="button" onClick={() => setActiveTab('vendor')} className={`modal-tab ${activeTab === 'vendor' ? 'active' : ''}`}>Vendor Details</button>
                                <button type="button" onClick={() => setActiveTab('bank')} className={`modal-tab ${activeTab === 'bank' ? 'active' : ''}`}>Bank Details</button>
                                <button type="button" onClick={() => setActiveTab('docs')} className={`modal-tab ${activeTab === 'docs' ? 'active' : ''}`}>Documents</button>
                            </div>

                            {/* Vendor Details Tab */}
                            {activeTab === 'vendor' && (
                                <div className="tab-content">
                                    {/* Basic Info Section */}
                                    <div className="form-section">
                                        <h4 className="form-section-title">Basic Information</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label required">Vendor Name</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.name}
                                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                    placeholder="Enter vendor name"
                                                    required
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label required">Center</label>
                                                <select
                                                    className="form-select"
                                                    value={formData.centerId}
                                                    onChange={(e) => setFormData({ ...formData, centerId: e.target.value })}
                                                    required
                                                >
                                                    <option value="">Select Center</option>
                                                    {centers.map(center => (
                                                        <option key={center.id} value={center.id}>{center.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Service Type</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.serviceType}
                                                    onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                                                    placeholder="e.g., Electrician, Plumber, IT Services"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Address</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.address}
                                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                                    placeholder="Enter full address"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Contact Info Section */}
                                    <div className="form-section">
                                        <h4 className="form-section-title">Contact Information</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Phone</label>
                                                <input
                                                    type="tel"
                                                    className="form-input"
                                                    value={formData.phone}
                                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                    placeholder="Enter phone number"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Email</label>
                                                <input
                                                    type="email"
                                                    className="form-input"
                                                    value={formData.email}
                                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                    placeholder="Enter email address"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Tax Info Section */}
                                    <div className="form-section">
                                        <h4 className="form-section-title">Tax Information</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">GST Number</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.gstNumber}
                                                    onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value.toUpperCase() })}
                                                    placeholder="e.g., 22AAAAA0000A1Z5"
                                                    maxLength={15}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">PAN Number</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.panNumber}
                                                    onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                                                    placeholder="e.g., ABCDE1234F"
                                                    maxLength={10}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Bank Details Tab */}
                            {activeTab === 'bank' && (
                                <div className="tab-content">
                                    <div className="form-section">
                                        <h4 className="form-section-title">Bank Details</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Account Holder Name</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.accountHolderName}
                                                    onChange={(e) => setFormData({ ...formData, accountHolderName: e.target.value })}
                                                    placeholder="Name as per bank records"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Bank Name</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.bankName}
                                                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                                                    placeholder="e.g., State Bank of India"
                                                />
                                            </div>
                                        </div>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Account Number</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.accountNumber}
                                                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value.replace(/\D/g, '') })}
                                                    placeholder="Enter account number"
                                                    maxLength={18}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">IFSC Code</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.ifscCode}
                                                    onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value.toUpperCase() })}
                                                    placeholder="e.g., SBIN0001234"
                                                    maxLength={11}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Documents Tab */}
                            {activeTab === 'docs' && (
                                <div className="tab-content">
                                    <div className="form-section">
                                        <h4 className="form-section-title"><FileText size={16} /> Documents Upload</h4>

                                        {/* GST Certificate & Cancel Cheque */}
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">GST Certificate</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => handleCertificateUpload(e, 'gstCertificate')}
                                                        className="form-input"
                                                    />
                                                    {formData.gstCertificate ? (
                                                        <div className="file-preview uploaded">
                                                            <a href={formData.gstCertificate.viewUrl || formData.gstCertificate.data} target="_blank" rel="noopener noreferrer" className="file-preview-link" title="Click to view">
                                                                <FileText size={20} />
                                                                <span>{formData.gstCertificate.name || 'GST Certificate'}</span>
                                                            </a>
                                                            <div className="file-actions">
                                                                <label className="btn-icon sm" title="Replace">
                                                                    <Eye size={14} />
                                                                    <input type="file" accept="image/*,.pdf" hidden onChange={(e) => handleCertificateUpload(e, 'gstCertificate')} />
                                                                </label>
                                                                <button type="button" className="btn-icon sm danger" onClick={() => setFormData({ ...formData, gstCertificate: null })} title="Remove">
                                                                    <X size={14} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="file-preview pending">
                                                            <span className="pending-text">Not uploaded</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Cancel Cheque</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => handleCertificateUpload(e, 'cancelCheque')}
                                                        className="form-input"
                                                    />
                                                    {formData.cancelCheque && (
                                                        <div className="file-preview">
                                                            <a href={formData.cancelCheque.viewUrl || '#'} target="_blank" rel="noopener noreferrer">
                                                                <FileText size={20} />
                                                            </a>
                                                            <span>{formData.cancelCheque.name || 'Cancel Cheque'}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, cancelCheque: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* MSME Certificate & Declaration */}
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">MSME Certificate</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => handleCertificateUpload(e, 'msmeCertificate')}
                                                        className="form-input"
                                                    />
                                                    {formData.msmeCertificate && (
                                                        <div className="file-preview">
                                                            <a href={formData.msmeCertificate.viewUrl || '#'} target="_blank" rel="noopener noreferrer">
                                                                <FileText size={20} />
                                                            </a>
                                                            <span>{formData.msmeCertificate.name || 'MSME Cert'}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, msmeCertificate: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">MSME Declaration</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => handleCertificateUpload(e, 'msmeDeclaration')}
                                                        className="form-input"
                                                    />
                                                    {formData.msmeDeclaration && (
                                                        <div className="file-preview">
                                                            <a href={formData.msmeDeclaration.viewUrl || '#'} target="_blank" rel="noopener noreferrer">
                                                                <FileText size={20} />
                                                            </a>
                                                            <span>{formData.msmeDeclaration.name || 'MSME Declaration'}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, msmeDeclaration: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* PAN Card */}
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">PAN Card</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => handleCertificateUpload(e, 'panCard')}
                                                        className="form-input"
                                                    />
                                                    {formData.panCard && (
                                                        <div className="file-preview">
                                                            <a href={formData.panCard.viewUrl || '#'} target="_blank" rel="noopener noreferrer">
                                                                <FileText size={20} />
                                                            </a>
                                                            <span>{formData.panCard.name || 'PAN Card'}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, panCard: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="form-group">
                                                {/* Other Documents - General upload */}
                                                <label className="form-label">Other Documents</label>
                                                <div className="file-upload-area">
                                                    <input
                                                        type="file"
                                                        ref={fileInputRef}
                                                        onChange={handleFileUpload}
                                                        accept="image/*,.pdf"
                                                        multiple
                                                        hidden
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary"
                                                        onClick={() => fileInputRef.current?.click()}
                                                    >
                                                        <Upload size={18} />
                                                        Upload
                                                    </button>
                                                </div>
                                                {formData.documents.length > 0 && (
                                                    <div className="uploaded-docs mt-2">
                                                        {formData.documents.map(doc => (
                                                            <div key={doc.id} className="doc-item">
                                                                <FileText size={16} />
                                                                <span className="doc-name">{doc.name}</span>
                                                                <button
                                                                    type="button"
                                                                    className="doc-remove"
                                                                    onClick={() => removeDocument(doc.id)}
                                                                >
                                                                    <X size={14} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? (
                                    <>
                                        <div className="loading-spinner" style={{ width: 16, height: 16 }}></div>
                                        Saving...
                                    </>
                                ) : (
                                    editingVendor ? 'Update Vendor' : 'Add Vendor'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div >

            {/* View Modal */}
            {
                viewingVendor && (
                    <div className="modal-overlay open" onClick={() => setViewingVendor(null)}>
                        <div className="modal lg" onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <h2 className="modal-title">{viewingVendor.name}</h2>
                                <button className="modal-close" onClick={() => setViewingVendor(null)}>
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="modal-body">
                                <div className="detail-grid">
                                    <div className="detail-item">
                                        <label>Center</label>
                                        <span>{getCenterName(viewingVendor.centerId)}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Service Type</label>
                                        <span>{viewingVendor.serviceType || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Phone</label>
                                        <span>{viewingVendor.phone || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Email</label>
                                        <span>{viewingVendor.email || '-'}</span>
                                    </div>
                                    <div className="detail-item full-width">
                                        <label>Address</label>
                                        <span>{viewingVendor.address || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>GST Number</label>
                                        <span>{viewingVendor.gstNumber || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>PAN Number</label>
                                        <span>{viewingVendor.panNumber || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Account Holder</label>
                                        <span>{viewingVendor.accountHolderName || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Bank Name</label>
                                        <span>{viewingVendor.bankName || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Account Number</label>
                                        <span>{viewingVendor.accountNumber || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>IFSC Code</label>
                                        <span>{viewingVendor.ifscCode || '-'}</span>
                                    </div>
                                </div>

                                {/* Specific Documents */}
                                <div className="view-docs">
                                    <h4><FileText size={16} /> Documents</h4>
                                    <div className="detail-grid">
                                        <div className="detail-item">
                                            <label>GST Certificate</label>
                                            {viewingVendor.gstCertificate ? (
                                                <a href={viewingVendor.gstCertificate.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                    <FileText size={16} /> {viewingVendor.gstCertificate.name || 'View'}
                                                </a>
                                            ) : (
                                                <span className="not-uploaded">Not uploaded</span>
                                            )}
                                        </div>
                                        <div className="detail-item">
                                            <label>Cancel Cheque</label>
                                            {viewingVendor.cancelCheque ? (
                                                <a href={viewingVendor.cancelCheque.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                    <FileText size={16} /> {viewingVendor.cancelCheque.name || 'View'}
                                                </a>
                                            ) : (
                                                <span className="not-uploaded">Not uploaded</span>
                                            )}
                                        </div>
                                        <div className="detail-item">
                                            <label>MSME Certificate</label>
                                            {viewingVendor.msmeCertificate ? (
                                                <a href={viewingVendor.msmeCertificate.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                    <FileText size={16} /> {viewingVendor.msmeCertificate.name || 'View'}
                                                </a>
                                            ) : (
                                                <span className="not-uploaded">Not uploaded</span>
                                            )}
                                        </div>
                                        <div className="detail-item">
                                            <label>MSME Declaration</label>
                                            {viewingVendor.msmeDeclaration ? (
                                                <a href={viewingVendor.msmeDeclaration.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                    <FileText size={16} /> {viewingVendor.msmeDeclaration.name || 'View'}
                                                </a>
                                            ) : (
                                                <span className="not-uploaded">Not uploaded</span>
                                            )}
                                        </div>
                                        <div className="detail-item">
                                            <label>PAN Card</label>
                                            {viewingVendor.panCard ? (
                                                <a href={viewingVendor.panCard.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                    <FileText size={16} /> {viewingVendor.panCard.name || 'View'}
                                                </a>
                                            ) : (
                                                <span className="not-uploaded">Not uploaded</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {viewingVendor.documents && viewingVendor.documents.length > 0 && (
                                    <div className="view-docs">
                                        <h4>Other Documents</h4>
                                        <div className="doc-gallery">
                                            {viewingVendor.documents.map(doc => (
                                                <a
                                                    key={doc.id}
                                                    href={doc.data}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="doc-preview-card"
                                                >
                                                    {doc.type.startsWith('image/') ? (
                                                        <img src={doc.data} alt={doc.name} />
                                                    ) : (
                                                        <div className="doc-placeholder">
                                                            <FileText size={32} />
                                                        </div>
                                                    )}
                                                    <span>{doc.name}</span>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setViewingVendor(null)}>
                                    Close
                                </button>
                                <button className="btn btn-primary" onClick={() => {
                                    setViewingVendor(null);
                                    handleOpenModal(viewingVendor);
                                }}>
                                    <Edit2 size={16} />
                                    Edit Vendor
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            <style>{`
        .vendor-avatar {
          width: 40px;
          height: 40px;
          background: rgba(99, 102, 241, 0.15);
          color: #6366f1;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .contact-info, .bank-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
          color: var(--text-secondary);
        }
        
        code {
          background: var(--bg-tertiary);
          padding: 4px 8px;
          border-radius: var(--radius-sm);
          font-family: monospace;
        }
        
        .form-section {
          margin-bottom: 24px;
          padding-bottom: 24px;
          border-bottom: 1px solid var(--border-color);
        }
        
        .form-section:last-child {
          margin-bottom: 0;
          padding-bottom: 0;
          border-bottom: none;
        }
        
        .form-section-title {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--accent-primary);
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .form-hint {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-bottom: 12px;
        }
        
        .file-upload-area {
          margin-bottom: 16px;
        }
        
        .uploaded-docs {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .doc-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
        }
        
        .doc-icon {
          color: var(--accent-primary);
        }
        
        .doc-name {
          flex: 1;
          font-size: 0.85rem;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        
        .doc-preview, .doc-remove {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          border: none;
          transition: all 0.2s;
        }
        
        .doc-preview {
          background: rgba(99, 102, 241, 0.15);
          color: #6366f1;
        }
        
        .doc-preview:hover {
          background: rgba(99, 102, 241, 0.25);
        }
        
        .doc-remove {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
        }
        
        .doc-remove:hover {
          background: rgba(239, 68, 68, 0.25);
        }
        
        .detail-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }
        
        .detail-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .detail-item.full-width {
          grid-column: 1 / -1;
        }
        
        .detail-item label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }
        
        .detail-item span {
          color: var(--text-primary);
          font-weight: 500;
        }
        
        .view-docs {
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid var(--border-color);
        }
        
        .view-docs h4 {
          font-size: 0.9rem;
          color: var(--text-muted);
          margin-bottom: 16px;
        }
        
        .doc-gallery {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
          gap: 12px;
        }
        
        .doc-preview-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 12px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          text-decoration: none;
          color: inherit;
          transition: all 0.2s;
        }
        
        .doc-preview-card:hover {
          background: var(--bg-card);
          transform: translateY(-2px);
        }
        
        .doc-preview-card img {
          width: 80px;
          height: 80px;
          object-fit: cover;
          border-radius: var(--radius-sm);
        }
        
        .doc-preview-card span {
          font-size: 0.75rem;
          text-align: center;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        
        .doc-placeholder {
          width: 80px;
          height: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-card);
          border-radius: var(--radius-sm);
          color: var(--text-muted);
        }
        
        @media (max-width: 768px) {
          .detail-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
        </div >
    );
};

export default Vendors;
