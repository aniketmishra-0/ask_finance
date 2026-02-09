import { useState, useEffect } from 'react';
import {
    PiggyBank, Plus, Edit2, Trash2, X, TrendingUp, TrendingDown, AlertTriangle, CheckCircle
} from 'lucide-react';
import { billsApi, centersApi } from '../services/dataService';
import { formatCurrency } from '../config/googleConfig';
import { useToast } from '../components/common/Toast';

const BUDGET_STORAGE_KEY = 'fd_budgets';

const DEFAULT_CATEGORIES = [
    { id: 'rent', name: 'Rent', color: '#7c3aed' },
    { id: 'electricity', name: 'Electricity', color: '#f59e0b' },
    { id: 'water', name: 'Water', color: '#3b82f6' },
    { id: 'internet', name: 'Internet', color: '#10b981' },
    { id: 'maintenance', name: 'Maintenance', color: '#ec4899' },
    { id: 'supplies', name: 'Supplies', color: '#6366f1' },
    { id: 'salaries', name: 'Salaries', color: '#8b5cf6' },
    { id: 'misc', name: 'Miscellaneous', color: '#64748b' }
];

const Budget = () => {
    const [budgets, setBudgets] = useState([]);
    const [bills, setBills] = useState([]);
    const [centers, setCenters] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editingBudget, setEditingBudget] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });
    const [formData, setFormData] = useState({
        category: '',
        centerId: '',
        amount: '',
        month: ''
    });

    const toast = useToast();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        const saved = localStorage.getItem(BUDGET_STORAGE_KEY);
        setBudgets(saved ? JSON.parse(saved) : []);
        setBills(billsApi.getAll());
        setCenters(centersApi.getAll());
    };

    const saveBudgets = (newBudgets) => {
        localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(newBudgets));
        setBudgets(newBudgets);
    };

    const getActualSpending = (category, centerId, month) => {
        return bills
            .filter(b => {
                const billMonth = b.billDate?.substring(0, 7);
                const matchCategory = !category || b.category === category;
                const matchCenter = !centerId || b.centerId === centerId;
                const matchMonth = billMonth === month;
                return matchCategory && matchCenter && matchMonth;
            })
            .reduce((sum, b) => sum + parseFloat(b.total || 0), 0);
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const budget = {
            id: editingBudget?.id || Date.now().toString(),
            category: formData.category,
            centerId: formData.centerId || null,
            amount: parseFloat(formData.amount),
            month: formData.month || selectedMonth
        };

        let newBudgets;
        if (editingBudget) {
            newBudgets = budgets.map(b => b.id === editingBudget.id ? budget : b);
            toast.success('Budget updated!');
        } else {
            newBudgets = [...budgets, budget];
            toast.success('Budget added!');
        }

        saveBudgets(newBudgets);
        setShowModal(false);
        setEditingBudget(null);
        setFormData({ category: '', centerId: '', amount: '', month: '' });
    };

    const handleDelete = (id) => {
        const newBudgets = budgets.filter(b => b.id !== id);
        saveBudgets(newBudgets);
        toast.success('Budget deleted');
    };

    const openAddModal = () => {
        setEditingBudget(null);
        setFormData({ category: '', centerId: '', amount: '', month: selectedMonth });
        setShowModal(true);
    };

    const openEditModal = (budget) => {
        setEditingBudget(budget);
        setFormData({
            category: budget.category,
            centerId: budget.centerId || '',
            amount: budget.amount.toString(),
            month: budget.month
        });
        setShowModal(true);
    };

    // Get budgets for selected month
    const monthBudgets = budgets.filter(b => b.month === selectedMonth);

    // Calculate totals
    const totalBudget = monthBudgets.reduce((sum, b) => sum + b.amount, 0);
    const totalSpent = monthBudgets.reduce((sum, b) =>
        sum + getActualSpending(b.category, b.centerId, b.month), 0
    );
    const totalRemaining = totalBudget - totalSpent;

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Budget Tracking</h1>
                    <p className="page-subtitle">Set and monitor monthly budgets</p>
                </div>
                <div className="flex gap-3">
                    <input
                        type="month"
                        className="form-input"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        style={{ width: 160 }}
                    />
                    <button className="btn btn-primary" onClick={openAddModal}>
                        <Plus size={18} />
                        Add Budget
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="stats-grid mb-6">
                <div className="stat-card">
                    <div className="stat-icon purple"><PiggyBank size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Budget</div>
                        <div className="stat-value">{formatCurrency(totalBudget)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><TrendingDown size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Spent</div>
                        <div className="stat-value">{formatCurrency(totalSpent)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className={`stat-icon ${totalRemaining >= 0 ? 'green' : 'red'}`}>
                        {totalRemaining >= 0 ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
                    </div>
                    <div className="stat-content">
                        <div className="stat-label">Remaining</div>
                        <div className="stat-value">{formatCurrency(totalRemaining)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue"><TrendingUp size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Usage</div>
                        <div className="stat-value">
                            {totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}%
                        </div>
                    </div>
                </div>
            </div>

            {/* Budget List */}
            <div className="budget-grid">
                {monthBudgets.length > 0 ? (
                    monthBudgets.map(budget => {
                        const spent = getActualSpending(budget.category, budget.centerId, budget.month);
                        const percentage = (spent / budget.amount) * 100;
                        const isOver = percentage > 100;
                        const isWarning = percentage > 80 && percentage <= 100;
                        const category = DEFAULT_CATEGORIES.find(c => c.id === budget.category);
                        const center = centers.find(c => c.id === budget.centerId);

                        return (
                            <div key={budget.id} className="budget-card card">
                                <div className="budget-header">
                                    <div className="budget-category" style={{ background: category?.color || '#7c3aed' }}>
                                        {category?.name?.charAt(0) || 'B'}
                                    </div>
                                    <div className="budget-info">
                                        <h3>{category?.name || budget.category}</h3>
                                        {center && <span className="budget-center">{center.name}</span>}
                                    </div>
                                    <div className="budget-actions">
                                        <button className="btn-icon btn-ghost sm" onClick={() => openEditModal(budget)}>
                                            <Edit2 size={14} />
                                        </button>
                                        <button className="btn-icon btn-ghost sm" onClick={() => handleDelete(budget.id)}>
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>

                                <div className="budget-amounts">
                                    <div className="budget-spent">
                                        <span className="label">Spent</span>
                                        <span className="value">{formatCurrency(spent)}</span>
                                    </div>
                                    <div className="budget-total">
                                        <span className="label">Budget</span>
                                        <span className="value">{formatCurrency(budget.amount)}</span>
                                    </div>
                                </div>

                                <div className="budget-progress">
                                    <div
                                        className={`budget-progress-bar ${isOver ? 'over' : isWarning ? 'warning' : ''}`}
                                        style={{ width: `${Math.min(percentage, 100)}%` }}
                                    ></div>
                                </div>

                                <div className="budget-status">
                                    {isOver ? (
                                        <span className="status over">
                                            <AlertTriangle size={14} /> Over budget by {formatCurrency(spent - budget.amount)}
                                        </span>
                                    ) : (
                                        <span className="status ok">
                                            <CheckCircle size={14} /> {formatCurrency(budget.amount - spent)} remaining
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="card" style={{ gridColumn: '1 / -1' }}>
                        <div className="empty-state">
                            <PiggyBank size={48} />
                            <h3>No budgets set for this month</h3>
                            <p>Add budgets to track your spending</p>
                            <button className="btn btn-primary" onClick={openAddModal}>
                                <Plus size={18} /> Add Budget
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="modal-overlay open" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">{editingBudget ? 'Edit Budget' : 'Add Budget'}</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label required">Category</label>
                                    <select
                                        className="form-select"
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        required
                                    >
                                        <option value="">Select Category</option>
                                        {DEFAULT_CATEGORIES.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Center (Optional)</label>
                                    <select
                                        className="form-select"
                                        value={formData.centerId}
                                        onChange={(e) => setFormData({ ...formData, centerId: e.target.value })}
                                    >
                                        <option value="">All Centers</option>
                                        {centers.map(c => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label required">Budget Amount (₹)</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={formData.amount}
                                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                        placeholder="Enter budget amount"
                                        min="0"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    {editingBudget ? 'Update' : 'Add'} Budget
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
                .budget-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
                    gap: 20px;
                }
                
                .budget-card {
                    display: flex;
                    flex-direction: column;
                }
                
                .budget-header {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 16px;
                }
                
                .budget-category {
                    width: 44px;
                    height: 44px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-weight: 700;
                    font-size: 1.2rem;
                }
                
                .budget-info {
                    flex: 1;
                }
                
                .budget-info h3 {
                    font-size: 1rem;
                    margin-bottom: 2px;
                }
                
                .budget-center {
                    font-size: 12px;
                    color: rgba(255,255,255,0.5);
                }
                
                .budget-actions {
                    display: flex;
                    gap: 4px;
                }
                
                .budget-amounts {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 12px;
                }
                
                .budget-amounts .label {
                    font-size: 11px;
                    color: rgba(255,255,255,0.5);
                    text-transform: uppercase;
                }
                
                .budget-amounts .value {
                    font-size: 1.1rem;
                    font-weight: 600;
                    display: block;
                }
                
                .budget-progress {
                    height: 8px;
                    background: rgba(255,255,255,0.1);
                    border-radius: 4px;
                    overflow: hidden;
                    margin-bottom: 12px;
                }
                
                .budget-progress-bar {
                    height: 100%;
                    background: linear-gradient(90deg, #7c3aed, #a855f7);
                    border-radius: 4px;
                    transition: width 0.5s ease;
                }
                
                .budget-progress-bar.warning {
                    background: linear-gradient(90deg, #f59e0b, #fbbf24);
                }
                
                .budget-progress-bar.over {
                    background: linear-gradient(90deg, #ef4444, #f87171);
                }
                
                .budget-status {
                    font-size: 13px;
                }
                
                .budget-status .status {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }
                
                .budget-status .status.ok {
                    color: #10b981;
                }
                
                .budget-status .status.over {
                    color: #ef4444;
                }
            `}</style>
        </div>
    );
};

export default Budget;
