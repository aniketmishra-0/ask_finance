import { useState, useEffect } from 'react';
import {
    FileText,
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    Upload,
    ExternalLink,
    Calendar,
    AlertTriangle,
    FolderOpen
} from 'lucide-react';
import { documentsApi, centersApi } from '../services/dataService';
import { GOOGLE_CONFIG, formatDate } from '../config/googleConfig';
import { useAuth } from '../App';

const DOCUMENT_CATEGORIES = [
    { id: 'agreement', name: 'Agreement' },
    { id: 'gst', name: 'GST Document' },
    { id: 'bill', name: 'Bill / Receipt' },
    { id: 'license', name: 'License' },
    { id: 'insurance', name: 'Insurance' },
    { id: 'other', name: 'Other' }
];

const Documents = () => {
    const [documents, setDocuments] = useState([]);
    const [centers, setCenters] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCenter, setFilterCenter] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingDoc, setEditingDoc] = useState(null);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        centerId: '',
        category: 'other',
        driveLink: '',
        expiryDate: '',
        notes: '',
        fileName: '',
        fileUrl: ''
    });

    const { user } = useAuth();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        setDocuments(documentsApi.getAll());
        setCenters(centersApi.getAll());
    };

    const filteredDocuments = documents.filter(doc => {
        const matchesSearch = doc.name?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCenter = !filterCenter || doc.centerId === filterCenter;
        const matchesCategory = !filterCategory || doc.category === filterCategory;
        return matchesSearch && matchesCenter && matchesCategory;
    });

    const expiringSoon = documentsApi.getExpiringSoon(30);

    const resetForm = () => {
        setFormData({
            name: '',
            centerId: centers[0]?.id || '',
            category: 'other',
            driveLink: '',
            expiryDate: '',
            notes: '',
            fileName: '',
            fileUrl: ''
        });
        setEditingDoc(null);
    };

    const handleOpenModal = (doc = null) => {
        if (doc) {
            setEditingDoc(doc);
            setFormData({
                name: doc.name || '',
                centerId: doc.centerId || '',
                category: doc.category || 'other',
                driveLink: doc.driveLink || '',
                expiryDate: doc.expiryDate || '',
                notes: doc.notes || '',
                fileName: doc.fileName || '',
                fileUrl: doc.fileUrl || ''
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

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData({
                ...formData,
                fileName: file.name,
                fileUrl: URL.createObjectURL(file)
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            if (!formData.name.trim()) {
                alert('Please enter document name');
                setSaving(false);
                return;
            }
            if (!formData.centerId) {
                alert('Please select a center');
                setSaving(false);
                return;
            }

            if (editingDoc) {
                documentsApi.update(editingDoc.id, formData, user);
            } else {
                documentsApi.create(formData, user);
            }

            loadData();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving document:', error);
            alert('Error saving document. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = (id) => {
        if (window.confirm('Are you sure you want to delete this document?')) {
            documentsApi.delete(id, user);
            loadData();
        }
    };

    const getCenterName = (id) => centers.find(c => c.id === id)?.name || 'Unknown';
    const getCategoryName = (id) => DOCUMENT_CATEGORIES.find(c => c.id === id)?.name || id;

    const isExpiringSoon = (doc) => {
        if (!doc.expiryDate) return false;
        const expiry = new Date(doc.expiryDate);
        const today = new Date();
        const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
        return diffDays <= 30 && diffDays > 0;
    };

    const isExpired = (doc) => {
        if (!doc.expiryDate) return false;
        return new Date(doc.expiryDate) < new Date();
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Documents</h1>
                    <p className="page-subtitle">Store and manage all important documents</p>
                </div>
                <div className="flex gap-3">
                    <a
                        href={`https://drive.google.com/drive/folders/${GOOGLE_CONFIG.MASTER_FOLDER_ID}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary"
                    >
                        <FolderOpen size={18} />
                        Open Drive
                    </a>
                    <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                        <Plus size={18} />
                        Add Document
                    </button>
                </div>
            </div>

            {/* Expiring Soon Alert */}
            {expiringSoon.length > 0 && (
                <div className="alert-banner mb-6">
                    <AlertTriangle size={20} />
                    <div>
                        <strong>{expiringSoon.length} document(s) expiring soon!</strong>
                        <span> Review and renew before they expire.</span>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 200 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search documents..."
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
                        style={{ width: 180 }}
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                    >
                        <option value="">All Categories</option>
                        {DOCUMENT_CATEGORIES.map(cat => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Documents Grid */}
            {filteredDocuments.length > 0 ? (
                <div className="documents-grid stagger">
                    {filteredDocuments.map(doc => (
                        <div key={doc.id} className={`card document-card ${isExpired(doc) ? 'expired' : isExpiringSoon(doc) ? 'expiring' : ''}`}>
                            <div className="doc-header">
                                <div className="doc-icon">
                                    <FileText size={24} />
                                </div>
                                <div className="doc-info">
                                    <h3>{doc.name}</h3>
                                    <div className="doc-meta">
                                        <span className="badge badge-default">{getCenterName(doc.centerId)}</span>
                                        <span className="badge badge-primary">{getCategoryName(doc.category)}</span>
                                    </div>
                                </div>
                            </div>

                            {doc.expiryDate && (
                                <div className={`doc-expiry ${isExpired(doc) ? 'expired' : isExpiringSoon(doc) ? 'warning' : ''}`}>
                                    <Calendar size={14} />
                                    <span>
                                        {isExpired(doc) ? 'Expired: ' : 'Expires: '}
                                        {formatDate(doc.expiryDate)}
                                    </span>
                                </div>
                            )}

                            {doc.fileName && (
                                <div className="doc-file">
                                    <FileText size={14} />
                                    <span>{doc.fileName}</span>
                                </div>
                            )}

                            {doc.notes && (
                                <p className="doc-notes">{doc.notes}</p>
                            )}

                            <div className="doc-actions">
                                {doc.driveLink && (
                                    <a
                                        href={doc.driveLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-secondary btn-sm"
                                    >
                                        <ExternalLink size={14} />
                                        Open
                                    </a>
                                )}
                                {doc.fileUrl && (
                                    <a
                                        href={doc.fileUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-secondary btn-sm"
                                    >
                                        <ExternalLink size={14} />
                                        View
                                    </a>
                                )}
                                <button className="btn-icon btn-ghost sm" onClick={() => handleOpenModal(doc)}>
                                    <Edit2 size={16} />
                                </button>
                                <button className="btn-icon btn-ghost sm" onClick={() => handleDelete(doc.id)}>
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon"><FileText size={40} /></div>
                        <h3 className="empty-state-title">No documents found</h3>
                        <p className="empty-state-description">Upload documents and link them to your Google Drive</p>
                        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                            <Plus size={18} /> Add Document
                        </button>
                    </div>
                </div>
            )}

            {/* Modal */}
            <div className={`modal-overlay ${showModal ? 'open' : ''}`} onClick={handleCloseModal}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">{editingDoc ? 'Edit Document' : 'Add Document'}</h2>
                        <button className="modal-close" onClick={handleCloseModal}><X size={20} /></button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="modal-body">
                            <div className="form-group">
                                <label className="form-label required">Document Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., Rent Agreement 2024"
                                    required
                                />
                            </div>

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
                                    <label className="form-label">Category</label>
                                    <select
                                        className="form-select"
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    >
                                        {DOCUMENT_CATEGORIES.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* File Upload */}
                            <div className="form-group">
                                <label className="form-label">Upload / Scan Document</label>
                                <div className="file-upload-area">
                                    <input
                                        type="file"
                                        id="doc-upload"
                                        accept="image/*,.pdf"
                                        onChange={handleFileUpload}
                                        style={{ display: 'none' }}
                                    />
                                    <label htmlFor="doc-upload" className="file-upload-label">
                                        <Upload size={24} />
                                        <span>Click to upload or scan document</span>
                                        <span className="file-hint">Supports: JPG, PNG, PDF</span>
                                    </label>
                                    {formData.fileName && (
                                        <div className="file-preview">
                                            <FileText size={16} />
                                            <span>{formData.fileName}</span>
                                            <button
                                                type="button"
                                                className="btn-icon btn-ghost sm"
                                                onClick={() => setFormData({ ...formData, fileName: '', fileUrl: '' })}
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Google Drive Link (Optional)</label>
                                <input
                                    type="url"
                                    className="form-input"
                                    value={formData.driveLink}
                                    onChange={(e) => setFormData({ ...formData, driveLink: e.target.value })}
                                    placeholder="https://drive.google.com/..."
                                />
                                <p className="form-helper">
                                    Upload the document to your Google Drive and paste the share link here
                                </p>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Expiry Date</label>
                                <input
                                    type="date"
                                    className="form-input"
                                    value={formData.expiryDate}
                                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Notes</label>
                                <textarea
                                    className="form-textarea"
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    placeholder="Any additional notes..."
                                    rows={2}
                                />
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Cancel</button>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? (
                                    <>
                                        <div className="loading-spinner" style={{ width: 16, height: 16 }}></div>
                                        Saving...
                                    </>
                                ) : (
                                    editingDoc ? 'Update' : 'Add Document'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <style>{`
        .alert-banner {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 20px;
          background: var(--warning-bg);
          border: 1px solid var(--warning);
          border-radius: var(--radius-md);
          color: var(--warning);
        }
        
        .documents-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 20px;
        }
        
        .document-card {
          display: flex;
          flex-direction: column;
        }
        
        .document-card.expired {
          border-color: var(--danger);
        }
        
        .document-card.expiring {
          border-color: var(--warning);
        }
        
        .doc-header {
          display: flex;
          gap: 12px;
          margin-bottom: 12px;
        }
        
        .doc-icon {
          width: 48px;
          height: 48px;
          background: var(--accent-gradient);
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }
        
        .doc-info h3 {
          font-size: 1rem;
          margin-bottom: 6px;
        }
        
        .doc-meta {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        
        .doc-expiry {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin-bottom: 12px;
        }
        
        .doc-expiry.warning {
          background: var(--warning-bg);
          color: var(--warning);
        }
        
        .doc-expiry.expired {
          background: var(--danger-bg);
          color: var(--danger);
        }

        .doc-file {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          background: var(--success-bg);
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
          color: var(--success);
          margin-bottom: 12px;
        }
        
        .doc-notes {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 12px;
          flex: 1;
        }
        
        .doc-actions {
          display: flex;
          gap: 8px;
          margin-top: auto;
        }

        .file-upload-area {
          border: 2px dashed var(--border-color);
          border-radius: var(--radius-md);
          padding: 20px;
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
          gap: 8px;
          margin-top: 12px;
          padding: 10px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
        }

        .file-preview span {
          flex: 1;
          font-size: 0.85rem;
        }
      `}</style>
        </div>
    );
};

export default Documents;
