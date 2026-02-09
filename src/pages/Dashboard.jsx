import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    Building2,
    Users,
    Receipt,
    CreditCard,
    TrendingUp,
    TrendingDown,
    AlertCircle,
    ArrowRight,
    Plus,
    IndianRupee,
    Clock,
    FileText,
    GraduationCap,
    Wallet,
    Home
} from 'lucide-react';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler
} from 'chart.js';
import { billsApiSheets, centersApiSheets, vendorsApiSheets, landlordsApiSheets, staffApiSheets, salaryPaymentsApiSheets, paymentsApiSheets, auditLogApiSheets } from '../services/sheetsService';
import { formatCurrency, formatDateTime, GOOGLE_CONFIG } from '../config/googleConfig';

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler
);

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [monthlyData, setMonthlyData] = useState([]);
    const [centerExpenses, setCenterExpenses] = useState([]);
    const [categoryExpenses, setCategoryExpenses] = useState({});
    const [recentActivity, setRecentActivity] = useState([]);
    const [pendingBills, setPendingBills] = useState([]);
    const [staffStats, setStaffStats] = useState({ total: 0, monthlyPayroll: 0, pending: 0 });
    const [quickStats, setQuickStats] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            // Fetch all data from Google Sheets
            const [bills, centers, vendors, landlords, allStaff, allSalaryPayments, allPayments, recentAudit] = await Promise.all([
                billsApiSheets.getAll(),
                centersApiSheets.getAll(),
                vendorsApiSheets.getAll(),
                landlordsApiSheets.getAll(),
                staffApiSheets.getAll(),
                salaryPaymentsApiSheets.getAll(),
                paymentsApiSheets.getAll(),
                auditLogApiSheets.getAll()
            ]);

            // Calculate stats from fetched data
            const pendingBillsList = (bills || []).filter(b => b.status === 'pending');
            const paidBills = (bills || []).filter(b => b.status === 'paid');
            const totalExpenses = (bills || []).reduce((sum, b) => sum + parseFloat(b.total || 0), 0);
            const pendingAmount = pendingBillsList.reduce((sum, b) => sum + parseFloat(b.total || 0), 0);

            setStats({
                totalCenters: (centers || []).length,
                activeCenters: (centers || []).filter(c => c.status === 'active').length,
                totalExpenses,
                pendingBills: pendingBillsList.length,
                pendingAmount
            });

            // Monthly data for chart
            const monthlyExpenses = {};
            (bills || []).forEach(bill => {
                const month = bill.createdAt?.slice(0, 7) || new Date().toISOString().slice(0, 7);
                monthlyExpenses[month] = (monthlyExpenses[month] || 0) + parseFloat(bill.total || 0);
            });
            const sortedMonths = Object.keys(monthlyExpenses).sort().slice(-6);
            setMonthlyData(sortedMonths.map(month => ({ month, total: monthlyExpenses[month] })));

            // Center expenses
            const centerExpensesMap = {};
            (centers || []).forEach(c => {
                centerExpensesMap[c.id] = { name: c.name, total: 0 };
            });
            (bills || []).forEach(bill => {
                if (centerExpensesMap[bill.centerId]) {
                    centerExpensesMap[bill.centerId].total += parseFloat(bill.total || 0);
                }
            });
            setCenterExpenses(Object.values(centerExpensesMap).filter(c => c.total > 0));

            // Category expenses
            const catExpenses = {};
            (bills || []).forEach(bill => {
                const cat = bill.category || 'miscellaneous';
                catExpenses[cat] = (catExpenses[cat] || 0) + parseFloat(bill.total || 0);
            });
            setCategoryExpenses(catExpenses);

            setRecentActivity((recentAudit || []).slice(0, 8));
            setPendingBills(pendingBillsList.slice(0, 5));

            // Staff stats
            const activeStaff = (allStaff || []).filter(s => s.status === 'active');
            const currentMonth = new Date().toISOString().slice(0, 7);
            const paidThisMonth = (allSalaryPayments || []).filter(p => p.month === currentMonth);
            const paidStaffIds = paidThisMonth.map(p => p.staffId);
            const pendingSalaries = activeStaff.filter(s => !paidStaffIds.includes(s.id));

            setStaffStats({
                total: (allStaff || []).length,
                active: activeStaff.length,
                monthlyPayroll: activeStaff.reduce((sum, s) => sum + parseFloat(s.salary || 0), 0),
                pending: pendingSalaries.length,
                pendingAmount: pendingSalaries.reduce((sum, s) => sum + parseFloat(s.salary || 0), 0)
            });

            // Quick stats
            const totalSalaryPaid = (allSalaryPayments || []).reduce((sum, p) => sum + parseFloat(p.netAmount || 0), 0);
            const totalBillsPaid = paidBills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0);

            setQuickStats({
                vendors: (vendors || []).length,
                landlords: (landlords || []).length,
                totalPaid: totalBillsPaid + totalSalaryPaid,
                totalPayments: (allPayments || []).length + (allSalaryPayments || []).length
            });
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    // Chart configurations
    const lineChartData = {
        labels: monthlyData.map(d => {
            const [year, month] = d.month.split('-');
            return new Date(year, month - 1).toLocaleDateString('en-IN', { month: 'short' });
        }),
        datasets: [
            {
                label: 'Monthly Expenses',
                data: monthlyData.map(d => d.total),
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#6366f1',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }
        ]
    };

    const lineChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#1a1a25',
                titleColor: '#f8fafc',
                bodyColor: '#94a3b8',
                callbacks: {
                    label: (context) => `₹${context.raw.toLocaleString('en-IN')}`
                }
            }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#64748b' } },
            y: {
                grid: { color: 'rgba(255, 255, 255, 0.05)' },
                ticks: { color: '#64748b', callback: (value) => '₹' + (value / 1000) + 'K' }
            }
        }
    };

    const doughnutData = {
        labels: centerExpenses.map(c => c.name),
        datasets: [{
            data: centerExpenses.map(c => c.total),
            backgroundColor: ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#f97316'],
            borderWidth: 0,
            hoverOffset: 10
        }]
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'right', labels: { color: '#94a3b8', padding: 16, usePointStyle: true } },
            tooltip: {
                backgroundColor: '#1a1a25',
                callbacks: { label: (context) => `${context.label}: ₹${context.raw.toLocaleString('en-IN')}` }
            }
        },
        cutout: '65%'
    };

    // Category breakdown bar chart
    const categoryLabels = Object.keys(categoryExpenses).map(cat =>
        GOOGLE_CONFIG.BILL_CATEGORIES.find(c => c.id === cat)?.name || cat
    );

    const barChartData = {
        labels: categoryLabels.slice(0, 6),
        datasets: [{
            label: 'Amount',
            data: Object.values(categoryExpenses).slice(0, 6),
            backgroundColor: ['#6366f1', '#8b5cf6', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6'],
            borderRadius: 4
        }]
    };

    const barChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#64748b' } },
            y: { grid: { color: 'rgba(255, 255, 255, 0.05)' }, ticks: { color: '#64748b', callback: v => '₹' + (v / 1000) + 'K' } }
        }
    };

    const getActionIcon = (action) => {
        switch (action) {
            case 'CREATE': return <Plus size={14} />;
            case 'UPDATE': return <TrendingUp size={14} />;
            case 'DELETE': return <TrendingDown size={14} />;
            case 'MARK_PAID': return <Wallet size={14} />;
            default: return <FileText size={14} />;
        }
    };

    const getActionColor = (action) => {
        switch (action) {
            case 'CREATE': return 'badge-success';
            case 'UPDATE': return 'badge-info';
            case 'DELETE': return 'badge-danger';
            case 'MARK_PAID': return 'badge-primary';
            default: return 'badge-default';
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="page-subtitle">Welcome back! Here's your complete financial overview.</p>
                </div>
                <div className="flex gap-3">
                    <Link to="/bills" className="btn btn-secondary">
                        <Receipt size={18} />
                        New Bill
                    </Link>
                    <Link to="/staff" className="btn btn-primary">
                        <GraduationCap size={18} />
                        Pay Salary
                    </Link>
                </div>
            </div>

            {/* Main Stats Grid */}
            <div className="stats-grid stagger">
                <div className="stat-card">
                    <div className="stat-icon purple"><Building2 size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Centers</div>
                        <div className="stat-value">{stats?.totalCenters || 0}</div>
                        <div className="stat-change positive">
                            <TrendingUp size={14} /> {stats?.activeCenters || 0} Active
                        </div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon green"><IndianRupee size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Expenses</div>
                        <div className="stat-value">{formatCurrency(stats?.totalExpenses || 0)}</div>
                        <div className="stat-change positive">
                            <TrendingUp size={14} /> All Bills
                        </div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon orange"><Clock size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pending Bills</div>
                        <div className="stat-value">{stats?.pendingBills || 0}</div>
                        <div className="stat-change negative">
                            <AlertCircle size={14} /> {formatCurrency(stats?.pendingAmount || 0)}
                        </div>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon blue"><GraduationCap size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Staff Payroll</div>
                        <div className="stat-value">{formatCurrency(staffStats.monthlyPayroll)}</div>
                        <div className="stat-change negative">
                            <Users size={14} /> {staffStats.pending} Pending
                        </div>
                    </div>
                </div>
            </div>

            {/* Secondary Stats */}
            <div className="quick-stats mt-4 stagger">
                <Link to="/vendors" className="quick-stat-card">
                    <Users size={20} />
                    <span className="quick-stat-value">{quickStats.vendors || 0}</span>
                    <span className="quick-stat-label">Vendors</span>
                </Link>
                <Link to="/landlords" className="quick-stat-card">
                    <Home size={20} />
                    <span className="quick-stat-value">{quickStats.landlords || 0}</span>
                    <span className="quick-stat-label">Landlords</span>
                </Link>
                <Link to="/staff" className="quick-stat-card">
                    <GraduationCap size={20} />
                    <span className="quick-stat-value">{staffStats.total}</span>
                    <span className="quick-stat-label">Staff</span>
                </Link>
                <Link to="/payments" className="quick-stat-card">
                    <CreditCard size={20} />
                    <span className="quick-stat-value">{quickStats.totalPayments || 0}</span>
                    <span className="quick-stat-label">Payments</span>
                </Link>
                <div className="quick-stat-card highlight">
                    <Wallet size={20} />
                    <span className="quick-stat-value">{formatCurrency(quickStats.totalPaid || 0)}</span>
                    <span className="quick-stat-label">Total Paid</span>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid-2 mt-6">
                <div className="card">
                    <div className="card-header">
                        <div>
                            <h3 className="card-title">Monthly Expenses</h3>
                            <p className="card-subtitle">Last 6 months trend</p>
                        </div>
                        <Link to="/comparison" className="btn btn-ghost btn-sm">
                            View All <ArrowRight size={14} />
                        </Link>
                    </div>
                    <div className="chart-container">
                        <Line data={lineChartData} options={lineChartOptions} />
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <div>
                            <h3 className="card-title">Center-wise Expenses</h3>
                            <p className="card-subtitle">Where is the money going?</p>
                        </div>
                        <Link to="/comparison" className="btn btn-ghost btn-sm">
                            Compare <ArrowRight size={14} />
                        </Link>
                    </div>
                    <div className="chart-container">
                        {centerExpenses.length > 0 ? (
                            <Doughnut data={doughnutData} options={doughnutOptions} />
                        ) : (
                            <div className="empty-state">
                                <p className="text-muted">No expense data yet</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Category Breakdown */}
            <div className="card mt-6">
                <div className="card-header">
                    <div>
                        <h3 className="card-title">Category Breakdown</h3>
                        <p className="card-subtitle">Expenses by category</p>
                    </div>
                </div>
                <div className="chart-container">
                    {Object.keys(categoryExpenses).length > 0 ? (
                        <Bar data={barChartData} options={barChartOptions} />
                    ) : (
                        <div className="empty-state">
                            <p className="text-muted">No category data yet</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Row */}
            <div className="grid-2 mt-6">
                {/* Pending Bills */}
                <div className="card">
                    <div className="card-header">
                        <div>
                            <h3 className="card-title">Pending Bills</h3>
                            <p className="card-subtitle">Bills awaiting payment</p>
                        </div>
                        <Link to="/bills" className="btn btn-ghost btn-sm">
                            View All <ArrowRight size={14} />
                        </Link>
                    </div>

                    {pendingBills.length > 0 ? (
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Description</th>
                                        <th>Amount</th>
                                        <th>Due Date</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingBills.map(bill => {
                                        const isOverdue = bill.dueDate && new Date(bill.dueDate) < new Date();
                                        return (
                                            <tr key={bill.id}>
                                                <td>{bill.description || bill.category}</td>
                                                <td>{formatCurrency(bill.total)}</td>
                                                <td>{bill.dueDate || '-'}</td>
                                                <td>
                                                    <span className={`badge ${isOverdue ? 'badge-danger' : 'badge-warning'}`}>
                                                        {isOverdue ? 'Overdue' : 'Pending'}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <Receipt size={40} />
                            <p className="text-muted mt-4">No pending bills! 🎉</p>
                        </div>
                    )}
                </div>

                {/* Recent Activity */}
                <div className="card">
                    <div className="card-header">
                        <div>
                            <h3 className="card-title">Recent Activity</h3>
                            <p className="card-subtitle">Latest changes in the system</p>
                        </div>
                        <Link to="/audit" className="btn btn-ghost btn-sm">
                            View All <ArrowRight size={14} />
                        </Link>
                    </div>

                    {recentActivity.length > 0 ? (
                        <div className="activity-list">
                            {recentActivity.map(activity => (
                                <div key={activity.id} className="activity-item">
                                    <div className={`activity-icon ${getActionColor(activity.action)}`}>
                                        {getActionIcon(activity.action)}
                                    </div>
                                    <div className="activity-content">
                                        <div className="activity-text">
                                            <strong>{activity.user}</strong> {activity.action.toLowerCase()} in <strong>{activity.module}</strong>
                                        </div>
                                        <div className="activity-time">{formatDateTime(activity.timestamp)}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <Clock size={40} />
                            <p className="text-muted mt-4">No recent activity</p>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
        .quick-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 16px;
        }
        
        .quick-stat-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 16px;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          text-decoration: none;
          transition: all var(--transition-fast);
          color: var(--text-secondary);
        }
        
        .quick-stat-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-2px);
        }
        
        .quick-stat-card.highlight {
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%);
          border-color: var(--accent-primary);
        }
        
        .quick-stat-value {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
          margin: 8px 0 4px;
        }
        
        .quick-stat-label {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        
        .activity-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-height: 400px;
          overflow-y: auto;
        }
        
        .activity-item {
          display: flex;
          gap: 12px;
          padding: 12px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          transition: all var(--transition-fast);
        }
        
        .activity-item:hover {
          background: var(--bg-card-hover);
        }
        
        .activity-icon {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        
        .activity-content {
          flex: 1;
        }
        
        .activity-text {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }
        
        .activity-text strong {
          color: var(--text-primary);
        }
        
        .activity-time {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-top: 4px;
        }
      `}</style>
        </div>
    );
};

export default Dashboard;
