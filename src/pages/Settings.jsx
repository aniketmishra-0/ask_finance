import { useState, useEffect } from 'react';
import {
    Settings as SettingsIcon,
    Save,
    User,
    Plus,
    Edit2,
    Trash2,
    X,
    Shield,
    FolderOpen,
    ExternalLink,
    Database
} from 'lucide-react';
import { settingsApi, membersApi } from '../services/dataService';
import { GOOGLE_CONFIG } from '../config/googleConfig';
import { useAuth } from '../App';

const Settings = () => {
    const [settings, setSettings] = useState({});
    const [members, setMembers] = useState([]);
    const [showMemberModal, setShowMemberModal] = useState(false);
    const [editingMember, setEditingMember] = useState(null);
    const [saving, setSaving] = useState(false);
    const [memberForm, setMemberForm] = useState({
        name: '',
        email: '',
        password: '',
        role: 'viewer',
        assignedCenters: []
    });
    const [saveMessage, setSaveMessage] = useState('');

    const { user } = useAuth();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        setSettings(settingsApi.get());
        setMembers(membersApi.getAll());
    };

    const handleSettingsChange = (key, value) => {
        const updated = { ...settings, [key]: value };
        setSettings(updated);
    };

    const handleSaveSettings = () => {
        settingsApi.update(settings, user);
        setSaveMessage('Settings saved successfully!');
        setTimeout(() => setSaveMessage(''), 3000);
    };

    const handleOpenMemberModal = (member = null) => {
        if (member) {
            setEditingMember(member);
            setMemberForm({
                name: member.name || '',
                email: member.email || '',
                password: '',
                role: member.role || 'viewer',
                assignedCenters: member.assignedCenters || []
            });
        } else {
            setEditingMember(null);
            setMemberForm({
                name: '',
                email: '',
                password: '',
                role: 'viewer',
                assignedCenters: []
            });
        }
        setShowMemberModal(true);
    };

    const handleMemberSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            if (!memberForm.name.trim()) {
                alert('Please enter name');
                setSaving(false);
                return;
            }
            if (!memberForm.email.trim()) {
                alert('Please enter email');
                setSaving(false);
                return;
            }
            if (!editingMember && !memberForm.password) {
                alert('Please enter password');
                setSaving(false);
                return;
            }

            if (editingMember) {
                const updates = { ...memberForm };
                if (!updates.password) delete updates.password;
                membersApi.update(editingMember.id, updates, user);
            } else {
                membersApi.create(memberForm, user);
            }

            loadData();
            setShowMemberModal(false);
        } catch (error) {
            console.error('Error saving member:', error);
            alert('Error saving member. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteMember = (id) => {
        if (window.confirm('Are you sure you want to delete this member?')) {
            membersApi.delete(id, user);
            loadData();
        }
    };

    const getRoleBadgeClass = (role) => {
        switch (role) {
            case 'admin': return 'badge-danger';
            case 'manager': return 'badge-warning';
            default: return 'badge-info';
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Settings</h1>
                    <p className="page-subtitle">Configure your finance dashboard</p>
                </div>
            </div>

            <div className="settings-grid">
                {/* General Settings */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">
                            <SettingsIcon size={20} />
                            General Settings
                        </h3>
                    </div>

                    <div className="settings-form">
                        <div className="form-group">
                            <label className="form-label">Company Name</label>
                            <input
                                type="text"
                                className="form-input"
                                value={settings.companyName || ''}
                                onChange={(e) => handleSettingsChange('companyName', e.target.value)}
                                placeholder="Your Company Name"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Default Currency</label>
                            <select
                                className="form-select"
                                value={settings.currency || 'INR'}
                                onChange={(e) => handleSettingsChange('currency', e.target.value)}
                            >
                                <option value="INR">Indian Rupee (₹)</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Language</label>
                            <select
                                className="form-select"
                                value={settings.language || 'en'}
                                onChange={(e) => handleSettingsChange('language', e.target.value)}
                            >
                                <option value="en">English</option>
                            </select>
                        </div>

                        <button className="btn btn-primary" onClick={handleSaveSettings}>
                            <Save size={18} />
                            Save Settings
                        </button>

                        {saveMessage && (
                            <div className="save-message">{saveMessage}</div>
                        )}
                    </div>
                </div>

                {/* Google Drive Integration */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">
                            <Database size={20} />
                            Google Drive Integration
                        </h3>
                    </div>

                    <div className="integration-info">
                        <div className="integration-item">
                            <span className="label">Master Folder ID:</span>
                            <code>{GOOGLE_CONFIG.MASTER_FOLDER_ID}</code>
                        </div>

                        <a
                            href={`https://drive.google.com/drive/folders/${GOOGLE_CONFIG.MASTER_FOLDER_ID}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary w-full"
                        >
                            <FolderOpen size={18} />
                            Open Master Folder in Drive
                            <ExternalLink size={14} />
                        </a>

                        <div className="integration-note">
                            <p>All your data is stored locally in your browser and can be synced to Google Sheets.</p>
                            <p>Documents are stored in your Google Drive.</p>
                        </div>
                    </div>
                </div>

                {/* Team Members */}
                <div className="card full-width">
                    <div className="card-header">
                        <div>
                            <h3 className="card-title">
                                <Shield size={20} />
                                Team Members
                            </h3>
                            <p className="card-subtitle">Manage who can access the dashboard</p>
                        </div>
                        <button className="btn btn-primary" onClick={() => handleOpenMemberModal()}>
                            <Plus size={18} />
                            Add Member
                        </button>
                    </div>

                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Last Login</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {members.map(member => (
                                    <tr key={member.id}>
                                        <td>
                                            <div className="flex gap-3" style={{ alignItems: 'center' }}>
                                                <div className="member-avatar">
                                                    {member.name?.charAt(0) || 'U'}
                                                </div>
                                                <span>{member.name}</span>
                                            </div>
                                        </td>
                                        <td>{member.email}</td>
                                        <td>
                                            <span className={`badge ${getRoleBadgeClass(member.role)}`}>
                                                {member.role}
                                            </span>
                                        </td>
                                        <td className="text-muted">
                                            {member.lastLogin ? new Date(member.lastLogin).toLocaleDateString() : 'Never'}
                                        </td>
                                        <td>
                                            <div className="table-actions">
                                                <button
                                                    className="btn-icon btn-ghost sm"
                                                    onClick={() => handleOpenMemberModal(member)}
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                {member.id !== user?.id && (
                                                    <button
                                                        className="btn-icon btn-ghost sm"
                                                        onClick={() => handleDeleteMember(member.id)}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Role Permissions */}
                <div className="card full-width">
                    <div className="card-header">
                        <h3 className="card-title">Role Permissions</h3>
                    </div>

                    <div className="permissions-grid">
                        {GOOGLE_CONFIG.USER_ROLES.map(role => (
                            <div key={role.id} className="permission-card">
                                <h4>{role.name}</h4>
                                <ul>
                                    {role.id === 'admin' && (
                                        <>
                                            <li>✓ Full access to all features</li>
                                            <li>✓ Manage team members</li>
                                            <li>✓ Delete any record</li>
                                            <li>✓ View audit logs</li>
                                            <li>✓ System settings</li>
                                        </>
                                    )}
                                    {role.id === 'manager' && (
                                        <>
                                            <li>✓ Create, edit records</li>
                                            <li>✓ View all centers</li>
                                            <li>✓ Pay bills</li>
                                            <li>✗ Cannot delete others' records</li>
                                            <li>✗ Cannot manage members</li>
                                        </>
                                    )}
                                    {role.id === 'viewer' && (
                                        <>
                                            <li>✓ View all data</li>
                                            <li>✓ Download reports</li>
                                            <li>✗ Cannot create/edit</li>
                                            <li>✗ Cannot delete</li>
                                            <li>✗ Read-only access</li>
                                        </>
                                    )}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Member Modal */}
            <div className={`modal-overlay ${showMemberModal ? 'open' : ''}`} onClick={() => setShowMemberModal(false)}>
                <div className="modal" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2 className="modal-title">
                            {editingMember ? 'Edit Member' : 'Add New Member'}
                        </h2>
                        <button className="modal-close" onClick={() => setShowMemberModal(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleMemberSubmit}>
                        <div className="modal-body">
                            <div className="form-group">
                                <label className="form-label required">Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={memberForm.name}
                                    onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                                    placeholder="Enter name"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label required">Email</label>
                                <input
                                    type="email"
                                    className="form-input"
                                    value={memberForm.email}
                                    onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                                    placeholder="Enter email"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">{editingMember ? 'New Password (leave blank to keep current)' : 'Password'}</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    value={memberForm.password}
                                    onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                                    placeholder="Enter password"
                                    required={!editingMember}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Role</label>
                                <select
                                    className="form-select"
                                    value={memberForm.role}
                                    onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}
                                >
                                    {GOOGLE_CONFIG.USER_ROLES.map(role => (
                                        <option key={role.id} value={role.id}>{role.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button type="button" className="btn btn-secondary" onClick={() => setShowMemberModal(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? (
                                    <>
                                        <div className="loading-spinner" style={{ width: 16, height: 16 }}></div>
                                        Saving...
                                    </>
                                ) : (
                                    editingMember ? 'Update Member' : 'Add Member'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <style>{`
        .settings-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px;
        }
        
        .settings-grid .full-width {
          grid-column: 1 / -1;
        }
        
        @media (max-width: 1024px) {
          .settings-grid {
            grid-template-columns: 1fr;
          }
        }
        
        .card-header .card-title {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        
        .settings-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .save-message {
          padding: 12px;
          background: var(--success-bg);
          color: var(--success);
          border-radius: var(--radius-md);
          text-align: center;
        }
        
        .integration-info {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        .integration-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        
        .integration-item .label {
          font-size: 0.85rem;
          color: var(--text-muted);
        }
        
        .integration-item code {
          background: var(--bg-tertiary);
          padding: 10px 14px;
          border-radius: var(--radius-sm);
          font-size: 0.8rem;
          word-break: break-all;
        }
        
        .integration-note {
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
        
        .integration-note p {
          margin-bottom: 8px;
        }
        
        .integration-note p:last-child {
          margin-bottom: 0;
        }
        
        .member-avatar {
          width: 36px;
          height: 36px;
          background: var(--accent-gradient);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
        }
        
        .permissions-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 20px;
        }
        
        .permission-card {
          background: var(--bg-tertiary);
          padding: 20px;
          border-radius: var(--radius-md);
        }
        
        .permission-card h4 {
          font-size: 1rem;
          margin-bottom: 12px;
          color: var(--accent-primary);
        }
        
        .permission-card ul {
          list-style: none;
          font-size: 0.85rem;
        }
        
        .permission-card li {
          padding: 6px 0;
          color: var(--text-secondary);
          border-bottom: 1px solid var(--border-light);
        }
        
        .permission-card li:last-child {
          border-bottom: none;
        }
      `}</style>
        </div>
    );
};

export default Settings;
