import { useState, useEffect } from 'react';
import {
    ClipboardList,
    Search,
    Filter,
    Download,
    Calendar,
    User,
    Plus,
    Edit2,
    Trash2,
    Eye,
    ArrowRight
} from 'lucide-react';
import { auditApi, membersApi } from '../services/dataService';
import { formatDateTime } from '../config/googleConfig';

const AuditTrail = () => {
    const [auditLogs, setAuditLogs] = useState([]);
    const [members, setMembers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterModule, setFilterModule] = useState('');
    const [filterAction, setFilterAction] = useState('');
    const [filterUser, setFilterUser] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        setAuditLogs(auditApi.getAll());
        setMembers(membersApi.getAll());
    };

    const filteredLogs = auditLogs.filter(log => {
        const matchesSearch = log.recordId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.user?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesModule = !filterModule || log.module === filterModule;
        const matchesAction = !filterAction || log.action === filterAction;
        const matchesUser = !filterUser || log.userId === filterUser;
        return matchesSearch && matchesModule && matchesAction && matchesUser;
    });

    const modules = [...new Set(auditLogs.map(log => log.module))];
    const actions = [...new Set(auditLogs.map(log => log.action))];

    const getActionIcon = (action) => {
        switch (action) {
            case 'CREATE': return <Plus size={14} />;
            case 'UPDATE': return <Edit2 size={14} />;
            case 'DELETE': return <Trash2 size={14} />;
            case 'MARK_PAID': return <ArrowRight size={14} />;
            default: return <Eye size={14} />;
        }
    };

    const getActionClass = (action) => {
        switch (action) {
            case 'CREATE': return 'action-create';
            case 'UPDATE': return 'action-update';
            case 'DELETE': return 'action-delete';
            case 'MARK_PAID': return 'action-paid';
            default: return 'action-default';
        }
    };

    const exportToCSV = () => {
        const headers = ['Timestamp', 'User', 'Action', 'Module', 'Record ID'];
        const rows = filteredLogs.map(log => [
            formatDateTime(log.timestamp),
            log.user,
            log.action,
            log.module,
            log.recordId
        ]);

        const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `audit_log_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    // Stats
    const stats = {
        total: auditLogs.length,
        today: auditLogs.filter(log => {
            const logDate = new Date(log.timestamp).toDateString();
            const today = new Date().toDateString();
            return logDate === today;
        }).length,
        creates: auditLogs.filter(log => log.action === 'CREATE').length,
        updates: auditLogs.filter(log => log.action === 'UPDATE').length,
        deletes: auditLogs.filter(log => log.action === 'DELETE').length
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Audit Trail</h1>
                    <p className="page-subtitle">Complete history of all changes for auditing</p>
                </div>
                <button className="btn btn-secondary" onClick={exportToCSV}>
                    <Download size={18} />
                    Export CSV
                </button>
            </div>

            {/* Stats */}
            <div className="audit-stats mb-6">
                <div className="audit-stat">
                    <div className="audit-stat-value">{stats.total}</div>
                    <div className="audit-stat-label">Total Logs</div>
                </div>
                <div className="audit-stat">
                    <div className="audit-stat-value">{stats.today}</div>
                    <div className="audit-stat-label">Today</div>
                </div>
                <div className="audit-stat create">
                    <div className="audit-stat-value">{stats.creates}</div>
                    <div className="audit-stat-label">Created</div>
                </div>
                <div className="audit-stat update">
                    <div className="audit-stat-value">{stats.updates}</div>
                    <div className="audit-stat-label">Updated</div>
                </div>
                <div className="audit-stat delete">
                    <div className="audit-stat-value">{stats.deletes}</div>
                    <div className="audit-stat-label">Deleted</div>
                </div>
            </div>

            {/* Filters */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 200 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search by record ID or user..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="form-select"
                        style={{ width: 150 }}
                        value={filterModule}
                        onChange={(e) => setFilterModule(e.target.value)}
                    >
                        <option value="">All Modules</option>
                        {modules.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select
                        className="form-select"
                        style={{ width: 150 }}
                        value={filterAction}
                        onChange={(e) => setFilterAction(e.target.value)}
                    >
                        <option value="">All Actions</option>
                        {actions.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                    <select
                        className="form-select"
                        style={{ width: 150 }}
                        value={filterUser}
                        onChange={(e) => setFilterUser(e.target.value)}
                    >
                        <option value="">All Users</option>
                        {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                </div>
            </div>

            {/* Audit Log Table */}
            {filteredLogs.length > 0 ? (
                <div className="card">
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Timestamp</th>
                                    <th>User</th>
                                    <th>Action</th>
                                    <th>Module</th>
                                    <th>Record ID</th>
                                    <th>Changes</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredLogs.map(log => (
                                    <tr key={log.id}>
                                        <td>
                                            <div className="flex gap-2" style={{ alignItems: 'center' }}>
                                                <Calendar size={14} />
                                                {formatDateTime(log.timestamp)}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="flex gap-2" style={{ alignItems: 'center' }}>
                                                <div className="user-avatar-sm">
                                                    <User size={12} />
                                                </div>
                                                {log.user}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`action-badge ${getActionClass(log.action)}`}>
                                                {getActionIcon(log.action)}
                                                {log.action}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="badge badge-default">{log.module}</span>
                                        </td>
                                        <td className="text-muted">
                                            <code>{log.recordId}</code>
                                        </td>
                                        <td>
                                            {log.oldValue || log.newValue ? (
                                                <button className="btn btn-ghost btn-sm">
                                                    View Details
                                                </button>
                                            ) : '-'}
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
                        <div className="empty-state-icon"><ClipboardList size={40} /></div>
                        <h3 className="empty-state-title">No audit logs found</h3>
                        <p className="empty-state-description">
                            All system changes will be logged here for auditing purposes
                        </p>
                    </div>
                </div>
            )}

            <style>{`
        .audit-stats {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }
        
        .audit-stat {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          padding: 20px 24px;
          min-width: 120px;
          text-align: center;
        }
        
        .audit-stat.create { border-left: 3px solid var(--success); }
        .audit-stat.update { border-left: 3px solid var(--info); }
        .audit-stat.delete { border-left: 3px solid var(--danger); }
        
        .audit-stat-value {
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        
        .audit-stat-label {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-top: 4px;
        }
        
        .user-avatar-sm {
          width: 24px;
          height: 24px;
          background: var(--bg-tertiary);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
        }
        
        .action-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: var(--radius-sm);
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .action-create {
          background: var(--success-bg);
          color: var(--success);
        }
        
        .action-update {
          background: var(--info-bg);
          color: var(--info);
        }
        
        .action-delete {
          background: var(--danger-bg);
          color: var(--danger);
        }
        
        .action-paid {
          background: rgba(139, 92, 246, 0.15);
          color: #8b5cf6;
        }
        
        .action-default {
          background: var(--bg-tertiary);
          color: var(--text-secondary);
        }
        
        code {
          background: var(--bg-tertiary);
          padding: 2px 8px;
          border-radius: var(--radius-sm);
          font-size: 0.8rem;
          font-family: monospace;
        }
      `}</style>
        </div>
    );
};

export default AuditTrail;
