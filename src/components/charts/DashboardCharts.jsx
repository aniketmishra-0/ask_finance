import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, Area, AreaChart } from 'recharts';
import { formatCurrency } from '../../config/googleConfig';

const COLORS = ['#7c3aed', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#6366f1', '#8b5cf6'];

// Expense Trend Chart - Line/Area Chart
export const ExpenseTrendChart = ({ data, title = "Monthly Expense Trend" }) => {
    return (
        <div className="chart-container">
            <h3 className="chart-title">{title}</h3>
            <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="month" stroke="rgba(255,255,255,0.5)" fontSize={12} />
                    <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`} />
                    <Tooltip
                        contentStyle={{
                            background: 'rgba(30,41,59,0.95)',
                            border: '1px solid rgba(99,102,241,0.3)',
                            borderRadius: '12px',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
                        }}
                        formatter={(value) => [formatCurrency(value), 'Expense']}
                    />
                    <Area type="monotone" dataKey="expense" stroke="#7c3aed" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};

// Category Breakdown - Pie Chart
export const CategoryPieChart = ({ data, title = "Expense by Category" }) => {
    const total = data.reduce((sum, item) => sum + item.value, 0);

    return (
        <div className="chart-container">
            <h3 className="chart-title">{title}</h3>
            <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={3}
                        dataKey="value"
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            background: 'rgba(30,41,59,0.95)',
                            border: '1px solid rgba(99,102,241,0.3)',
                            borderRadius: '12px'
                        }}
                        formatter={(value) => [formatCurrency(value), 'Amount']}
                    />
                    <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(value) => <span style={{ color: 'rgba(255,255,255,0.7)' }}>{value}</span>}
                    />
                </PieChart>
            </ResponsiveContainer>
            <div className="chart-center-text">
                <span className="chart-total-label">Total</span>
                <span className="chart-total-value">{formatCurrency(total)}</span>
            </div>
        </div>
    );
};

// Center-wise Expense - Bar Chart
export const CenterBarChart = ({ data, title = "Expense by Center" }) => {
    return (
        <div className="chart-container">
            <h3 className="chart-title">{title}</h3>
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" fontSize={12} />
                    <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`} />
                    <Tooltip
                        contentStyle={{
                            background: 'rgba(30,41,59,0.95)',
                            border: '1px solid rgba(99,102,241,0.3)',
                            borderRadius: '12px'
                        }}
                        formatter={(value) => [formatCurrency(value), 'Expense']}
                    />
                    <Bar dataKey="expense" fill="#7c3aed" radius={[8, 8, 0, 0]}>
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

// Payment Status - Donut Chart
export const PaymentStatusChart = ({ data, title = "Payment Status" }) => {
    return (
        <div className="chart-container">
            <h3 className="chart-title">{title}</h3>
            <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            background: 'rgba(30,41,59,0.95)',
                            border: '1px solid rgba(99,102,241,0.3)',
                            borderRadius: '12px'
                        }}
                    />
                    <Legend />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
};

// Mini Sparkline Chart for stat cards
export const SparklineChart = ({ data, color = "#7c3aed" }) => {
    return (
        <ResponsiveContainer width="100%" height={40}>
            <LineChart data={data}>
                <Line
                    type="monotone"
                    dataKey="value"
                    stroke={color}
                    strokeWidth={2}
                    dot={false}
                />
            </LineChart>
        </ResponsiveContainer>
    );
};

export default {
    ExpenseTrendChart,
    CategoryPieChart,
    CenterBarChart,
    PaymentStatusChart,
    SparklineChart
};
