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
    IndianRupee,
    Calendar,
    CheckCircle,
    Clock,
    GraduationCap,
    Wallet,
    FileText,
    CreditCard,
    Upload,
    Image,
    Eye,
    Download,
    MapPin,
    User,
    Briefcase
} from 'lucide-react';
import { staffApiSheets, salaryPaymentsApiSheets, centersApiSheets, paymentsApiSheets, driveApi } from '../services/sheetsService';
import { GOOGLE_CONFIG, formatCurrency, formatDate } from '../config/googleConfig';
import { useAuth } from '../App';
import { useToast } from '../components/common/Toast';
import { useConfirm } from '../components/common/ConfirmDialog';

const STAFF_TYPES = [
    { id: 'teacher', name: 'Teacher' },
    { id: 'maid', name: 'Maid / Helper' },
    { id: 'cook', name: 'Cook' },
    { id: 'driver', name: 'Driver' },
    { id: 'security', name: 'Security Guard' },
    { id: 'admin', name: 'Admin Staff' },
    { id: 'support', name: 'Support Staff' },
    { id: 'manager', name: 'Manager' },
    { id: 'other', name: 'Other' }
];

const Staff = () => {
    const [staff, setStaff] = useState([]);
    const [centers, setCenters] = useState([]);
    const [salaryPayments, setSalaryPayments] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCenter, setFilterCenter] = useState('');
    const [filterType, setFilterType] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [showPayModal, setShowPayModal] = useState(false);
    const [editingStaff, setEditingStaff] = useState(null);
    const [payingStaff, setPayingStaff] = useState(null);
    const [viewingStaff, setViewingStaff] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });
    const [activeTab, setActiveTab] = useState('personal');
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        name: '',
        fatherName: '',
        centerId: '',
        type: 'teacher',
        designation: '',
        phone: '',
        email: '',
        address: '',
        emergencyContact: '',
        emergencyContactName: '',
        aadharNumber: '',
        qualification: '',
        experience: '',
        salary: '',
        paymentDay: '1',
        panNumber: '',
        accountHolderName: '',
        bankName: '',
        accountNumber: '',
        ifscCode: '',
        joinDate: '',
        status: 'active',
        documents: [],
        resume: null,
        idProof: null,
        photo: null,
        aadharDoc: null,
        panCardDoc: null
    });
    const [paymentData, setPaymentData] = useState({
        paymentMode: 'bank_transfer',
        transactionRef: '',
        notes: '',
        bonus: '',
        deductions: ''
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
            const [staffData, centersData, salaryPaymentsData] = await Promise.all([
                staffApiSheets.getAll(),
                centersApiSheets.getAll(),
                salaryPaymentsApiSheets.getAll()
            ]);
            setStaff(staffData || []);
            setCenters(centersData || []);
            setSalaryPayments(salaryPaymentsData || []);
        } catch (error) {
            console.error('Error loading data:', error);
            toast.error('Failed to load data from Google Sheets');
        } finally {
            setLoading(false);
        }
    };

    const filteredStaff = staff.filter(s => {
        const matchesSearch = s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            s.designation?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCenter = !filterCenter || s.centerId === filterCenter;
        const matchesType = !filterType || s.type === filterType;
        return matchesSearch && matchesCenter && matchesType;
    });

    // Helper to check if salary is paid for a specific month
    const isPaidForMonth = (staffId, month = selectedMonth) => {
        return salaryPayments.some(p => p.staffId === staffId && p.month === month);
    };

    // Stats
    const stats = {
        total: staff.length,
        active: staff.filter(s => s.status === 'active').length,
        monthlyPayroll: staff.filter(s => s.status === 'active').reduce((sum, s) => sum + parseFloat(s.salary || 0), 0),
        paidThisMonth: salaryPayments.filter(p => p.month === selectedMonth).length,
        pendingThisMonth: staff.filter(s =>
            s.status === 'active' && !isPaidForMonth(s.id, selectedMonth)
        ).length
    };

    const resetForm = () => {
        setFormData({
            name: '',
            fatherName: '',
            centerId: centers[0]?.id || '',
            type: 'teacher',
            designation: '',
            phone: '',
            email: '',
            address: '',
            emergencyContact: '',
            emergencyContactName: '',
            aadharNumber: '',
            qualification: '',
            experience: '',
            salary: '',
            paymentDay: '1',
            panNumber: '',
            accountHolderName: '',
            bankName: '',
            accountNumber: '',
            ifscCode: '',
            joinDate: '',
            status: 'active',
            documents: [],
            resume: null,
            bankPassbook: null,
            photo: null,
            panDoc: null,
            aadharFront: null,
            aadharBack: null
        });
        setEditingStaff(null);
        setActiveTab('personal');
    };

    const handleOpenModal = (staffMember = null) => {
        if (staffMember) {
            setEditingStaff(staffMember);
            setActiveTab('personal');
            setFormData({
                name: staffMember.name || '',
                fatherName: staffMember.fatherName || '',
                centerId: staffMember.centerId || '',
                type: staffMember.type || 'teacher',
                designation: staffMember.designation || '',
                phone: staffMember.phone || '',
                email: staffMember.email || '',
                address: staffMember.address || '',
                emergencyContact: staffMember.emergencyContact || '',
                emergencyContactName: staffMember.emergencyContactName || '',
                aadharNumber: staffMember.aadharNumber || '',
                qualification: staffMember.qualification || '',
                experience: staffMember.experience || '',
                salary: staffMember.salary || '',
                paymentDay: staffMember.paymentDay || '1',
                panNumber: staffMember.panNumber || '',
                accountHolderName: staffMember.accountHolderName || '',
                bankName: staffMember.bankName || '',
                accountNumber: staffMember.accountNumber || '',
                ifscCode: staffMember.ifscCode || '',
                joinDate: staffMember.joinDate || '',
                status: staffMember.status || 'active',
                documents: staffMember.documents || [],
                resume: staffMember.resume || null,
                bankPassbook: staffMember.bankPassbook || staffMember.idProof || null,
                photo: staffMember.photo || null,
                panDoc: staffMember.panDoc || null,
                aadharFront: staffMember.aadharFront || staffMember.aadharDoc || null,
                aadharBack: staffMember.aadharBack || null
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
            if (!formData.name.trim()) {
                toast.warning('Please enter name');
                setSaving(false);
                return;
            }
            if (!formData.centerId) {
                toast.warning('Please select a center');
                setSaving(false);
                return;
            }
            if (!formData.salary || parseFloat(formData.salary) <= 0) {
                toast.warning('Please enter a valid salary');
                setSaving(false);
                return;
            }

            // Prepare data for Google Sheets (strip large document data)
            const sheetsData = {
                ...formData,
                documents: JSON.stringify(formData.documents?.map(d => ({ id: d.id, name: d.name, fileId: d.fileId, viewUrl: d.viewUrl })) || []),
                photoFileId: formData.photo?.fileId || '',
                resumeFileId: formData.resume?.fileId || '',
                aadharFileId: formData.aadharFront?.fileId || formData.aadharDoc?.fileId || '',
                panCardFileId: formData.panDoc?.fileId || formData.panCardDoc?.fileId || '',
            };
            delete sheetsData.photo;
            delete sheetsData.resume;
            delete sheetsData.idProof;
            delete sheetsData.aadharDoc;
            delete sheetsData.panCardDoc;
            delete sheetsData.panDoc;
            delete sheetsData.aadharFront;
            delete sheetsData.aadharBack;
            delete sheetsData.bankPassbook;

            if (editingStaff) {
                await staffApiSheets.update(editingStaff.id, sheetsData);
                toast.success('Staff updated successfully!');
            } else {
                await staffApiSheets.create(sheetsData);
                toast.success('Staff added successfully!');
            }

            await loadData();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving staff:', error);
            toast.error('Error saving staff. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (staffMember) => {
        const confirmed = await confirmDelete(staffMember.name);
        if (confirmed) {
            try {
                await staffApiSheets.delete(staffMember.id);
                await loadData();
                toast.success('Staff deleted successfully!');
            } catch (error) {
                console.error('Error deleting staff:', error);
                toast.error('Failed to delete staff');
            }
        }
    };

    const handlePaySalary = (staffMember) => {
        setPayingStaff(staffMember);
        setPaymentData({
            paymentMode: 'bank_transfer',
            transactionRef: '',
            notes: '',
            bonus: '',
            deductions: '',
            paidBy: 'company_fund'
        });
        setShowPayModal(true);
    };

    const handlePaySubmit = async (e) => {
        e.preventDefault();

        const baseSalary = parseFloat(payingStaff.salary) || 0;
        const bonus = parseFloat(paymentData.bonus) || 0;
        const deductions = parseFloat(paymentData.deductions) || 0;
        const netAmount = baseSalary + bonus - deductions;

        try {
            // Create salary payment record
            const paidByLabel = paymentData.paidBy === 'company_fund' ? 'Company Fund' : user?.name;

            await salaryPaymentsApiSheets.create({
                staffId: payingStaff.id,
                staffName: payingStaff.name,
                centerId: payingStaff.centerId,
                month: selectedMonth,
                baseSalary: baseSalary,
                bonus: bonus,
                deductions: deductions,
                netAmount: netAmount,
                paymentMode: paymentData.paymentMode,
                transactionRef: paymentData.transactionRef,
                paidBy: paidByLabel,
                paidByType: paymentData.paidBy,
                paidDate: new Date().toISOString(),
                notes: paymentData.notes
            });

            // Also create a general payment record
            await paymentsApiSheets.create({
                centerId: payingStaff.centerId,
                amount: netAmount,
                paymentMode: paymentData.paymentMode,
                transactionRef: paymentData.transactionRef,
                paidBy: paidByLabel,
                paidByType: paymentData.paidBy,
                paidDate: new Date().toISOString(),
                notes: `Salary - ${payingStaff.name} - ${selectedMonth}`
            });

            toast.success('Salary paid successfully!');
            await loadData();
            setShowPayModal(false);
            setPayingStaff(null);
        } catch (error) {
            console.error('Error processing salary payment:', error);
            toast.error('Failed to process salary payment');
        }
    };

    const getCenterName = (id) => centers.find(c => c.id === id)?.name || 'Unknown';
    const getTypeName = (id) => STAFF_TYPES.find(t => t.id === id)?.name || id;

    // Export staff data
    const handleExportStaff = () => {
        const exportData = staff.map(s => ({
            'Name': s.name,
            'Father Name': s.fatherName || '',
            'Type': getTypeName(s.type),
            'Designation': s.designation || '',
            'Center': getCenterName(s.centerId),
            'Phone': s.phone || '',
            'Email': s.email || '',
            'Address': s.address || '',
            'Aadhar': s.aadharNumber || '',
            'PAN': s.panNumber || '',
            'Qualification': s.qualification || '',
            'Experience': s.experience || '',
            'Monthly Salary': s.salary,
            'Join Date': s.joinDate || '',
            'Status': s.status,
            'Bank Name': s.bankName || '',
            'Account No': s.accountNumber || '',
            'IFSC': s.ifscCode || '',
            'Emergency Contact': s.emergencyContactName || '',
            'Emergency Phone': s.emergencyContact || ''
        }));

        // Create CSV
        const headers = Object.keys(exportData[0] || {});
        const csvContent = [
            headers.join(','),
            ...exportData.map(row => headers.map(h => `"${row[h] || ''}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `staff_data_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Staff data exported successfully!');
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Staff & Teachers</h1>
                    <p className="page-subtitle">Manage all staff, teachers and their salaries</p>
                </div>
                <div className="flex gap-2">
                    <button className="btn btn-secondary" onClick={handleExportStaff}>
                        <Download size={18} />
                        Export
                    </button>
                    <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                        <Plus size={18} />
                        Add Staff
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="stats-grid mb-6">
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <Users size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Total Staff</div>
                        <div className="stat-value">{stats.total}</div>
                        <div className="stat-change positive">{stats.active} Active</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">
                        <IndianRupee size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Monthly Payroll</div>
                        <div className="stat-value">{formatCurrency(stats.monthlyPayroll)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue">
                        <CheckCircle size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Paid This Month</div>
                        <div className="stat-value">{stats.paidThisMonth}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange">
                        <Clock size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Pending</div>
                        <div className="stat-value">{stats.pendingThisMonth}</div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 200 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search staff..."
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
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                    >
                        <option value="">All Types</option>
                        {STAFF_TYPES.map(type => (
                            <option key={type.id} value={type.id}>{type.name}</option>
                        ))}
                    </select>
                    <div className="month-selector">
                        <Calendar size={16} />
                        <input
                            type="month"
                            className="form-input"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            style={{ width: 160 }}
                        />
                    </div>
                </div>
            </div>

            {/* Staff Grid */}
            {filteredStaff.length > 0 ? (
                <div className="staff-grid stagger">
                    {filteredStaff.map(s => {
                        const paid = isPaidForMonth(s.id);
                        return (
                            <div key={s.id} className={`card staff-card ${s.status !== 'active' ? 'inactive' : ''}`}>
                                <div className="staff-header">
                                    <div className="staff-avatar">
                                        {s.type === 'teacher' ? <GraduationCap size={20} /> : <Users size={20} />}
                                    </div>
                                    <div className="staff-info">
                                        <h3>{s.name}</h3>
                                        <div className="staff-meta">
                                            <span className="badge badge-primary">{getTypeName(s.type)}</span>
                                            <span className="badge badge-default">{getCenterName(s.centerId)}</span>
                                        </div>
                                        {s.designation && (
                                            <div className="staff-designation">{s.designation}</div>
                                        )}
                                    </div>
                                    <div className="staff-actions">
                                        <button className="btn-icon btn-ghost sm" onClick={() => setViewingStaff(s)} title="View Details">
                                            <Eye size={16} />
                                        </button>
                                        <button className="btn-icon btn-ghost sm" onClick={() => handleOpenModal(s)} title="Edit">
                                            <Edit2 size={16} />
                                        </button>
                                        <button className="btn-icon btn-ghost sm" onClick={() => handleDelete(s)} title="Delete">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div className="staff-details">
                                    {s.phone && (
                                        <div className="detail-row">
                                            <Phone size={14} />
                                            <span>{s.phone}</span>
                                        </div>
                                    )}
                                    {s.email && (
                                        <div className="detail-row">
                                            <Mail size={14} />
                                            <span>{s.email}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="staff-salary">
                                    <div className="salary-info">
                                        <div className="salary-label">Monthly Salary</div>
                                        <div className="salary-value">{formatCurrency(s.salary || 0)}</div>
                                    </div>

                                    {s.status === 'active' && (
                                        <div className="salary-status">
                                            {paid ? (
                                                <span className="badge badge-success">
                                                    <CheckCircle size={12} /> Paid
                                                </span>
                                            ) : (
                                                <button
                                                    className="btn btn-sm btn-primary"
                                                    onClick={() => handlePaySalary(s)}
                                                >
                                                    <Wallet size={14} /> Pay Salary
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {s.status !== 'active' && (
                                    <div className="staff-inactive-badge">
                                        <span className="badge badge-danger">Inactive</span>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon"><Users size={40} /></div>
                        <h3 className="empty-state-title">No staff found</h3>
                        <p className="empty-state-description">Add teachers and staff to manage their salaries</p>
                        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                            <Plus size={18} /> Add Staff
                        </button>
                    </div>
                </div>
            )}

            {/* Add/Edit Staff Modal */}
            <div className={`modal-overlay ${showModal ? 'open' : ''}`} onClick={handleCloseModal}>
                <div className="modal lg" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">{editingStaff ? 'Edit Staff' : 'Add New Staff'}</h2>
                        <button className="modal-close" onClick={handleCloseModal}><X size={20} /></button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="modal-body">
                            <div className="modal-tabs">
                                <button type="button" onClick={() => setActiveTab('personal')} className={`modal-tab ${activeTab === 'personal' ? 'active' : ''}`}>Personal Details</button>
                                <button type="button" onClick={() => setActiveTab('bank')} className={`modal-tab ${activeTab === 'bank' ? 'active' : ''}`}>Bank Details</button>
                                <button type="button" onClick={() => setActiveTab('docs')} className={`modal-tab ${activeTab === 'docs' ? 'active' : ''}`}>Documents</button>
                            </div>

                            {activeTab === 'personal' && (
                                <div className="tab-content">
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label required">Name</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                placeholder="Enter full name"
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
                                                {centers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Staff Type</label>
                                            <select
                                                className="form-select"
                                                value={formData.type}
                                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                            >
                                                {STAFF_TYPES.map(type => (
                                                    <option key={type.id} value={type.id}>{type.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Designation</label>
                                            <input
                                                type="text"
                                                className="form-input"
                                                value={formData.designation}
                                                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                                                placeholder="e.g., Senior Teacher, Accountant"
                                            />
                                        </div>
                                    </div>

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

                                    {/* Personal Details Section */}
                                    <div className="form-section">
                                        <h4 className="form-section-title">Personal Details</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Father's Name</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.fatherName}
                                                    onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                                                    placeholder="Enter father's name"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Aadhar Number</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.aadharNumber}
                                                    onChange={(e) => setFormData({ ...formData, aadharNumber: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                                                    placeholder="12-digit Aadhar"
                                                    maxLength={12}
                                                />
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Address</label>
                                            <textarea
                                                className="form-textarea"
                                                value={formData.address}
                                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                                placeholder="Enter full address"
                                                rows={2}
                                            />
                                        </div>

                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Qualification</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.qualification}
                                                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                                                    placeholder="e.g., B.Ed, M.A., 10th Pass"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Experience</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.experience}
                                                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                                                    placeholder="e.g., 5 years"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Emergency Contact Section */}
                                    <div className="form-section">
                                        <h4 className="form-section-title">Emergency Contact</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Contact Name</label>
                                                <input
                                                    type="text"
                                                    className="form-input"
                                                    value={formData.emergencyContactName}
                                                    onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                                                    placeholder="e.g., Spouse, Parent"
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Contact Number</label>
                                                <input
                                                    type="tel"
                                                    className="form-input"
                                                    value={formData.emergencyContact}
                                                    onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                                                    placeholder="Emergency phone"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label required">Monthly Salary (₹)</label>
                                            <input
                                                type="number"
                                                className="form-input"
                                                value={formData.salary}
                                                onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                                                placeholder="Enter monthly salary"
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

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label className="form-label">Join Date</label>
                                            <input
                                                type="date"
                                                className="form-input"
                                                value={formData.joinDate}
                                                onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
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

                                    {/* Bank Details Section */}
                                </div>
                            )}

                            {activeTab === 'bank' && (
                                <div className="tab-content">
                                    <div className="form-section">
                                        <h4 className="form-section-title">Bank Details (For Salary)</h4>
                                        <div className="form-row">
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
                                        </div>
                                        <div className="form-row">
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
                                                style={{ maxWidth: '200px' }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Documents Upload Section */}

                            {activeTab === 'docs' && (
                                <div className="tab-content">
                                    <div className="form-section">
                                        <h4 className="form-section-title"><FileText size={16} /> Documents Upload</h4>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">Photo</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, photo: reader.result });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    {formData.photo && (
                                                        <div className="file-preview">
                                                            <img src={formData.photo} alt="Photo" style={{ width: 50, height: 50, borderRadius: 8, objectFit: 'cover' }} />
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, photo: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="form-group">
                                                <label className="form-label">Resume</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept=".pdf,.doc,.docx"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, resume: { name: file.name, data: reader.result } });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    {formData.resume && (
                                                        <div className="file-preview">
                                                            <FileText size={20} />
                                                            <span>{formData.resume.name || 'Resume'}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, resume: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="form-group mb-4">
                                            <label className="form-label">Aadhar Card</label>
                                            <div className="flex gap-4">
                                                <div className="file-upload-wrapper" style={{ flex: 1 }}>
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, aadharFront: { name: file.name, data: reader.result, type: file.type } });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    <div className="text-xs text-muted mb-1">Front Side</div>
                                                    {formData.aadharFront && (
                                                        <div className="file-preview">
                                                            <FileText size={20} />
                                                            <span className="text-xs">{formData.aadharFront.name}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, aadharFront: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="file-upload-wrapper" style={{ flex: 1 }}>
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, aadharBack: { name: file.name, data: reader.result, type: file.type } });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    <div className="text-xs text-muted mb-1">Back Side</div>
                                                    {formData.aadharBack && (
                                                        <div className="file-preview">
                                                            <FileText size={20} />
                                                            <span className="text-xs">{formData.aadharBack.name}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, aadharBack: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="form-row">
                                            <div className="form-group">
                                                <label className="form-label">PAN Card</label>
                                                <div className="file-upload-wrapper">
                                                    <input
                                                        type="file"
                                                        accept="image/*,.pdf"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                const reader = new FileReader();
                                                                reader.onloadend = () => {
                                                                    setFormData({ ...formData, panDoc: { name: file.name, data: reader.result, type: file.type } });
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                        className="form-input"
                                                    />
                                                    {formData.panDoc && (
                                                        <div className="file-preview">
                                                            <FileText size={20} />
                                                            <span>{formData.panDoc.name || 'PAN Card'}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, panDoc: null })}>
                                                                <X size={14} />
                                                            </button>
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
                                                    {formData.bankPassbook && (
                                                        <div className="file-preview">
                                                            <FileText size={20} />
                                                            <span>{formData.bankPassbook.name || 'Bank Doc'}</span>
                                                            <button type="button" className="btn-icon sm" onClick={() => setFormData({ ...formData, bankPassbook: null })}>
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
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
                                    editingStaff ? 'Update Staff' : 'Add Staff'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Pay Salary Modal */}
            <div className={`modal-overlay ${showPayModal ? 'open' : ''}`} onClick={() => setShowPayModal(false)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">Pay Salary</h2>
                        <button className="modal-close" onClick={() => setShowPayModal(false)}><X size={20} /></button>
                    </div>

                    <form onSubmit={handlePaySubmit}>
                        <div className="modal-body">
                            {payingStaff && (
                                <div className="pay-summary">
                                    <div className="pay-staff-name">{payingStaff.name}</div>
                                    <div className="pay-month">{selectedMonth}</div>
                                    <div className="pay-amount">{formatCurrency(payingStaff.salary)}</div>
                                </div>
                            )}

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Bonus (₹)</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={paymentData.bonus}
                                        onChange={(e) => setPaymentData({ ...paymentData, bonus: e.target.value })}
                                        placeholder="0"
                                        min="0"
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Deductions (₹)</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={paymentData.deductions}
                                        onChange={(e) => setPaymentData({ ...paymentData, deductions: e.target.value })}
                                        placeholder="0"
                                        min="0"
                                    />
                                </div>
                            </div>

                            {payingStaff && (
                                <div className="net-amount-display">
                                    <span>Net Amount:</span>
                                    <span className="net-value">
                                        {formatCurrency(
                                            (parseFloat(payingStaff.salary) || 0) +
                                            (parseFloat(paymentData.bonus) || 0) -
                                            (parseFloat(paymentData.deductions) || 0)
                                        )}
                                    </span>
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

                            <div className="form-group">
                                <label className="form-label">Notes</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={paymentData.notes}
                                    onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                                    placeholder="Any notes..."
                                />
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Paid By</label>
                                <select
                                    className="form-select"
                                    value={paymentData.paidBy}
                                    onChange={(e) => setPaymentData({ ...paymentData, paidBy: e.target.value })}
                                >
                                    <option value="company_fund">Company Fund</option>
                                    <option value="user">{user?.name} (Personal/External)</option>
                                </select>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary">
                                <CheckCircle size={18} /> Pay Salary
                            </button>
                        </div>
                    </form>
                </div>
            </div >

            <style>{`
        .staff-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          gap: 20px;
        }
        
        .staff-card {
          display: flex;
          flex-direction: column;
          position: relative;
        }
        
        .staff-card.inactive {
          opacity: 0.7;
        }
        
        .staff-header {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
        }
        
        .staff-avatar {
          width: 48px;
          height: 48px;
          background: var(--accent-gradient);
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
        }
        
        .staff-info {
          flex: 1;
        }
        
        .staff-info h3 {
          font-size: 1rem;
          margin-bottom: 6px;
        }
        
        .staff-meta {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }
        
        .staff-designation {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-top: 4px;
        }
        
        .staff-actions {
          display: flex;
          gap: 4px;
        }
        
        .staff-details {
          display: flex;
          flex-direction: column;
          gap: 6px;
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
        
        .staff-salary {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: var(--bg-tertiary);
          padding: 16px;
          border-radius: var(--radius-md);
          margin-top: auto;
        }
        
        .salary-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }
        
        .salary-value {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--success);
        }
        
        .staff-inactive-badge {
          position: absolute;
          top: 16px;
          right: 16px;
        }
        
        .month-selector {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-muted);
        }
        
        .pay-summary {
          background: var(--bg-tertiary);
          padding: 24px;
          border-radius: var(--radius-md);
          text-align: center;
          margin-bottom: 24px;
        }
        
        .pay-staff-name {
          font-size: 1.1rem;
          font-weight: 600;
          margin-bottom: 4px;
        }
        
        .pay-month {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 12px;
        }
        
        .pay-amount {
          font-size: 2rem;
          font-weight: 700;
          color: var(--accent-primary);
        }
        
        .net-amount-display {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: var(--success-bg);
          border-radius: var(--radius-md);
          margin-bottom: 20px;
        }
        
        .net-value {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--success);
        }
        
        .payment-modes {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
          gap: 10px;
        }
        
        .payment-mode-option {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px;
          background: var(--bg-tertiary);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-sm);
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
        
        .detail-modal-section {
          margin-bottom: 20px;
          padding: 16px;
          background: var(--bg-secondary);
          border-radius: 12px;
          border: 1px solid var(--border-color);
        }
        
        .detail-modal-section h4 {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--primary);
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .detail-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }
        
        @media (max-width: 640px) {
          .detail-grid {
            grid-template-columns: 1fr;
          }
        }
        
        .detail-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        
        .detail-item label {
          font-size: 0.7rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        
        .detail-item span {
          font-size: 0.9rem;
          color: var(--text-primary);
          font-weight: 500;
        }
        
        .salary-history {
          margin-top: 12px;
        }
        
        .salary-history-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px;
          background: var(--bg-tertiary);
          border-radius: 8px;
          margin-bottom: 8px;
        }
        
        .salary-history-item .amount {
          color: var(--success);
          font-weight: 600;
        }
      `}</style>

            {/* Staff Detail View Modal */}
            {
                viewingStaff && (
                    <div className="modal-overlay open" onClick={() => setViewingStaff(null)}>
                        <div className="modal lg" onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <h2 className="modal-title">Staff Details</h2>
                                <button className="modal-close" onClick={() => setViewingStaff(null)}><X size={20} /></button>
                            </div>
                            <div className="modal-body">
                                {/* Header */}
                                <div className="staff-header" style={{ marginBottom: 20 }}>
                                    <div className="staff-avatar" style={{ width: 60, height: 60 }}>
                                        {viewingStaff.type === 'teacher' ? <GraduationCap size={28} /> : <Users size={28} />}
                                    </div>
                                    <div className="staff-info">
                                        <h3 style={{ fontSize: '1.25rem' }}>{viewingStaff.name}</h3>
                                        <div className="staff-meta">
                                            <span className="badge badge-primary">{getTypeName(viewingStaff.type)}</span>
                                            <span className="badge badge-default">{getCenterName(viewingStaff.centerId)}</span>
                                            <span className={`badge ${viewingStaff.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                                                {viewingStaff.status}
                                            </span>
                                        </div>
                                        {viewingStaff.designation && <div className="staff-designation">{viewingStaff.designation}</div>}
                                    </div>
                                </div>

                                {/* Personal Details */}
                                <div className="detail-modal-section">
                                    <h4><User size={16} /> Personal Information</h4>
                                    <div className="detail-grid">
                                        <div className="detail-item">
                                            <label>Father's Name</label>
                                            <span>{viewingStaff.fatherName || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Aadhar Number</label>
                                            <span>{viewingStaff.aadharNumber || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Qualification</label>
                                            <span>{viewingStaff.qualification || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Experience</label>
                                            <span>{viewingStaff.experience || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Join Date</label>
                                            <span>{viewingStaff.joinDate ? formatDate(viewingStaff.joinDate) : '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>PAN Number</label>
                                            <span>{viewingStaff.panNumber || '-'}</span>
                                        </div>
                                    </div>
                                    {viewingStaff.address && (
                                        <div className="detail-item" style={{ marginTop: 12 }}>
                                            <label>Address</label>
                                            <span>{viewingStaff.address}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Contact Details */}
                                <div className="detail-modal-section">
                                    <h4><Phone size={16} /> Contact Information</h4>
                                    <div className="detail-grid">
                                        <div className="detail-item">
                                            <label>Phone</label>
                                            <span>{viewingStaff.phone || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Email</label>
                                            <span>{viewingStaff.email || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Emergency Contact</label>
                                            <span>{viewingStaff.emergencyContactName || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Emergency Phone</label>
                                            <span>{viewingStaff.emergencyContact || '-'}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Salary & Bank Details */}
                                <div className="detail-modal-section">
                                    <h4><IndianRupee size={16} /> Salary & Bank Details</h4>
                                    <div className="detail-grid">
                                        <div className="detail-item">
                                            <label>Monthly Salary</label>
                                            <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{formatCurrency(viewingStaff.salary)}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Payment Day</label>
                                            <span>{viewingStaff.paymentDay} of every month</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Bank Name</label>
                                            <span>{viewingStaff.bankName || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Account Number</label>
                                            <span>{viewingStaff.accountNumber || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>IFSC Code</label>
                                            <span>{viewingStaff.ifscCode || '-'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <label>Account Holder</label>
                                            <span>{viewingStaff.accountHolderName || '-'}</span>
                                        </div>
                                    </div>

                                    {/* Recent Payments */}
                                    <div className="salary-history">
                                        <h4 style={{ marginTop: 16 }}><Wallet size={16} /> Recent Payments</h4>
                                        {salaryPayments.filter(p => p.staffId === viewingStaff.id).slice(0, 3).map(payment => (
                                            <div key={payment.id} className="salary-history-item">
                                                <div>
                                                    <div style={{ fontWeight: 500 }}>{payment.month}</div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(payment.paidDate)}</div>
                                                </div>
                                                <div className="amount">{formatCurrency(payment.netAmount)}</div>
                                            </div>
                                        ))}
                                        {salaryPayments.filter(p => p.staffId === viewingStaff.id).length === 0 && (
                                            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>No payments yet</div>
                                        )}
                                    </div>
                                </div>

                                {/* Documents Section */}
                                <div className="detail-modal-section">
                                    <h4><FileText size={16} /> Documents</h4>
                                    <div className="documents-grid">
                                        {/* Photo */}
                                        <div className="document-item">
                                            <div className="document-label">Photo</div>
                                            {viewingStaff.photo ? (
                                                <div className="document-preview">
                                                    <img src={viewingStaff.photo} alt="Staff Photo" style={{ width: 80, height: 80, borderRadius: 8, objectFit: 'cover' }} />
                                                    <a href={viewingStaff.photo} download="photo.jpg" className="btn btn-sm">
                                                        <Download size={14} /> Download
                                                    </a>
                                                </div>
                                            ) : (
                                                <span className="no-document">Not uploaded</span>
                                            )}
                                        </div>

                                        {/* Resume */}
                                        <div className="document-item">
                                            <div className="document-label">Resume</div>
                                            {viewingStaff.resume ? (
                                                <div className="document-preview">
                                                    <FileText size={24} />
                                                    <span>{viewingStaff.resume.name || 'Resume'}</span>
                                                    <a href={viewingStaff.resume.data} download={viewingStaff.resume.name || 'resume.pdf'} className="btn btn-sm">
                                                        <Download size={14} /> Download
                                                    </a>
                                                </div>
                                            ) : (
                                                <span className="no-document">Not uploaded</span>
                                            )}
                                        </div>

                                        {/* Aadhar Card */}
                                        <div className="document-item">
                                            <div className="document-label">Aadhar Card</div>
                                            {viewingStaff.aadharDoc ? (
                                                <div className="document-preview">
                                                    {viewingStaff.aadharDoc.type?.includes('image') ? (
                                                        <img src={viewingStaff.aadharDoc.data} alt="Aadhar" style={{ width: 80, height: 50, borderRadius: 4, objectFit: 'cover' }} />
                                                    ) : (
                                                        <FileText size={24} />
                                                    )}
                                                    <span>{viewingStaff.aadharDoc.name || 'Aadhar Card'}</span>
                                                    <a href={viewingStaff.aadharDoc.data} download={viewingStaff.aadharDoc.name || 'aadhar.pdf'} className="btn btn-sm">
                                                        <Download size={14} /> Download
                                                    </a>
                                                </div>
                                            ) : (
                                                <span className="no-document">Not uploaded</span>
                                            )}
                                        </div>

                                        {/* ID Proof */}
                                        <div className="document-item">
                                            <div className="document-label">ID Proof</div>
                                            {viewingStaff.idProof ? (
                                                <div className="document-preview">
                                                    {viewingStaff.idProof.type?.includes('image') ? (
                                                        <img src={viewingStaff.idProof.data} alt="ID" style={{ width: 80, height: 50, borderRadius: 4, objectFit: 'cover' }} />
                                                    ) : (
                                                        <FileText size={24} />
                                                    )}
                                                    <span>{viewingStaff.idProof.name || 'ID Proof'}</span>
                                                    <a href={viewingStaff.idProof.data} download={viewingStaff.idProof.name || 'id-proof.pdf'} className="btn btn-sm">
                                                        <Download size={14} /> Download
                                                    </a>
                                                </div>
                                            ) : (
                                                <span className="no-document">Not uploaded</span>
                                            )}
                                        </div>

                                        {/* PAN Card */}
                                        <div className="document-item">
                                            <div className="document-label">PAN Card</div>
                                            {(viewingStaff.panDoc || viewingStaff.panCardDoc) ? (
                                                <div className="document-preview">
                                                    {(viewingStaff.panDoc || viewingStaff.panCardDoc)?.type?.includes('image') ? (
                                                        <img src={(viewingStaff.panDoc || viewingStaff.panCardDoc).data} alt="PAN Card" style={{ width: 80, height: 50, borderRadius: 4, objectFit: 'cover' }} />
                                                    ) : (
                                                        <FileText size={24} />
                                                    )}
                                                    <span>{(viewingStaff.panDoc || viewingStaff.panCardDoc).name || 'PAN Card'}</span>
                                                    <a href={(viewingStaff.panDoc || viewingStaff.panCardDoc).data} download={(viewingStaff.panDoc || viewingStaff.panCardDoc).name || 'pan-card.pdf'} className="btn btn-sm">
                                                        <Download size={14} /> Download
                                                    </a>
                                                </div>
                                            ) : (
                                                <span className="no-document">Not uploaded</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setViewingStaff(null)}>Close</button>
                                <button className="btn btn-primary" onClick={() => { setViewingStaff(null); handleOpenModal(viewingStaff); }}>
                                    <Edit2 size={16} />
                                    Edit
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default Staff;
