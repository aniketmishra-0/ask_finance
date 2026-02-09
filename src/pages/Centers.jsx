import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Building2,
    Plus,
    Search,
    Edit2,
    Trash2,
    X,
    MapPin,
    Phone,
    Mail,
    User,
    MoreVertical,
    Eye,
    BarChart3
} from 'lucide-react';
import { centersApiSheets, billsApiSheets, vendorsApiSheets } from '../services/sheetsService';
import { GOOGLE_CONFIG, formatCurrency } from '../config/googleConfig';
import { useAuth } from '../App';
import { useToast } from '../components/common/Toast';
import { useConfirm } from '../components/common/ConfirmDialog';

const Centers = () => {
    const [centers, setCenters] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingCenter, setEditingCenter] = useState(null);
    const [viewingCenter, setViewingCenter] = useState(null);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        name: '',
        category: 'office',
        address: '',
        city: '',
        state: '',
        contactPerson: '',
        phone: '',
        email: '',
        status: 'active'
    });

    const { user } = useAuth();
    const toast = useToast();
    const { confirmDelete } = useConfirm();
    const navigate = useNavigate();

    useEffect(() => {
        loadCenters();
    }, []);

    const loadCenters = async () => {
        setLoading(true);
        try {
            const [data, bills, vendors] = await Promise.all([
                centersApiSheets.getAll(),
                billsApiSheets.getAll(),
                vendorsApiSheets.getAll()
            ]);

            // Add stats to each center
            const centersWithStats = (data || []).map(center => {
                const centerBills = (bills || []).filter(b => b.centerId === center.id);
                const centerVendors = (vendors || []).filter(v => v.centerId === center.id);
                const totalExpense = centerBills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0);
                const pendingBills = centerBills.filter(b => b.status === 'pending').length;

                return {
                    ...center,
                    totalExpense,
                    pendingBills,
                    vendorCount: centerVendors.length
                };
            });
            setCenters(centersWithStats);
        } catch (error) {
            console.error('Error loading centers:', error);
            toast.error('Failed to load centers from Google Sheets');
        } finally {
            setLoading(false);
        }
    };

    const filteredCenters = centers.filter(center =>
        center.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        center.city?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const resetForm = () => {
        setFormData({
            name: '',
            category: 'office',
            address: '',
            city: '',
            state: '',
            contactPerson: '',
            phone: '',
            email: '',
            status: 'active'
        });
        setEditingCenter(null);
    };

    const handleOpenModal = (center = null) => {
        if (center) {
            setEditingCenter(center);
            setFormData({
                name: center.name || '',
                category: center.category || 'office',
                address: center.address || '',
                city: center.city || '',
                state: center.state || '',
                contactPerson: center.contactPerson || '',
                phone: center.phone || '',
                email: center.email || '',
                status: center.status || 'active'
            });
        } else {
            resetForm();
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
            if (!formData.name.trim()) {
                toast.warning('Please enter a center name');
                setSaving(false);
                return;
            }

            if (editingCenter) {
                await centersApiSheets.update(editingCenter.id, formData);
                toast.success('Center updated successfully!');
            } else {
                await centersApiSheets.create(formData);
                toast.success('Center added successfully!');
            }

            await loadCenters();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving center:', error);
            toast.error('Error saving center. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (center) => {
        const confirmed = await confirmDelete(center.name);
        if (confirmed) {
            try {
                await centersApiSheets.delete(center.id);
                await loadCenters();
                toast.success('Center deleted successfully!');
            } catch (error) {
                console.error('Error deleting center:', error);
                toast.error('Failed to delete center');
            }
        }
    };

    const getCategoryLabel = (categoryId) => {
        const category = GOOGLE_CONFIG.CENTER_CATEGORIES.find(c => c.id === categoryId);
        return category ? category.name : categoryId;
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Centers</h1>
                    <p className="page-subtitle">Manage all your business centers</p>
                </div>
                <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                    <Plus size={18} />
                    Add Center
                </button>
            </div>

            {/* Search & Filter */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 250 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search centers by name or city..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2">
                        <span className="badge badge-primary">{centers.length} Total</span>
                        <span className="badge badge-success">{centers.filter(c => c.status === 'active').length} Active</span>
                    </div>
                </div>
            </div>

            {/* Centers Grid */}
            {filteredCenters.length > 0 ? (
                <div className="centers-grid stagger">
                    {filteredCenters.map(center => (
                        <div key={center.id} className="center-card card">
                            <div className="center-card-header">
                                <div className="center-avatar">
                                    <Building2 size={24} />
                                </div>
                                <div className="center-info">
                                    <h3 className="center-name">{center.name}</h3>
                                    <span className="badge badge-default">{getCategoryLabel(center.category)}</span>
                                </div>
                                <div className="center-actions">
                                    <button
                                        className="btn-icon btn-ghost sm"
                                        onClick={() => navigate(`/center/${center.id}`)}
                                        title="View Dashboard"
                                    >
                                        <BarChart3 size={16} />
                                    </button>
                                    <button
                                        className="btn-icon btn-ghost sm"
                                        onClick={() => setViewingCenter(center)}
                                        title="View Details"
                                    >
                                        <Eye size={16} />
                                    </button>
                                    <button
                                        className="btn-icon btn-ghost sm"
                                        onClick={() => handleOpenModal(center)}
                                        title="Edit"
                                    >
                                        <Edit2 size={16} />
                                    </button>
                                    <button
                                        className="btn-icon btn-ghost sm"
                                        onClick={() => handleDelete(center)}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>

                            <div className="center-details">
                                {center.address && (
                                    <div className="detail-row">
                                        <MapPin size={14} />
                                        <span>{center.address}, {center.city}</span>
                                    </div>
                                )}
                                {center.contactPerson && (
                                    <div className="detail-row">
                                        <User size={14} />
                                        <span>{center.contactPerson}</span>
                                    </div>
                                )}
                                {center.phone && (
                                    <div className="detail-row">
                                        <Phone size={14} />
                                        <span>{center.phone}</span>
                                    </div>
                                )}
                            </div>

                            <div className="center-stats">
                                <div className="center-stat">
                                    <div className="center-stat-value">{formatCurrency(center.totalExpense)}</div>
                                    <div className="center-stat-label">Total Expense</div>
                                </div>
                                <div className="center-stat">
                                    <div className="center-stat-value">{center.pendingBills}</div>
                                    <div className="center-stat-label">Pending Bills</div>
                                </div>
                                <div className="center-stat">
                                    <div className="center-stat-value">{center.vendorCount}</div>
                                    <div className="center-stat-label">Vendors</div>
                                </div>
                            </div>

                            <div className="center-footer">
                                <span className={`badge ${center.status === 'active' ? 'badge-success' : 'badge-default'}`}>
                                    {center.status === 'active' ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">
                            <Building2 size={40} />
                        </div>
                        <h3 className="empty-state-title">No centers found</h3>
                        <p className="empty-state-description">
                            {searchTerm
                                ? 'Try adjusting your search terms'
                                : 'Get started by adding your first center'
                            }
                        </p>
                        {!searchTerm && (
                            <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                                <Plus size={18} />
                                Add Center
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Add/Edit Modal */}
            <div className={`modal-overlay ${showModal ? 'open' : ''}`} onClick={handleCloseModal}>
                <div className="modal lg" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">
                            {editingCenter ? 'Edit Center' : 'Add New Center'}
                        </h2>
                        <button className="modal-close" onClick={handleCloseModal}>
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="modal-body">
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label required">Center Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Enter center name"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Category</label>
                                    <select
                                        className="form-select"
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    >
                                        {GOOGLE_CONFIG.CENTER_CATEGORIES.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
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

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">City</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                        placeholder="Enter city"
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">State</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.state}
                                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                        placeholder="Enter state"
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Contact Person</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.contactPerson}
                                        onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                                        placeholder="Enter contact person name"
                                    />
                                </div>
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
                            </div>

                            <div className="form-row">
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
                                <div className="form-group">
                                    <label className="form-label">Status</label>
                                    <select
                                        className="form-select"
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>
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
                                    editingCenter ? 'Update Center' : 'Add Center'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* View Modal */}
            {viewingCenter && (
                <div className="modal-overlay open" onClick={() => setViewingCenter(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{viewingCenter.name}</h2>
                            <button className="modal-close" onClick={() => setViewingCenter(null)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="detail-grid">
                                <div className="detail-item">
                                    <label>Category</label>
                                    <span>{getCategoryLabel(viewingCenter.category)}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Status</label>
                                    <span className={`badge ${viewingCenter.status === 'active' ? 'badge-success' : 'badge-default'}`}>
                                        {viewingCenter.status}
                                    </span>
                                </div>
                                <div className="detail-item">
                                    <label>Address</label>
                                    <span>{viewingCenter.address || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>City</label>
                                    <span>{viewingCenter.city || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Contact Person</label>
                                    <span>{viewingCenter.contactPerson || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Phone</label>
                                    <span>{viewingCenter.phone || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Email</label>
                                    <span>{viewingCenter.email || '-'}</span>
                                </div>
                                <div className="detail-item">
                                    <label>Total Expense</label>
                                    <span className="text-primary">{formatCurrency(viewingCenter.totalExpense)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        .centers-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          gap: 24px;
        }
        
        .center-card {
          display: flex;
          flex-direction: column;
          padding: 24px;
          background: linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%);
          border: 1px solid rgba(99, 102, 241, 0.2);
          border-radius: 16px;
          box-shadow: 0 4px 24px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.05);
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        
        .center-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #7c3aed, #a855f7, #ec4899);
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        
        .center-card:hover {
          transform: translateY(-4px);
          border-color: rgba(99, 102, 241, 0.4);
          box-shadow: 0 12px 40px rgba(124, 58, 237, 0.15), 0 4px 12px rgba(0,0,0,0.1);
        }
        
        .center-card:hover::before {
          opacity: 1;
        }
        
        .center-card-header {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          margin-bottom: 20px;
        }
        
        .center-avatar {
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%);
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
          box-shadow: 0 4px 15px rgba(124, 58, 237, 0.4);
        }
        
        .center-info {
          flex: 1;
        }
        
        .center-name {
          font-size: 1.15rem;
          font-weight: 700;
          margin-bottom: 6px;
          background: linear-gradient(135deg, #fff 0%, #e2e8f0 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        [data-theme="light"] .center-name {
          background: linear-gradient(135deg, #1e293b 0%, #475569 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .center-actions {
          display: flex;
          gap: 6px;
        }
        
        .center-actions button {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          transition: all 0.2s;
        }
        
        .center-actions button:hover {
          background: rgba(124, 58, 237, 0.2);
          border-color: rgba(124, 58, 237, 0.4);
        }
        
        .center-details {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 20px;
          padding-bottom: 20px;
          border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        
        [data-theme="light"] .center-details {
          border-bottom: 1px solid rgba(0,0,0,0.08);
        }
        
        .detail-row {
          display: flex;
          align-items: center;
          gap: 10px;
          color: rgba(255,255,255,0.7);
          font-size: 0.9rem;
        }
        
        [data-theme="light"] .detail-row {
          color: rgba(0,0,0,0.7);
        }
        
        .detail-row svg {
          color: rgba(124, 58, 237, 0.7);
          flex-shrink: 0;
        }
        
        .center-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }
        
        .center-stat {
          text-align: center;
          padding: 14px 8px;
          background: rgba(255,255,255,0.03);
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.05);
        }
        
        [data-theme="light"] .center-stat {
          background: rgba(0,0,0,0.03);
          border: 1px solid rgba(0,0,0,0.08);
        }
        
        .center-stat-value {
          font-size: 1.1rem;
          font-weight: 700;
          color: #a855f7;
        }
        
        .center-stat-label {
          font-size: 0.7rem;
          color: rgba(255,255,255,0.5);
          margin-top: 4px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        [data-theme="light"] .center-stat-label {
          color: rgba(0,0,0,0.5);
        }
        
        .center-footer {
          margin-top: auto;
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
        
        .detail-item label {
          font-size: 0.75rem;
          color: rgba(255,255,255,0.5);
          text-transform: uppercase;
        }
        
        [data-theme="light"] .detail-item label {
          color: rgba(0,0,0,0.5);
        }
        
        .detail-item span {
          color: rgba(255,255,255,0.9);
        }
        
        [data-theme="light"] .detail-item span {
          color: rgba(0,0,0,0.9);
        }
        
        .text-primary {
          color: #a855f7 !important;
          font-weight: 600;
        }
      `}</style>
        </div>
    );
};

export default Centers;
