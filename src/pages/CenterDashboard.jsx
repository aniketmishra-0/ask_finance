import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Building2, ArrowLeft, Receipt, CreditCard, Users,
    TrendingUp, TrendingDown, Calendar, CheckCircle, Clock,
    AlertCircle, Download, FileText
} from 'lucide-react';
import { billsApi, centersApi, vendorsApi, staffApi, landlordsApi, paymentsApi } from '../services/dataService';
import { formatCurrency, formatDate } from '../config/googleConfig';
import { ExpenseTrendChart, CategoryPieChart, PaymentStatusChart } from '../components/charts/DashboardCharts';
import { exportToExcel } from '../utils/exportUtils';

const CenterDashboard = () => {
    const { centerId } = useParams();
    const navigate = useNavigate();
    const [center, setCenter] = useState(null);
    const [bills, setBills] = useState([]);
    const [payments, setPayments] = useState([]);
    const [vendors, setVendors] = useState([]);
    const [staff, setStaff] = useState([]);
    const [landlords, setLandlords] = useState([]);
    const [dateRange, setDateRange] = useState('all');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, [centerId]);

    const loadData = () => {
        const allCenters = centersApi.getAll();
        const currentCenter = allCenters.find(c => c.id === centerId);

        if (!currentCenter) {
            navigate('/centers');
            return;
        }

        setCenter(currentCenter);
        setBills(billsApi.getAll().filter(b => b.centerId === centerId));
        setPayments(paymentsApi.getAll().filter(p => p.centerId === centerId));
        setVendors(vendorsApi.getAll().filter(v => v.centerId === centerId));
        setStaff(staffApi.getAll().filter(s => s.centerId === centerId));
        setLandlords(landlordsApi.getAll().filter(l => l.centerId === centerId));
        setLoading(false);
    };

    // Filter bills by date range
    const filterByDate = (items) => {
        if (dateRange === 'all') return items;

        const now = new Date();
        const filterDate = new Date();

        switch (dateRange) {
            case 'month':
                filterDate.setMonth(now.getMonth() - 1);
                break;
            case 'quarter':
                filterDate.setMonth(now.getMonth() - 3);
                break;
            case 'year':
                filterDate.setFullYear(now.getFullYear() - 1);
                break;
            default:
                return items;
        }

        return items.filter(item => {
            const itemDate = new Date(item.billDate || item.paidDate || item.createdAt);
            return itemDate >= filterDate;
        });
    };

    const filteredBills = filterByDate(bills);
    const filteredPayments = filterByDate(payments);

    // Calculate stats
    const stats = {
        totalBills: filteredBills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0),
        paidBills: filteredBills.filter(b => b.status === 'paid').reduce((sum, b) => sum + parseFloat(b.total || 0), 0),
        pendingBills: filteredBills.filter(b => b.status === 'pending').reduce((sum, b) => sum + parseFloat(b.total || 0), 0),
        totalPayments: filteredPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
        vendorCount: vendors.length,
        staffCount: staff.length,
        landlordCount: landlords.length,
        overdueBills: filteredBills.filter(b => b.status === 'pending' && b.dueDate && new Date(b.dueDate) < new Date()).length,
        monthlySalary: staff.reduce((sum, s) => sum + parseFloat(s.salary || 0), 0)
    };

    // Prepare chart data
    const categoryData = Object.entries(
        filteredBills.reduce((acc, bill) => {
            acc[bill.category || 'Other'] = (acc[bill.category || 'Other'] || 0) + parseFloat(bill.total || 0);
            return acc;
        }, {})
    ).map(([name, value]) => ({ name, value }));

    const paymentStatusData = [
        { name: 'Paid', value: stats.paidBills, color: '#10b981' },
        { name: 'Pending', value: stats.pendingBills, color: '#f59e0b' }
    ];

    // Monthly trend data
    const getMonthlyTrend = () => {
        const months = [];
        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const monthName = date.toLocaleString('default', { month: 'short' });

            const monthBills = bills.filter(b => b.billDate?.startsWith(monthKey));
            const expense = monthBills.reduce((sum, b) => sum + parseFloat(b.total || 0), 0);

            months.push({ month: monthName, expense });
        }
        return months;
    };

    const handleExportReport = () => {
        const reportData = filteredBills.map(bill => ({
            'Date': bill.billDate,
            'Description': bill.description,
            'Category': bill.category,
            'Amount': bill.amount,
            'GST': bill.gstAmount,
            'Total': bill.total,
            'Status': bill.status,
            'Due Date': bill.dueDate,
            'Vendor': vendors.find(v => v.id === bill.vendorId)?.name || '-'
        }));

        exportToExcel(reportData, `${center?.name}_report`);
    };

    if (loading) {
        return (
            <div className="page-container flex items-center justify-center" style={{ minHeight: '50vh' }}>
                <div className="loading-spinner" style={{ width: 48, height: 48 }}></div>
            </div>
        );
    }

    return (
        <div className="page-container">
            {/* Header */}
            <div className="page-header">
                <div className="flex items-center gap-4">
                    <button
                        className="btn-icon btn-ghost"
                        onClick={() => navigate('/centers')}
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="page-title">{center?.name}</h1>
                        <p className="page-subtitle">{center?.city} - Center Dashboard</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <select
                        className="form-select"
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value)}
                        style={{ width: 160 }}
                    >
                        <option value="all">All Time</option>
                        <option value="month">Last Month</option>
                        <option value="quarter">Last Quarter</option>
                        <option value="year">Last Year</option>
                    </select>
                    <button className="btn btn-secondary" onClick={handleExportReport}>
                        <Download size={18} />
                        Export Report
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid mb-6">
                <div className="stat-card">
                    <div className="stat-icon purple"><Receipt size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Total Expenses</div>
                        <div className="stat-value">{formatCurrency(stats.totalBills)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><CheckCircle size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Paid</div>
                        <div className="stat-value">{formatCurrency(stats.paidBills)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Clock size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Pending</div>
                        <div className="stat-value">{formatCurrency(stats.pendingBills)}</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red"><AlertCircle size={24} /></div>
                    <div className="stat-content">
                        <div className="stat-label">Overdue Bills</div>
                        <div className="stat-value">{stats.overdueBills}</div>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="card">
                    <ExpenseTrendChart data={getMonthlyTrend()} title="Expense Trend (6 Months)" />
                </div>
                <div className="card">
                    <CategoryPieChart data={categoryData} title="Expense by Category" />
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="card">
                    <div className="flex items-center gap-4">
                        <div className="stat-icon blue"><Users size={24} /></div>
                        <div>
                            <div className="text-2xl font-bold">{stats.vendorCount}</div>
                            <div className="text-muted">Vendors</div>
                        </div>
                    </div>
                </div>
                <div className="card">
                    <div className="flex items-center gap-4">
                        <div className="stat-icon purple"><Users size={24} /></div>
                        <div>
                            <div className="text-2xl font-bold">{stats.staffCount}</div>
                            <div className="text-muted">Staff Members</div>
                            <div className="text-xs text-muted">Monthly: {formatCurrency(stats.monthlySalary)}</div>
                        </div>
                    </div>
                </div>
                <div className="card">
                    <div className="flex items-center gap-4">
                        <div className="stat-icon green"><Building2 size={24} /></div>
                        <div>
                            <div className="text-2xl font-bold">{stats.landlordCount}</div>
                            <div className="text-muted">Landlords</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Bills */}
            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">Recent Bills</h3>
                    <button
                        className="btn btn-sm btn-ghost"
                        onClick={() => navigate('/bills')}
                    >
                        View All
                    </button>
                </div>
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Description</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Due Date</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredBills.slice(0, 5).map(bill => (
                                <tr key={bill.id}>
                                    <td>{bill.description}</td>
                                    <td><span className="badge badge-default">{bill.category}</span></td>
                                    <td>{formatCurrency(bill.total)}</td>
                                    <td>{bill.dueDate ? formatDate(bill.dueDate) : '-'}</td>
                                    <td>
                                        <span className={`badge ${bill.status === 'paid' ? 'badge-success' : 'badge-warning'}`}>
                                            {bill.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {filteredBills.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="text-center text-muted py-8">
                                        No bills found for this center
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <style>{`
                .chart-container {
                    position: relative;
                }
                
                .chart-title {
                    font-size: 1rem;
                    font-weight: 600;
                    margin-bottom: 16px;
                    color: rgba(255,255,255,0.9);
                }
                
                .chart-center-text {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    text-align: center;
                    pointer-events: none;
                }
                
                .chart-total-label {
                    display: block;
                    font-size: 12px;
                    color: rgba(255,255,255,0.5);
                }
                
                .chart-total-value {
                    display: block;
                    font-size: 1.2rem;
                    font-weight: 700;
                    color: #a855f7;
                }

                [data-theme="light"] .chart-title {
                    color: #1e293b;
                }
                
                [data-theme="light"] .chart-total-label {
                    color: #64748b;
                }
            `}</style>
        </div>
    );
};

export default CenterDashboard;
