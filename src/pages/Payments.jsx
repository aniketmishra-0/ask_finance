import { useState, useEffect } from 'react';
import {
    CreditCard,
    Search,
    Banknote,
    Smartphone,
    Building2,
    Wallet,
    IndianRupee,
    Calendar,
    Filter
} from 'lucide-react';
import { paymentsApi, centersApi, billsApi } from '../services/dataService';
import { GOOGLE_CONFIG, formatCurrency, formatDateTime } from '../config/googleConfig';

const Payments = () => {
    const [payments, setPayments] = useState([]);
    const [centers, setCenters] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCenter, setFilterCenter] = useState('');
    const [filterMode, setFilterMode] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        setPayments(paymentsApi.getAll());
        setCenters(centersApi.getAll());
    };

    const filteredPayments = payments.filter(payment => {
        const matchesSearch = payment.transactionRef?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            payment.notes?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCenter = !filterCenter || payment.centerId === filterCenter;
        const matchesMode = !filterMode || payment.paymentMode === filterMode;
        return matchesSearch && matchesCenter && matchesMode;
    });

    // Calculate stats by payment mode
    const statsByMode = GOOGLE_CONFIG.PAYMENT_MODES.map(mode => ({
        ...mode,
        total: payments.filter(p => p.paymentMode === mode.id)
            .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
        count: payments.filter(p => p.paymentMode === mode.id).length
    }));

    const getCenterName = (id) => centers.find(c => c.id === id)?.name || 'Unknown';

    const getPaymentModeIcon = (mode) => {
        switch (mode) {
            case 'cash': return <Banknote size={16} />;
            case 'upi': return <Smartphone size={16} />;
            case 'bank_transfer': return <Building2 size={16} />;
            case 'card': return <CreditCard size={16} />;
            case 'company_card': return <Wallet size={16} />;
            default: return <CreditCard size={16} />;
        }
    };

    const getPaymentModeName = (id) =>
        GOOGLE_CONFIG.PAYMENT_MODES.find(m => m.id === id)?.name || id;

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Payments</h1>
                    <p className="page-subtitle">Track all payment transactions</p>
                </div>
            </div>

            {/* Payment Mode Stats */}
            <div className="payment-mode-stats mb-6">
                {statsByMode.map(mode => (
                    <div key={mode.id} className={`mode-stat-card ${filterMode === mode.id ? 'active' : ''}`}
                        onClick={() => setFilterMode(filterMode === mode.id ? '' : mode.id)}>
                        <div className={`mode-icon ${mode.id}`}>
                            {getPaymentModeIcon(mode.id)}
                        </div>
                        <div className="mode-info">
                            <div className="mode-name">{mode.name}</div>
                            <div className="mode-total">{formatCurrency(mode.total)}</div>
                            <div className="mode-count">{mode.count} transactions</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="card mb-6">
                <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
                    <div className="header-search" style={{ flex: 1, minWidth: 200 }}>
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search by reference or notes..."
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
                    {filterMode && (
                        <button className="btn btn-secondary" onClick={() => setFilterMode('')}>
                            Clear Filter
                        </button>
                    )}
                </div>
            </div>

            {/* Payments Table */}
            {filteredPayments.length > 0 ? (
                <div className="card">
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Center</th>
                                    <th>Amount</th>
                                    <th>Payment Mode</th>
                                    <th>Reference</th>
                                    <th>Paid By</th>
                                    <th>Notes</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPayments.map(payment => (
                                    <tr key={payment.id}>
                                        <td>
                                            <div className="flex gap-2" style={{ alignItems: 'center' }}>
                                                <Calendar size={14} />
                                                {formatDateTime(payment.paidDate || payment.createdAt)}
                                            </div>
                                        </td>
                                        <td>
                                            <span className="badge badge-default">{getCenterName(payment.centerId)}</span>
                                        </td>
                                        <td style={{ fontWeight: 600, color: 'var(--success)' }}>
                                            {formatCurrency(payment.amount)}
                                        </td>
                                        <td>
                                            <div className={`payment-mode-badge ${payment.paymentMode}`}>
                                                {getPaymentModeIcon(payment.paymentMode)}
                                                <span>{getPaymentModeName(payment.paymentMode)}</span>
                                            </div>
                                        </td>
                                        <td>
                                            {payment.transactionRef || '-'}
                                        </td>
                                        <td>{payment.paidBy || '-'}</td>
                                        <td className="text-muted">{payment.notes || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon"><CreditCard size={40} /></div>
                        <h3 className="empty-state-title">No payments found</h3>
                        <p className="empty-state-description">
                            Payments are recorded when you mark bills as paid
                        </p>
                    </div>
                </div>
            )}

            <style>{`
        .payment-mode-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .mode-stat-card {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 20px;
          display: flex;
          gap: 16px;
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        
        .mode-stat-card:hover {
          border-color: var(--accent-primary);
        }
        
        .mode-stat-card.active {
          border-color: var(--accent-primary);
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%);
        }
        
        .mode-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .mode-icon.cash { background: var(--success-bg); color: var(--success); }
        .mode-icon.upi { background: rgba(139, 92, 246, 0.15); color: #8b5cf6; }
        .mode-icon.bank_transfer { background: var(--info-bg); color: var(--info); }
        .mode-icon.card { background: var(--warning-bg); color: var(--warning); }
        .mode-icon.company_card { background: rgba(236, 72, 153, 0.15); color: #ec4899; }
        
        .mode-name {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
        
        .mode-total {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        
        .mode-count {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        
        .payment-mode-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
        }
        
        .payment-mode-badge.cash { background: var(--success-bg); color: var(--success); }
        .payment-mode-badge.upi { background: rgba(139, 92, 246, 0.15); color: #8b5cf6; }
        .payment-mode-badge.bank_transfer { background: var(--info-bg); color: var(--info); }
        .payment-mode-badge.card { background: var(--warning-bg); color: var(--warning); }
        .payment-mode-badge.company_card { background: rgba(236, 72, 153, 0.15); color: #ec4899; }
      `}</style>
        </div>
    );
};

export default Payments;
