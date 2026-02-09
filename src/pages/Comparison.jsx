import { useState, useEffect, useMemo } from 'react';
import {
    BarChart3,
    Building2,
    TrendingUp,
    TrendingDown,
    IndianRupee,
    ArrowRight,
    ArrowUpRight,
    ArrowDownRight,
    AlertTriangle,
    CheckCircle,
    Zap,
    Target,
    PieChart
} from 'lucide-react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import { analyticsApi, centersApi, billsApi } from '../services/dataService';
import { GOOGLE_CONFIG, formatCurrency } from '../config/googleConfig';
import { useToast } from '../components/common/Toast';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const Comparison = () => {
    const [centerExpenses, setCenterExpenses] = useState([]);
    const [categoryExpenses, setCategoryExpenses] = useState({});
    const [selectedCenters, setSelectedCenters] = useState([]);
    const [centers, setCenters] = useState([]);
    const toast = useToast();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = () => {
        const centersData = centersApi.getAll();
        setCenters(centersData);
        setCenterExpenses(analyticsApi.getTotalExpensesByCenter());
        setCategoryExpenses(analyticsApi.getExpensesByCategory());

        // Auto-select first 2 centers for comparison
        if (centersData.length >= 2) {
            setSelectedCenters([centersData[0].id, centersData[1].id]);
        } else if (centersData.length === 1) {
            setSelectedCenters([centersData[0].id]);
        }
    };

    const toggleCenterSelection = (centerId) => {
        if (selectedCenters.includes(centerId)) {
            if (selectedCenters.length <= 1) {
                toast.warning('Select at least one center');
                return;
            }
            setSelectedCenters(selectedCenters.filter(id => id !== centerId));
        } else {
            setSelectedCenters([...selectedCenters, centerId]);
        }
    };

    const selectAllCenters = () => {
        setSelectedCenters(centers.map(c => c.id));
        toast.info('All centers selected');
    };

    // Get comparison data for selected centers
    const getComparisonData = () => {
        return selectedCenters.map(centerId => {
            const center = centerExpenses.find(c => c.centerId === centerId);
            const categoryData = analyticsApi.getExpensesByCategory(centerId);
            return {
                ...center,
                categoryData
            };
        }).filter(c => c !== undefined);
    };

    const comparisonData = getComparisonData();

    // Sort centers by total expense
    const sortedCenters = [...centerExpenses].sort((a, b) => b.total - a.total);
    const maxExpense = sortedCenters[0]?.total || 1;

    // Advanced Analytics
    const analytics = useMemo(() => {
        if (centerExpenses.length === 0) return null;

        const totalExpense = centerExpenses.reduce((sum, c) => sum + c.total, 0);
        const avgExpense = totalExpense / centerExpenses.length;
        const highestCenter = sortedCenters[0];
        const lowestCenter = sortedCenters[sortedCenters.length - 1];
        const variance = highestCenter ? highestCenter.total - (lowestCenter?.total || 0) : 0;
        const variancePercent = lowestCenter?.total > 0
            ? ((highestCenter?.total - lowestCenter.total) / lowestCenter.total * 100).toFixed(1)
            : 0;

        // Calculate efficiency (lower is better - pending ratio)
        const efficiencyScores = centerExpenses.map(c => ({
            ...c,
            efficiency: c.total > 0 ? ((c.paid / c.total) * 100).toFixed(0) : 100,
            pendingRatio: c.total > 0 ? ((c.pending / c.total) * 100).toFixed(1) : 0
        }));

        const mostEfficient = [...efficiencyScores].sort((a, b) => b.efficiency - a.efficiency)[0];
        const leastEfficient = [...efficiencyScores].sort((a, b) => a.efficiency - b.efficiency)[0];

        // Top spending category overall
        const topCategory = Object.entries(categoryExpenses)
            .sort((a, b) => b[1] - a[1])[0];

        return {
            totalExpense,
            avgExpense,
            highestCenter,
            lowestCenter,
            variance,
            variancePercent,
            efficiencyScores,
            mostEfficient,
            leastEfficient,
            topCategory
        };
    }, [centerExpenses, categoryExpenses, sortedCenters]);

    // Bar chart for all centers
    const barChartData = {
        labels: sortedCenters.map(c => c.name),
        datasets: [
            {
                label: 'Paid',
                data: sortedCenters.map(c => c.paid),
                backgroundColor: '#10b981',
                borderRadius: 4
            },
            {
                label: 'Pending',
                data: sortedCenters.map(c => c.pending),
                backgroundColor: '#f59e0b',
                borderRadius: 4
            }
        ]
    };

    const barChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: { color: '#94a3b8' }
            },
            tooltip: {
                backgroundColor: '#1a1a25',
                titleColor: '#f8fafc',
                bodyColor: '#94a3b8',
                callbacks: {
                    label: (ctx) => `${ctx.dataset.label}: ₹${ctx.raw.toLocaleString('en-IN')}`
                }
            }
        },
        scales: {
            x: {
                stacked: true,
                grid: { display: false },
                ticks: { color: '#64748b' }
            },
            y: {
                stacked: true,
                grid: { color: 'rgba(255, 255, 255, 0.05)' },
                ticks: {
                    color: '#64748b',
                    callback: (v) => '₹' + (v / 1000) + 'K'
                }
            }
        }
    };

    // Category breakdown chart
    const categoryChartData = {
        labels: Object.keys(categoryExpenses).map(cat =>
            GOOGLE_CONFIG.BILL_CATEGORIES.find(c => c.id === cat)?.name || cat
        ),
        datasets: [{
            data: Object.values(categoryExpenses),
            backgroundColor: [
                '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
                '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6'
            ],
            borderWidth: 0
        }]
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'right',
                labels: { color: '#94a3b8', usePointStyle: true }
            },
            tooltip: {
                backgroundColor: '#1a1a25',
                callbacks: {
                    label: (ctx) => `${ctx.label}: ₹${ctx.raw.toLocaleString('en-IN')}`
                }
            }
        },
        cutout: '60%'
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Center Comparison</h1>
                    <p className="page-subtitle">Compare expenses, analyze efficiency, and identify cost optimization opportunities</p>
                </div>
                <button className="btn btn-secondary" onClick={selectAllCenters}>
                    <Building2 size={18} />
                    Select All Centers
                </button>
            </div>

            {/* Key Insights */}
            {analytics && (
                <div className="insights-grid mb-6">
                    <div className="insight-card highlight">
                        <div className="insight-icon red">
                            <TrendingUp size={20} />
                        </div>
                        <div className="insight-content">
                            <div className="insight-label">Most Expensive</div>
                            <div className="insight-value">{analytics.highestCenter?.name || '-'}</div>
                            <div className="insight-detail">
                                {formatCurrency(analytics.highestCenter?.total || 0)}
                                <span className="insight-badge red">Highest</span>
                            </div>
                        </div>
                    </div>

                    <div className="insight-card">
                        <div className="insight-icon green">
                            <TrendingDown size={20} />
                        </div>
                        <div className="insight-content">
                            <div className="insight-label">Most Economical</div>
                            <div className="insight-value">{analytics.lowestCenter?.name || '-'}</div>
                            <div className="insight-detail">
                                {formatCurrency(analytics.lowestCenter?.total || 0)}
                                <span className="insight-badge green">Lowest</span>
                            </div>
                        </div>
                    </div>

                    <div className="insight-card">
                        <div className="insight-icon purple">
                            <Target size={20} />
                        </div>
                        <div className="insight-content">
                            <div className="insight-label">Cost Variance</div>
                            <div className="insight-value">{formatCurrency(analytics.variance)}</div>
                            <div className="insight-detail">
                                {analytics.variancePercent}% difference between highest & lowest
                            </div>
                        </div>
                    </div>

                    <div className="insight-card">
                        <div className="insight-icon blue">
                            <IndianRupee size={20} />
                        </div>
                        <div className="insight-content">
                            <div className="insight-label">Average per Center</div>
                            <div className="insight-value">{formatCurrency(analytics.avgExpense)}</div>
                            <div className="insight-detail">
                                Across {centerExpenses.length} centers
                            </div>
                        </div>
                    </div>

                    <div className="insight-card">
                        <div className="insight-icon green">
                            <CheckCircle size={20} />
                        </div>
                        <div className="insight-content">
                            <div className="insight-label">Best Payment Efficiency</div>
                            <div className="insight-value">{analytics.mostEfficient?.name || '-'}</div>
                            <div className="insight-detail">
                                {analytics.mostEfficient?.efficiency}% bills paid
                                <span className="insight-badge green">Efficient</span>
                            </div>
                        </div>
                    </div>

                    <div className="insight-card">
                        <div className="insight-icon orange">
                            <AlertTriangle size={20} />
                        </div>
                        <div className="insight-content">
                            <div className="insight-label">Needs Attention</div>
                            <div className="insight-value">{analytics.leastEfficient?.name || '-'}</div>
                            <div className="insight-detail">
                                {analytics.leastEfficient?.pendingRatio}% bills pending
                                <span className="insight-badge orange">Action Needed</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Center Selection */}
            <div className="card mb-6">
                <div className="card-header">
                    <h3 className="card-title">Select Centers to Compare</h3>
                    <span className="badge badge-primary">{selectedCenters.length} selected</span>
                </div>
                <div className="center-chips">
                    {centers.map(center => {
                        const expense = centerExpenses.find(c => c.centerId === center.id);
                        return (
                            <button
                                key={center.id}
                                className={`center-chip ${selectedCenters.includes(center.id) ? 'selected' : ''}`}
                                onClick={() => toggleCenterSelection(center.id)}
                            >
                                <Building2 size={16} />
                                <span>{center.name}</span>
                                {expense && (
                                    <span className="chip-amount">{formatCurrency(expense.total)}</span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Visual Comparison */}
            <div className="grid-2 mb-6">
                {/* Bar Chart */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">All Centers - Expenses</h3>
                    </div>
                    <div className="chart-container lg">
                        {sortedCenters.length > 0 ? (
                            <Bar data={barChartData} options={barChartOptions} />
                        ) : (
                            <div className="empty-state">
                                <p className="text-muted">No expense data available</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Category Breakdown */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Overall Category Breakdown</h3>
                    </div>
                    <div className="chart-container lg">
                        {Object.keys(categoryExpenses).length > 0 ? (
                            <Doughnut data={categoryChartData} options={doughnutOptions} />
                        ) : (
                            <div className="empty-state">
                                <p className="text-muted">No category data available</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Center-wise Ranking */}
            <div className="card mb-6">
                <div className="card-header">
                    <h3 className="card-title">Center Ranking by Expense</h3>
                    <p className="card-subtitle">Which center has the most expenses?</p>
                </div>

                <div className="ranking-list">
                    {sortedCenters.map((center, index) => {
                        const efficiency = center.total > 0 ? ((center.paid / center.total) * 100).toFixed(0) : 100;
                        return (
                            <div key={center.centerId} className="ranking-item">
                                <div className="ranking-position">
                                    <span className={`rank-badge ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : ''}`}>
                                        #{index + 1}
                                    </span>
                                </div>
                                <div className="ranking-center">
                                    <h4>{center.name}</h4>
                                    <div className="ranking-bar-container">
                                        <div
                                            className="ranking-bar"
                                            style={{ width: `${(center.total / maxExpense) * 100}%` }}
                                        ></div>
                                    </div>
                                </div>
                                <div className="ranking-efficiency">
                                    <div className={`efficiency-badge ${efficiency >= 80 ? 'good' : efficiency >= 50 ? 'warn' : 'bad'}`}>
                                        <Zap size={12} />
                                        {efficiency}%
                                    </div>
                                    <span className="efficiency-label">Paid</span>
                                </div>
                                <div className="ranking-amount">
                                    <div className="total">{formatCurrency(center.total)}</div>
                                    <div className="breakdown">
                                        <span className="paid">Paid: {formatCurrency(center.paid)}</span>
                                        <span className="pending">Pending: {formatCurrency(center.pending)}</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Selected Centers Comparison */}
            {comparisonData.length > 1 && (
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Side-by-Side Comparison</h3>
                        <span className="badge badge-primary">{comparisonData.length} centers</span>
                    </div>

                    <div className="comparison-grid">
                        {comparisonData.map((center, idx) => {
                            const isHighest = center.total === Math.max(...comparisonData.map(c => c.total));
                            const isLowest = center.total === Math.min(...comparisonData.map(c => c.total));
                            const efficiency = center.total > 0 ? ((center.paid / center.total) * 100).toFixed(0) : 100;

                            return (
                                <div key={center.centerId} className={`comparison-column ${isHighest ? 'highest' : ''} ${isLowest ? 'lowest' : ''}`}>
                                    <div className="comparison-badges">
                                        {isHighest && <span className="comparison-tag red">Most Expensive</span>}
                                        {isLowest && <span className="comparison-tag green">Most Economical</span>}
                                    </div>
                                    <div className="comparison-header">
                                        <Building2 size={20} />
                                        <h4>{center.name}</h4>
                                    </div>
                                    <div className="comparison-total">
                                        {formatCurrency(center.total)}
                                    </div>
                                    <div className="comparison-efficiency">
                                        <div className="efficiency-circle" style={{ '--percent': efficiency }}>
                                            <span>{efficiency}%</span>
                                        </div>
                                        <div className="efficiency-info">
                                            <span className="efficiency-title">Payment Efficiency</span>
                                            <span className={`efficiency-status ${efficiency >= 80 ? 'good' : efficiency >= 50 ? 'warn' : 'bad'}`}>
                                                {efficiency >= 80 ? 'Excellent' : efficiency >= 50 ? 'Average' : 'Needs Improvement'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="comparison-breakdown">
                                        <div className="breakdown-item paid">
                                            <span>Paid</span>
                                            <span>{formatCurrency(center.paid)}</span>
                                        </div>
                                        <div className="breakdown-item pending">
                                            <span>Pending</span>
                                            <span>{formatCurrency(center.pending)}</span>
                                        </div>
                                    </div>
                                    <div className="comparison-categories">
                                        <h5>Top Categories</h5>
                                        {Object.entries(center.categoryData || {})
                                            .sort((a, b) => b[1] - a[1])
                                            .slice(0, 5)
                                            .map(([cat, amount]) => (
                                                <div key={cat} className="category-row">
                                                    <span>{GOOGLE_CONFIG.BILL_CATEGORIES.find(c => c.id === cat)?.name || cat}</span>
                                                    <span>{formatCurrency(amount)}</span>
                                                </div>
                                            ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <style>{`
        .insights-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 16px;
        }
        
        .insight-card {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 20px;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          transition: all 0.2s ease;
        }
        
        .insight-card:hover {
          border-color: var(--accent-primary);
          transform: translateY(-2px);
        }
        
        .insight-card.highlight {
          border-color: #ef4444;
          background: linear-gradient(135deg, rgba(239,68,68,0.1) 0%, transparent 100%);
        }
        
        .insight-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        
        .insight-icon.red { background: rgba(239,68,68,0.15); color: #ef4444; }
        .insight-icon.green { background: rgba(16,185,129,0.15); color: #10b981; }
        .insight-icon.purple { background: rgba(139,92,246,0.15); color: #8b5cf6; }
        .insight-icon.blue { background: rgba(59,130,246,0.15); color: #3b82f6; }
        .insight-icon.orange { background: rgba(249,115,22,0.15); color: #f97316; }
        
        .insight-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 4px;
        }
        
        .insight-value {
          font-size: 1.1rem;
          font-weight: 600;
          color: var(--text-primary);
        }
        
        .insight-detail {
          font-size: 0.8rem;
          color: var(--text-secondary);
          margin-top: 6px;
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        
        .insight-badge {
          display: inline-flex;
          padding: 2px 8px;
          border-radius: 100px;
          font-size: 0.65rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .insight-badge.red { background: rgba(239,68,68,0.15); color: #ef4444; }
        .insight-badge.green { background: rgba(16,185,129,0.15); color: #10b981; }
        .insight-badge.orange { background: rgba(249,115,22,0.15); color: #f97316; }
        
        .center-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          padding: 16px;
        }
        
        .center-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: var(--bg-tertiary);
          border: 2px solid var(--border-color);
          border-radius: 100px;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }
        
        .center-chip:hover {
          border-color: var(--accent-primary);
          color: var(--text-primary);
        }
        
        .center-chip.selected {
          background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%);
          border-color: transparent;
          color: white;
        }
        
        .chip-amount {
          font-size: 0.75rem;
          opacity: 0.8;
          margin-left: 4px;
        }
        
        .ranking-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding: 16px;
        }
        
        .ranking-item {
          display: flex;
          align-items: center;
          gap: 20px;
          padding: 16px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
        }
        
        .rank-badge {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--bg-card);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 0.85rem;
        }
        
        .rank-badge.gold { background: linear-gradient(135deg, #fbbf24, #f59e0b); color: #000; }
        .rank-badge.silver { background: linear-gradient(135deg, #9ca3af, #6b7280); color: #fff; }
        .rank-badge.bronze { background: linear-gradient(135deg, #d97706, #b45309); color: #fff; }
        
        .ranking-center {
          flex: 1;
        }
        
        .ranking-center h4 {
          font-size: 1rem;
          margin-bottom: 8px;
        }
        
        .ranking-bar-container {
          height: 8px;
          background: var(--bg-card);
          border-radius: 4px;
          overflow: hidden;
        }
        
        .ranking-bar {
          height: 100%;
          background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%);
          border-radius: 4px;
          transition: width 0.5s ease;
        }
        
        .ranking-efficiency {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }
        
        .efficiency-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: 100px;
          font-size: 0.8rem;
          font-weight: 600;
        }
        
        .efficiency-badge.good { background: rgba(16,185,129,0.15); color: #10b981; }
        .efficiency-badge.warn { background: rgba(249,115,22,0.15); color: #f97316; }
        .efficiency-badge.bad { background: rgba(239,68,68,0.15); color: #ef4444; }
        
        .efficiency-label {
          font-size: 0.65rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }
        
        .ranking-amount {
          text-align: right;
          min-width: 140px;
        }
        
        .ranking-amount .total {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--accent-primary);
        }
        
        .ranking-amount .breakdown {
          display: flex;
          gap: 12px;
          font-size: 0.75rem;
          margin-top: 4px;
        }
        
        .ranking-amount .paid { color: var(--success); }
        .ranking-amount .pending { color: var(--warning); }
        
        .comparison-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 24px;
          padding: 16px;
        }
        
        .comparison-column {
          background: var(--bg-tertiary);
          border-radius: var(--radius-lg);
          padding: 24px;
          position: relative;
          border: 2px solid transparent;
        }
        
        .comparison-column.highest {
          border-color: #ef4444;
        }
        
        .comparison-column.lowest {
          border-color: #10b981;
        }
        
        .comparison-badges {
          position: absolute;
          top: -12px;
          right: 16px;
        }
        
        .comparison-tag {
          padding: 4px 12px;
          border-radius: 100px;
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .comparison-tag.red { background: #ef4444; color: white; }
        .comparison-tag.green { background: #10b981; color: white; }
        
        .comparison-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
          color: var(--accent-primary);
        }
        
        .comparison-header h4 {
          font-size: 1.1rem;
        }
        
        .comparison-total {
          font-size: 2rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 16px;
        }
        
        .comparison-efficiency {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 20px;
          padding: 12px;
          background: var(--bg-card);
          border-radius: var(--radius-md);
        }
        
        .efficiency-circle {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: conic-gradient(#8b5cf6 calc(var(--percent) * 1%), var(--bg-tertiary) 0);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        
        .efficiency-circle::before {
          content: '';
          position: absolute;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: var(--bg-card);
        }
        
        .efficiency-circle span {
          position: relative;
          font-size: 0.8rem;
          font-weight: 600;
        }
        
        .efficiency-info {
          display: flex;
          flex-direction: column;
        }
        
        .efficiency-title {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        
        .efficiency-status {
          font-size: 0.85rem;
          font-weight: 600;
        }
        
        .efficiency-status.good { color: #10b981; }
        .efficiency-status.warn { color: #f97316; }
        .efficiency-status.bad { color: #ef4444; }
        
        .comparison-breakdown {
          display: flex;
          gap: 12px;
          margin-bottom: 20px;
        }
        
        .breakdown-item {
          flex: 1;
          padding: 12px;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
        }
        
        .breakdown-item.paid {
          background: rgba(16,185,129,0.1);
          color: #10b981;
        }
        
        .breakdown-item.pending {
          background: rgba(249,115,22,0.1);
          color: #f97316;
        }
        
        .breakdown-item span:first-child {
          display: block;
          font-size: 0.75rem;
          opacity: 0.8;
        }
        
        .breakdown-item span:last-child {
          font-weight: 600;
        }
        
        .comparison-categories h5 {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 12px;
          padding-bottom: 8px;
          border-bottom: 1px solid var(--border-color);
        }
        
        .category-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          font-size: 0.85rem;
          border-bottom: 1px solid var(--border-light);
        }
        
        .category-row:last-child {
          border-bottom: none;
        }
        
        .category-row span:first-child {
          color: var(--text-secondary);
        }
        
        .category-row span:last-child {
          font-weight: 500;
        }
        
        @media (max-width: 768px) {
          .insights-grid {
            grid-template-columns: 1fr;
          }
          
          .ranking-item {
            flex-wrap: wrap;
          }
          
          .ranking-amount {
            width: 100%;
            text-align: left;
            margin-top: 12px;
          }
        }
      `}</style>
        </div>
    );
};

export default Comparison;
