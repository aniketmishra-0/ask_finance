import { useState, useEffect, useRef } from 'react';
import {
    Home,
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    Phone,
    Mail,
    Building2,
    IndianRupee,
    Calendar,
    CreditCard,
    Upload,
    Image,
    FileText,
    Eye
} from 'lucide-react';
import { landlordsApiSheets, centersApiSheets, driveApi } from '../services/sheetsService';
import { formatCurrency } from '../config/googleConfig';
import { useAuth } from '../App';
import { useToast } from '../components/common/Toast';
import { useConfirm } from '../components/common/ConfirmDialog';

const Landlords = () => {
    const [landlords, setLandlords] = useState([]);
    const [centers, setCenters] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCenter, setFilterCenter] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [viewingLandlord, setViewingLandlord] = useState(null);
    const [editingLandlord, setEditingLandlord] = useState(null);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('property');
    const [formData, setFormData] = useState({
        name: '',
        centerId: '',
        propertyAddress: '',
        rentAmount: '',
        paymentDay: '1',
        phone: '',
        email: '',
        panNumber: '',
        accountHolderName: '',
        bankName: '',
        accountNumber: '',
        ifscCode: '',
        documents: [],
        rentAgreement: null,
        bankPassbook: null,
        panCardDoc: null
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
            const [landlordsData, centersData] = await Promise.all([
                landlordsApiSheets.getAll(),
                centersApiSheets.getAll()
            ]);
            setLandlords(landlordsData || []);
            setCenters(centersData || []);
        } catch (error) {
            console.error('Error loading data:', error);
            toast.error('Failed to load data from Google Sheets');
        } finally {
            setLoading(false);
        }
    };

    const filteredLandlords = landlords.filter(landlord => {
        const matchesSearch = landlord.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCenter = !filterCenter || landlord.centerId === filterCenter;
        return matchesSearch && matchesCenter;
    });

    const totalRent = filteredLandlords.reduce((sum, l) => sum + parseFloat(l.rentAmount || 0), 0);

    const resetForm = () => {
        setFormData({
            name: '',
            centerId: centers[0]?.id || '',
            propertyAddress: '',
            rentAmount: '',
            paymentDay: '1',
            phone: '',
            email: '',
            panNumber: '',
            accountHolderName: '',
            bankName: '',
            accountNumber: '',
            ifscCode: '',
            documents: [],
            rentAgreement: null,
            bankPassbook: null,
            panCardDoc: null
        });
        setEditingLandlord(null);
        setActiveTab('property');
    };

    const handleOpenModal = (landlord = null) => {
        if (landlord) {
            setEditingLandlord(landlord);
            setActiveTab('property');
            setFormData({
                name: landlord.name || '',
                centerId: landlord.centerId || '',
                propertyAddress: landlord.propertyAddress || '',
                rentAmount: landlord.rentAmount || '',
                paymentDay: landlord.paymentDay || '1',
                phone: landlord.phone || '',
                email: landlord.email || '',
                panNumber: landlord.panNumber || '',
                accountHolderName: landlord.accountHolderName || '',
                bankName: landlord.bankName || '',
                accountNumber: landlord.accountNumber || '',
                ifscCode: landlord.ifscCode || '',
                documents: landlord.documents || [],
                rentAgreement: landlord.rentAgreement || null,
                bankPassbook: landlord.bankPassbook || null,
                panCardDoc: landlord.panCardDoc || null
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

    const handleFileUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        for (const file of files) {
            if (file.size > 100 * 1024 * 1024) {
                toast.error(`${file.name} is too large (max 100MB)`);
                continue;
            }

            try {
                const base64 = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = (e) => resolve(e.target.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });

                // Generate structured filename
                const fileExt = file.name.split('.').pop();
                const newFileName = `${formData.name || 'Landlord'}_Document_${Date.now()}.${fileExt}`;

                // Upload to Google Drive with folder name 'Landlords'
                const result = await driveApi.upload(newFileName, file.type, base64, 'Landlords');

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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            if (!formData.name.trim()) {
                toast.warning('Please enter landlord name');
                setSaving(false);
                return;
            }
            if (!formData.centerId) {
                toast.warning('Please select a center');
                setSaving(false);
                return;
            }
            if (!formData.rentAmount || parseFloat(formData.rentAmount) <= 0) {
                toast.warning('Please enter a valid rent amount');
                setSaving(false);
                return;
            }

            // Prepare data for Google Sheets
            const sheetsData = {
                ...formData,
                documents: JSON.stringify(formData.documents?.map(d => ({ id: d.id, name: d.name, fileId: d.fileId, viewUrl: d.viewUrl })) || []),
                rentAgreementFileId: formData.rentAgreement?.fileId || '',
                bankPassbookFileId: formData.bankPassbook?.fileId || '',
                panCardFileId: formData.panCardDoc?.fileId || ''
            };
            delete sheetsData.rentAgreement;
            delete sheetsData.bankPassbook;
            delete sheetsData.panCardDoc;

            if (editingLandlord) {
                await landlordsApiSheets.update(editingLandlord.id, sheetsData);
                toast.success('Landlord updated successfully!');
            } else {
                await landlordsApiSheets.create(sheetsData);
                toast.success('Landlord added successfully!');
            }

            await loadData();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving landlord:', error);
            toast.error('Error saving landlord. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (landlord) => {
        const confirmed = await confirmDelete(landlord.name);
        if (confirmed) {
            try {
                await landlordsApiSheets.delete(landlord.id);
                await loadData();
                toast.success('Landlord deleted successfully!');
            } catch (error) {
                console.error('Error deleting landlord:', error);
                toast.error('Failed to delete landlord');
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
                    <h1 className="page-title">Landlords</h1>
                    <p className="page-subtitle">Manage property owners and rent details</p>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} />
                    Add Landlord
                </button>
            </div>

            {/* Stats */}
            <div className="stats-grid mb-6">
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <Home size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Total Landlords</div>
                        <div className="stat-value">{landlords.length}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">
                        <IndianRupee size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Monthly Rent</div>
                        <div className="stat-value">{formatCurrency(totalRent)}</div>
                    </div>
                </div>
            </div>

            {/* Search & Filter */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap', padding: '16px' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 250 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search landlords..."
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
                    <span className="badge badge-primary">{filteredLandlords.length} landlords</span>
                </div>
            </div>

            {/* Landlords Grid */}
            {filteredLandlords.length > 0 ? (
                <div className="landlords-grid stagger">
                    {filteredLandlords.map(landlord => (
                        <div key={landlord.id} className="card landlord-card">
                            <div className="landlord-header">
                                <div className="landlord-avatar">
                                    <Home size={20} />
                                </div>
                                <div className="landlord-info">
                                    <h3>{landlord.name}</h3>
                                    <span className="badge badge-default">{getCenterName(landlord.centerId)}</span>
                                </div>
                                <div className="landlord-actions">
                                    <button className="btn-icon btn-ghost sm" onClick={() => setViewingLandlord(landlord)} title="View Details">
                                        <Eye size={16} />
                                    </button>
                                    <button className="btn-icon btn-ghost sm" onClick={() => handleOpenModal(landlord)} title="Edit">
                                        <Edit2 size={16} />
                                    </button>
                                    <button className="btn-icon btn-ghost sm" onClick={() => handleDelete(landlord)} title="Delete">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>

                            <div className="landlord-details">
                                <div className="detail-row">
                                    <Building2 size={14} />
                                    <span>{landlord.propertyAddress || 'No address'}</span>
                                </div>
                                {landlord.phone && (
                                    <div className="detail-row">
                                        <Phone size={14} />
                                        <span>{landlord.phone}</span>
                                    </div>
                                )}
                                {landlord.bankName && (
                                    <div className="detail-row">
                                        <CreditCard size={14} />
                                        <span>{landlord.bankName} - ****{landlord.accountNumber?.slice(-4)}</span>
                                    </div>
                                )}
                                <div className="detail-row">
                                    <Calendar size={14} />
                                    <span>Payment on {landlord.paymentDay || '1'}th of month</span>
                                </div>
                            </div>

                            <div className="landlord-rent">
                                <div className="rent-label">Monthly Rent</div>
                                <div className="rent-value">{formatCurrency(landlord.rentAmount || 0)}</div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">
                            <Home size={40} />
                        </div>
                        <h3 className="empty-state-title">No landlords found</h3>
                        <p className="empty-state-description">Add landlord details for your rented properties</p>
                        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                            <Plus size={18} />
                            Add Landlord
                        </button>
                    </div>
                </div>
            )}

            {/* Add/Edit Modal */}
            <div className={`modal-overlay ${showModal ? 'open' : ''}`} onClick={handleCloseModal}>
                <div className="modal xl" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">
                            {editingLandlord ? 'Edit Landlord' : 'Add New Landlord'}
                        </h2>
                        <button className="modal-close" onClick={handleCloseModal}>
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="modal-body">
                            {/* Tabs Navigation */}
                            <div className="modal-tabs">
                                <button type="button" onClick={() => setActiveTab('property')} className={`modal-tab ${activeTab === 'property' ? 'active' : ''}`}>Property Details</button>
                                <button type="button" onClick={() => setActiveTab('bank')} className={`modal-tab ${activeTab === 'bank' ? 'active' : ''}`}>Bank Details</button>
                                <button type="button" onClick={() => setActiveTab('docs')} className={`modal-tab ${activeTab === 'docs' ? 'active' : ''}`}>Documents</button>
                            </div>

                            {/* Property Details Tab */}
                            {activeTab === 'property' && (
                                <div className="tab-content">
                                    {/* Basic Info */}
                                    <div className="form-section">
                                        <h4 className="form-section-title">Basic Information</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label required">Landlord Name</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.name}
                                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                    placeholder="Enter landlord name"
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

                                        <div className="form-group">
                                            <label className="form-label">Property Address</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                value={formData.propertyAddress}
                                                onChange={(e) => setFormData({ ...formData, propertyAddress: e.target.value })}
                                                placeholder="Enter property address"
                                            />
                                        </div>
                                    </div>

                                    {/* Rent Details */}
                                    <div className="form-section">
                                        <h4 className="form-section-title">Rent Details</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label required">Monthly Rent (₹)</label>
                                                <input
                                                    type="number"
                                                    className="form-input"
                                                    value={formData.rentAmount}
                                                    onChange={(e) => setFormData({ ...formData, rentAmount: e.target.value })}
                                                    placeholder="Enter rent amount"
                                                    min="0"
                                                    required
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Payment Day</label>
                                                <select
                                                    className="form-select"
                                                    value={formData.paymentDay}
                                                    onChange={(e) => setFormData({ ...formData, paymentDay: e.target.value })}
                                                >
                                                    {[...Array(28)].map((_, i) => (
                                                        <option key={i + 1} value={i + 1}>{i + 1}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Contact Info */}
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
                                                    placeholder="Enter email"
                                                />
                                            </div>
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
                            )}

                            {/* Bank Details Tab */}
                            {activeTab === 'bank' && (
                                <div className="tab-content">
                                    <div className="form-section">
                                        <h4 className="form-section-title">Bank Details (For Rent Payment)</h4>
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

                                        {/* Rent Agreement & Bank Passbook */}
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label required">Rent Agreement</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, rentAgreement: { name: file.name, data: reader.result, type: file.type } });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    {formData.rentAgreement ? (
                                                        <div className="file-preview uploaded">
                                                            <a href={formData.rentAgreement.data} target="_blank" rel="noopener noreferrer" className="file-preview-link">
                                                                <FileText size={20} />
                                                                <span>{formData.rentAgreement.name}</span>
                                                            </a>
                                                            <button type="button" className="btn-icon sm danger" onClick={() => setFormData({ ...formData, rentAgreement: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="file-preview pending">
                                                            <span className="pending-text">Not uploaded</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Bank Passbook / Cancel Cheque</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, bankPassbook: { name: file.name, data: reader.result, type: file.type } });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    {formData.bankPassbook ? (
                                                        <div className="file-preview uploaded">
                                                            <a href={formData.bankPassbook.data} target="_blank" rel="noopener noreferrer" className="file-preview-link">
                                                                <FileText size={20} />
                                                                <span>{formData.bankPassbook.name}</span>
                                                            </a>
                                                            <button type="button" className="btn-icon sm danger" onClick={() => setFormData({ ...formData, bankPassbook: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="file-preview pending">
                                                            <span className="pending-text">Not uploaded</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* PAN Card & Other Docs */}
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label required">PAN Card</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, panCardDoc: { name: file.name, data: reader.result, type: file.type } });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    {formData.panCardDoc ? (
                                                        <div className="file-preview uploaded">
                                                            <a href={formData.panCardDoc.data} target="_blank" rel="noopener noreferrer" className="file-preview-link">
                                                                <FileText size={20} />
                                                                <span>{formData.panCardDoc.name}</span>
                                                            </a>
                                                            <button type="button" className="btn-icon sm danger" onClick={() => setFormData({ ...formData, panCardDoc: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="file-preview pending">
                                                            <span className="pending-text">Not uploaded</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="form-group">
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
                                    editingLandlord ? 'Update Landlord' : 'Add Landlord'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* View Modal */}
            {viewingLandlord && (
                <div className="modal-overlay open" onClick={() => setViewingLandlord(null)}>
                    <div className="modal lg" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{viewingLandlord.name}</h2>
                            <button className="modal-close" onClick={() => setViewingLandlord(null)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="detail-grid">
                                <div className="detail-item">
                                    <label>Center</label>
                                    <span>{getCenterName(viewingLandlord.centerId)}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Monthly Rent</label>
                                    <span className="text-success">{formatCurrency(viewingLandlord.rentAmount)}</span>
                                </div>
                                <div className="detail-item full-width">
                                    <label>Property Address</label>
                                    <span>{viewingLandlord.propertyAddress || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Phone</label>
                                    <span>{viewingLandlord.phone || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Email</label>
                                    <span>{viewingLandlord.email || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>PAN Number</label>
                                    <span>{viewingLandlord.panNumber || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Payment Day</label>
                                    <span>{viewingLandlord.paymentDay || '1'} of every month</span>
                                </div>
                            </div>

                            <div className="bank-details-section">
                                <h4>Bank Details</h4>
                                <div className="detail-grid">
                                    <div className="detail-item">
                                        <label>Account Holder</label>
                                        <span>{viewingLandlord.accountHolderName || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Bank Name</label>
                                        <span>{viewingLandlord.bankName || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>Account Number</label>
                                        <span>{viewingLandlord.accountNumber || '-'}</span>
                                    </div>
                                    <div className="detail-item">
                                        <label>IFSC Code</label>
                                        <span>{viewingLandlord.ifscCode || '-'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Specific Documents */}
                            <div className="view-docs">
                                <h4><FileText size={16} /> Documents</h4>
                                <div className="detail-grid">
                                    <div className="detail-item">
                                        <label>Rent Agreement</label>
                                        {viewingLandlord.rentAgreement ? (
                                            <a href={viewingLandlord.rentAgreement.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                <FileText size={16} /> {viewingLandlord.rentAgreement.name || 'View'}
                                            </a>
                                        ) : (
                                            <span className="not-uploaded">Not uploaded</span>
                                        )}
                                    </div>
                                    <div className="detail-item">
                                        <label>Bank Passbook</label>
                                        {viewingLandlord.bankPassbook ? (
                                            <a href={viewingLandlord.bankPassbook.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                <FileText size={16} /> {viewingLandlord.bankPassbook.name || 'View'}
                                            </a>
                                        ) : (
                                            <span className="not-uploaded">Not uploaded</span>
                                        )}
                                    </div>
                                    <div className="detail-item">
                                        <label>PAN Card</label>
                                        {viewingLandlord.panCardDoc ? (
                                            <a href={viewingLandlord.panCardDoc.data} target="_blank" rel="noopener noreferrer" className="doc-link">
                                                <FileText size={16} /> {viewingLandlord.panCardDoc.name || 'View'}
                                            </a>
                                        ) : (
                                            <span className="not-uploaded">Not uploaded</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {viewingLandlord.documents && viewingLandlord.documents.length > 0 && (
                                <div className="view-docs">
                                    <h4>Other Documents</h4>
                                    <div className="doc-gallery">
                                        {viewingLandlord.documents.map(doc => (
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
                            <button className="btn btn-secondary" onClick={() => setViewingLandlord(null)}>
                                Close
                            </button>
                            <button className="btn btn-primary" onClick={() => {
                                setViewingLandlord(null);
                                handleOpenModal(viewingLandlord);
                            }}>
                                <Edit2 size={16} />
                                Edit Landlord
                            </button>
                        </div>
                    </div>
                </div>
            )
            }

            <style>{`
        .landlords-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 24px;
        }
        
        .landlord-card {
          display: flex;
          flex-direction: column;
        }
        
        .landlord-header {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 16px;
        }
        
        .landlord-avatar {
          width: 44px;
          height: 44px;
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .landlord-info {
          flex: 1;
        }
        
        .landlord-info h3 {
          font-size: 1rem;
          margin-bottom: 4px;
        }
        
        .landlord-actions {
          display: flex;
          gap: 4px;
        }
        
        .landlord-details {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--border-color);
          margin-bottom: 16px;
        }
        
        .detail-row {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          font-size: 0.85rem;
        }
        
        .detail-row svg {
          color: var(--text-muted);
        }
        
        .landlord-rent {
          background: var(--bg-tertiary);
          padding: 16px;
          border-radius: var(--radius-md);
          text-align: center;
        }
        
        .rent-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }
        
        .rent-value {
          font-size: 1.5rem;
          font-weight: 700;
          color: #10b981;
          margin-top: 4px;
        }
        
        .form-section {
          margin-bottom: 24px;
          padding-bottom: 24px;
          border-bottom: 1px solid var(--border-color);
        }
        
        .form-section:last-child {
          border-bottom: none;
        }
        
        .form-section-title {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--accent-primary);
          margin-bottom: 16px;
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
        
        .doc-icon { color: var(--accent-primary); }
        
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
        
        .doc-remove {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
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
        
        .text-success { color: #10b981; }
        
        .bank-details-section {
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid var(--border-color);
        }
        
        .bank-details-section h4 {
          font-size: 0.9rem;
          color: var(--text-muted);
          margin-bottom: 16px;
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
      `}</style>
        </div >
    );
};

export default Landlords;
