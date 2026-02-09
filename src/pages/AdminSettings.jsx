import { useState, useEffect } from 'react';
import {
    Settings,
    Building2,
    Tags,
    CreditCard,
    Save,
    Plus,
    Trash2,
    Edit2,
    X,
    Check,
    Palette,
    Database,
    Shield,
    Cloud,
    Link,
    RefreshCw
} from 'lucide-react';
import { useAuth } from '../App';
import { useToast } from '../components/common/Toast';
import { useTheme } from '../context/ThemeContext';
import { setAppsScriptUrl, getAppsScriptUrl, initializeSheets, isSheetsConfigured } from '../services/sheetsService';

// Default configuration
const DEFAULT_CONFIG = {
    centerTypes: [
        { id: 'office', name: 'Office', color: '#6366f1' },
        { id: 'branch', name: 'Branch', color: '#10b981' },
        { id: 'warehouse', name: 'Warehouse', color: '#f59e0b' },
        { id: 'store', name: 'Store', color: '#ec4899' }
    ],
    expenseCategories: [
        { id: 'rent', name: 'Rent', icon: '🏠' },
        { id: 'electricity', name: 'Electricity', icon: '⚡' },
        { id: 'water', name: 'Water', icon: '💧' },
        { id: 'internet', name: 'Internet', icon: '📶' },
        { id: 'maintenance', name: 'Maintenance', icon: '🔧' },
        { id: 'supplies', name: 'Office Supplies', icon: '📦' },
        { id: 'salaries', name: 'Salaries', icon: '💰' },
        { id: 'transport', name: 'Transport', icon: '🚗' },
        { id: 'misc', name: 'Miscellaneous', icon: '📌' }
    ],
    paymentModes: [
        { id: 'cash', name: 'Cash' },
        { id: 'bank_transfer', name: 'Bank Transfer' },
        { id: 'upi', name: 'UPI' },
        { id: 'cheque', name: 'Cheque' },
        { id: 'card', name: 'Credit/Debit Card' }
    ],
    staffTypes: [
        { id: 'teacher', name: 'Teacher' },
        { id: 'admin', name: 'Admin Staff' },
        { id: 'support', name: 'Support Staff' },
        { id: 'manager', name: 'Manager' },
        { id: 'other', name: 'Other' }
    ],
    appSettings: {
        companyName: 'ASK Finance',
        currency: '₹',
        dateFormat: 'DD/MM/YYYY',
        fiscalYearStart: 'April'
    }
};

const AdminSettings = () => {
    const [config, setConfig] = useState(() => {
        const saved = localStorage.getItem('fd_admin_config');
        return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
    });
    const [activeTab, setActiveTab] = useState('general');
    const [editingItem, setEditingItem] = useState(null);
    const [newItem, setNewItem] = useState({ name: '', color: '#6366f1', icon: '📌' });
    const [showAddModal, setShowAddModal] = useState(false);
    const [addingTo, setAddingTo] = useState(null);

    const { user } = useAuth();
    const toast = useToast();
    const { theme, setLightTheme, setDarkTheme } = useTheme();

    // Google Sheets connection state
    const [appsScriptUrl, setAppsScriptUrlState] = useState(getAppsScriptUrl());
    const [sheetsConnecting, setSheetsConnecting] = useState(false);
    const [sheetsConnected, setSheetsConnected] = useState(isSheetsConfigured());

    useEffect(() => {
        localStorage.setItem('fd_admin_config', JSON.stringify(config));
    }, [config]);

    const saveConfig = () => {
        localStorage.setItem('fd_admin_config', JSON.stringify(config));
        toast.success('Settings saved successfully!');
    };

    const resetToDefault = () => {
        if (window.confirm('Reset all settings to default? This cannot be undone.')) {
            setConfig(DEFAULT_CONFIG);
            localStorage.setItem('fd_admin_config', JSON.stringify(DEFAULT_CONFIG));
            toast.success('Settings reset to defaults');
        }
    };

    const handleAddItem = (type) => {
        setAddingTo(type);
        setNewItem({ name: '', color: '#6366f1', icon: '📌', id: '' });
        setShowAddModal(true);
    };

    const saveNewItem = () => {
        if (!newItem.name.trim()) {
            toast.warning('Please enter a name');
            return;
        }

        const id = newItem.name.toLowerCase().replace(/\s+/g, '_');
        const item = { ...newItem, id };

        setConfig(prev => ({
            ...prev,
            [addingTo]: [...prev[addingTo], item]
        }));

        setShowAddModal(false);
        toast.success('Item added successfully!');
    };

    const deleteItem = (type, id) => {
        setConfig(prev => ({
            ...prev,
            [type]: prev[type].filter(item => item.id !== id)
        }));
        toast.success('Item deleted');
    };

    const updateAppSettings = (key, value) => {
        setConfig(prev => ({
            ...prev,
            appSettings: { ...prev.appSettings, [key]: value }
        }));
    };

    const tabs = [
        { id: 'general', name: 'General', icon: Settings },
        { id: 'database', name: 'Database', icon: Cloud },
        { id: 'centers', name: 'Center Types', icon: Building2 },
        { id: 'categories', name: 'Expense Categories', icon: Tags },
        { id: 'payments', name: 'Payment Modes', icon: CreditCard },
        { id: 'staff', name: 'Staff Types', icon: Shield }
    ];

    // Connect to Google Sheets
    const handleConnectSheets = async () => {
        if (!appsScriptUrl.trim()) {
            toast.warning('Please enter the Apps Script URL');
            return;
        }

        setSheetsConnecting(true);
        try {
            setAppsScriptUrl(appsScriptUrl.trim());
            // Page will reload with the new URL
        } catch (error) {
            toast.error('Failed to connect: ' + error.message);
            setSheetsConnecting(false);
        }
    };

    const handleTestConnection = async () => {
        setSheetsConnecting(true);
        try {
            const result = await initializeSheets();
            if (result.success) {
                toast.success('Connected to Google Sheets successfully!');
                setSheetsConnected(true);
            } else {
                toast.error('Connection failed: ' + (result.error || 'Unknown error'));
            }
        } catch (error) {
            toast.error('Connection test failed: ' + error.message);
        }
        setSheetsConnecting(false);
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Admin Settings</h1>
                    <p className="page-subtitle">Configure application settings and options</p>
                </div>
                <div className="flex gap-2">
                    <button className="btn btn-secondary" onClick={resetToDefault}>
                        Reset to Default
                    </button>
                    <button className="btn btn-primary" onClick={saveConfig}>
                        <Save size={18} />
                        Save Changes
                    </button>
                </div>
            </div>

            <div className="settings-layout">
                {/* Sidebar Tabs */}
                <div className="settings-sidebar">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
                            onClick={() => setActiveTab(tab.id)}
                        >
                            <tab.icon size={18} />
                            {tab.name}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="settings-content">
                    {/* General Settings */}
                    {activeTab === 'general' && (
                        <div className="settings-section">
                            <h3 className="settings-section-title">General Settings</h3>

                            <div className="settings-grid">
                                <div className="form-group">
                                    <label className="form-label">Company Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={config.appSettings.companyName}
                                        onChange={(e) => updateAppSettings('companyName', e.target.value)}
                                        placeholder="Your Company Name"
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Currency Symbol</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={config.appSettings.currency}
                                        onChange={(e) => updateAppSettings('currency', e.target.value)}
                                        placeholder="₹"
                                        maxLength={3}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Date Format</label>
                                    <select
                                        className="form-select"
                                        value={config.appSettings.dateFormat}
                                        onChange={(e) => updateAppSettings('dateFormat', e.target.value)}
                                    >
                                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Fiscal Year Starts In</label>
                                    <select
                                        className="form-select"
                                        value={config.appSettings.fiscalYearStart}
                                        onChange={(e) => updateAppSettings('fiscalYearStart', e.target.value)}
                                    >
                                        <option value="January">January</option>
                                        <option value="April">April</option>
                                        <option value="July">July</option>
                                        <option value="October">October</option>
                                    </select>
                                </div>
                            </div>

                            <h4 className="settings-section-title" style={{ marginTop: '24px' }}>Theme</h4>
                            <div className="theme-options">
                                <button
                                    className={`theme-option ${theme === 'light' ? 'active' : ''}`}
                                    onClick={setLightTheme}
                                >
                                    <Palette size={20} />
                                    <span>Light Mode</span>
                                </button>
                                <button
                                    className={`theme-option ${theme === 'dark' ? 'active' : ''}`}
                                    onClick={setDarkTheme}
                                >
                                    <Palette size={20} />
                                    <span>Dark Mode</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Database Settings */}
                    {activeTab === 'database' && (
                        <div className="settings-section">
                            <h3 className="settings-section-title">Google Sheets Connection</h3>
                            <p className="settings-section-desc">
                                Connect to Google Sheets & Drive for data storage. All data will sync to your Google account.
                            </p>

                            <div className="database-status" style={{
                                padding: '16px',
                                background: sheetsConnected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                borderRadius: 'var(--radius-md)',
                                marginBottom: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px'
                            }}>
                                <Cloud size={24} color={sheetsConnected ? '#10b981' : '#f59e0b'} />
                                <div>
                                    <div style={{ fontWeight: 600, color: sheetsConnected ? '#10b981' : '#f59e0b' }}>
                                        {sheetsConnected ? 'Connected to Google Sheets' : 'Not Connected'}
                                    </div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                        {sheetsConnected ? 'Your data is syncing to Google Drive' : 'Set up connection to enable cloud sync'}
                                    </div>
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Apps Script Web App URL</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={appsScriptUrl}
                                    onChange={(e) => setAppsScriptUrlState(e.target.value)}
                                    placeholder="https://script.google.com/macros/s/XXXXXXX/exec"
                                />
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                                    Deploy the google_apps_script.js file to get this URL
                                </p>
                            </div>

                            <div className="flex gap-2" style={{ marginTop: '16px' }}>
                                <button
                                    className="btn btn-primary"
                                    onClick={handleConnectSheets}
                                    disabled={sheetsConnecting}
                                >
                                    {sheetsConnecting ? (
                                        <>
                                            <RefreshCw size={16} className="spin" /> Connecting...
                                        </>
                                    ) : (
                                        <>
                                            <Link size={16} /> Save Connection
                                        </>
                                    )}
                                </button>
                                {sheetsConnected && (
                                    <button
                                        className="btn btn-secondary"
                                        onClick={handleTestConnection}
                                        disabled={sheetsConnecting}
                                    >
                                        <RefreshCw size={16} /> Test Connection
                                    </button>
                                )}
                            </div>

                            <div style={{ marginTop: '32px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                                <h4 style={{ marginBottom: '12px' }}>📋 Setup Instructions</h4>
                                <ol style={{ paddingLeft: '20px', lineHeight: '1.8', color: 'var(--text-secondary)' }}>
                                    <li>Open the <code>google_apps_script.js</code> file in your project folder</li>
                                    <li>Go to <a href="https://script.google.com" target="_blank" rel="noopener noreferrer" style={{ color: '#6366f1' }}>script.google.com</a></li>
                                    <li>Create a new project and paste the code</li>
                                    <li>Click Deploy → New Deployment → Web App</li>
                                    <li>Set: Execute as = <strong>Me</strong>, Who has access = <strong>Anyone</strong></li>
                                    <li>Copy the Web App URL and paste above</li>
                                </ol>
                            </div>
                        </div>
                    )}

                    {/* Center Types */}
                    {activeTab === 'centers' && (
                        <div className="settings-section">
                            <div className="settings-section-header">
                                <h3 className="settings-section-title">Center Types</h3>
                                <button className="btn btn-primary btn-sm" onClick={() => handleAddItem('centerTypes')}>
                                    <Plus size={16} />
                                    Add Type
                                </button>
                            </div>
                            <p className="settings-section-desc">Define types of centers/branches in your organization</p>

                            <div className="config-list">
                                {config.centerTypes.map(type => (
                                    <div key={type.id} className="config-item">
                                        <div className="config-item-color" style={{ background: type.color }}></div>
                                        <span className="config-item-name">{type.name}</span>
                                        <span className="config-item-id">{type.id}</span>
                                        <button
                                            className="btn-icon btn-ghost sm"
                                            onClick={() => deleteItem('centerTypes', type.id)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Expense Categories */}
                    {activeTab === 'categories' && (
                        <div className="settings-section">
                            <div className="settings-section-header">
                                <h3 className="settings-section-title">Expense Categories</h3>
                                <button className="btn btn-primary btn-sm" onClick={() => handleAddItem('expenseCategories')}>
                                    <Plus size={16} />
                                    Add Category
                                </button>
                            </div>
                            <p className="settings-section-desc">Categorize your bills and expenses</p>

                            <div className="config-list">
                                {config.expenseCategories.map(cat => (
                                    <div key={cat.id} className="config-item">
                                        <span className="config-item-icon">{cat.icon}</span>
                                        <span className="config-item-name">{cat.name}</span>
                                        <span className="config-item-id">{cat.id}</span>
                                        <button
                                            className="btn-icon btn-ghost sm"
                                            onClick={() => deleteItem('expenseCategories', cat.id)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Payment Modes */}
                    {activeTab === 'payments' && (
                        <div className="settings-section">
                            <div className="settings-section-header">
                                <h3 className="settings-section-title">Payment Modes</h3>
                                <button className="btn btn-primary btn-sm" onClick={() => handleAddItem('paymentModes')}>
                                    <Plus size={16} />
                                    Add Mode
                                </button>
                            </div>
                            <p className="settings-section-desc">Payment methods available for transactions</p>

                            <div className="config-list">
                                {config.paymentModes.map(mode => (
                                    <div key={mode.id} className="config-item">
                                        <CreditCard size={16} className="config-item-icon-svg" />
                                        <span className="config-item-name">{mode.name}</span>
                                        <span className="config-item-id">{mode.id}</span>
                                        <button
                                            className="btn-icon btn-ghost sm"
                                            onClick={() => deleteItem('paymentModes', mode.id)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Staff Types */}
                    {activeTab === 'staff' && (
                        <div className="settings-section">
                            <div className="settings-section-header">
                                <h3 className="settings-section-title">Staff Types</h3>
                                <button className="btn btn-primary btn-sm" onClick={() => handleAddItem('staffTypes')}>
                                    <Plus size={16} />
                                    Add Type
                                </button>
                            </div>
                            <p className="settings-section-desc">Define categories of staff members</p>

                            <div className="config-list">
                                {config.staffTypes.map(type => (
                                    <div key={type.id} className="config-item">
                                        <Shield size={16} className="config-item-icon-svg" />
                                        <span className="config-item-name">{type.name}</span>
                                        <span className="config-item-id">{type.id}</span>
                                        <button
                                            className="btn-icon btn-ghost sm"
                                            onClick={() => deleteItem('staffTypes', type.id)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="modal-overlay open" onClick={() => setShowAddModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">Add New Item</h2>
                            <button className="modal-close" onClick={() => setShowAddModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label className="form-label required">Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={newItem.name}
                                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                                    placeholder="Enter name"
                                />
                            </div>
                            {addingTo === 'centerTypes' && (
                                <div className="form-group">
                                    <label className="form-label">Color</label>
                                    <input
                                        type="color"
                                        className="form-input"
                                        value={newItem.color}
                                        onChange={(e) => setNewItem({ ...newItem, color: e.target.value })}
                                        style={{ height: '40px' }}
                                    />
                                </div>
                            )}
                            {addingTo === 'expenseCategories' && (
                                <div className="form-group">
                                    <label className="form-label">Icon (Emoji)</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={newItem.icon}
                                        onChange={(e) => setNewItem({ ...newItem, icon: e.target.value })}
                                        placeholder="📌"
                                        maxLength={2}
                                    />
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                            <button className="btn btn-primary" onClick={saveNewItem}>
                                <Check size={18} />
                                Add Item
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .settings-layout {
                    display: grid;
                    grid-template-columns: 220px 1fr;
                    gap: 24px;
                    min-height: 500px;
                }
                
                @media (max-width: 768px) {
                    .settings-layout {
                        grid-template-columns: 1fr;
                    }
                }
                
                .settings-sidebar {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                
                .settings-tab {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 16px;
                    border: none;
                    background: transparent;
                    border-radius: var(--radius-md);
                    font-size: 0.9rem;
                    font-weight: 500;
                    color: var(--text-secondary);
                    cursor: pointer;
                    transition: all 0.2s;
                    text-align: left;
                }
                
                .settings-tab:hover {
                    background: var(--bg-tertiary);
                    color: var(--text-primary);
                }
                
                .settings-tab.active {
                    background: rgba(99, 102, 241, 0.15);
                    color: #6366f1;
                }
                
                .settings-content {
                    background: var(--bg-card);
                    border-radius: var(--radius-lg);
                    border: 1px solid var(--border-color);
                    padding: 24px;
                }
                
                .settings-section-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 8px;
                }
                
                .settings-section-title {
                    font-size: 1.1rem;
                    font-weight: 600;
                    color: var(--text-primary);
                    margin: 0;
                }
                
                .settings-section-desc {
                    font-size: 0.85rem;
                    color: var(--text-muted);
                    margin-bottom: 20px;
                }
                
                .settings-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 16px;
                }
                
                @media (max-width: 600px) {
                    .settings-grid {
                        grid-template-columns: 1fr;
                    }
                }
                
                .theme-options {
                    display: flex;
                    gap: 12px;
                }
                
                .theme-option {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    padding: 16px;
                    border: 2px solid var(--border-color);
                    border-radius: var(--radius-md);
                    background: var(--bg-tertiary);
                    color: var(--text-secondary);
                    cursor: pointer;
                    transition: all 0.2s;
                }
                
                .theme-option:hover {
                    border-color: #6366f1;
                }
                
                .theme-option.active {
                    border-color: #6366f1;
                    background: rgba(99, 102, 241, 0.1);
                    color: #6366f1;
                }
                
                .config-list {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                
                .config-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 16px;
                    background: var(--bg-tertiary);
                    border-radius: var(--radius-md);
                    transition: all 0.2s;
                }
                
                .config-item:hover {
                    background: var(--bg-card);
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                }
                
                .config-item-color {
                    width: 24px;
                    height: 24px;
                    border-radius: 6px;
                    flex-shrink: 0;
                }
                
                .config-item-icon {
                    font-size: 1.2rem;
                    flex-shrink: 0;
                }
                
                .config-item-icon-svg {
                    color: var(--text-muted);
                    flex-shrink: 0;
                }
                
                .config-item-name {
                    flex: 1;
                    font-weight: 500;
                    color: var(--text-primary);
                }
                
                .config-item-id {
                    font-size: 0.75rem;
                    color: var(--text-muted);
                    font-family: monospace;
                    background: var(--bg-primary);
                    padding: 2px 8px;
                    border-radius: 4px;
                }
            `}</style>
        </div>
    );
};

export default AdminSettings;
