import { useState, useEffect, useCallback } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../App';
import { useTheme } from '../../context/ThemeContext';
import GlobalSearch from './GlobalSearch';
import {
    LayoutDashboard,
    Building2,
    Users,
    Home,
    Receipt,
    CreditCard,
    FileText,
    BarChart3,
    ClipboardList,
    Settings,
    LogOut,
    Menu,
    X,
    Search,
    Wallet,
    Bell,
    ChevronDown,
    GraduationCap,
    Sun,
    Moon,
    Sparkles,
    Calendar,
    PiggyBank,
    Command
} from 'lucide-react';

const Layout = ({ children }) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                setSearchOpen(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const navItems = [
        {
            section: 'Main',
            items: [
                { path: '/', label: 'Dashboard', icon: LayoutDashboard },
                { path: '/centers', label: 'Centers', icon: Building2 },
            ]
        },
        {
            section: 'Management',
            items: [
                { path: '/vendors', label: 'Vendors', icon: Users },
                { path: '/landlords', label: 'Landlords', icon: Home },
                { path: '/staff', label: 'Staff & Teachers', icon: GraduationCap },
                { path: '/bills', label: 'Bills', icon: Receipt },
                { path: '/payments', label: 'Payments', icon: CreditCard },
                { path: '/documents', label: 'Documents', icon: FileText },
            ]
        },
        {
            section: 'Analytics',
            items: [
                { path: '/budget', label: 'Budget', icon: PiggyBank },
                { path: '/comparison', label: 'Comparison', icon: BarChart3 },
                { path: '/audit', label: 'Audit Trail', icon: ClipboardList },
            ]
        },
        {
            section: 'System',
            items: [
                { path: '/admin-settings', label: 'Admin Settings', icon: Settings },
                { path: '/settings', label: 'Settings', icon: Settings },
            ]
        }
    ];

    const getPageTitle = () => {
        const flatItems = navItems.flatMap(section => section.items);
        const currentItem = flatItems.find(item => item.path === location.pathname);
        return currentItem ? currentItem.label : 'Finance Dashboard';
    };

    return (
        <div className="app-layout">
            {/* Sidebar Overlay for Mobile */}
            <div
                className={`sidebar-overlay ${sidebarOpen ? 'visible' : ''}`}
                onClick={() => setSidebarOpen(false)}
            />

            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <div className="sidebar-logo-icon">
                            <Wallet size={24} />
                        </div>
                        <div>
                            <div className="sidebar-logo-text">ASK Finance</div>
                            <div className="sidebar-logo-subtitle">Alakh Sir Kendra</div>
                        </div>
                    </div>
                    <button className="sidebar-close-btn" onClick={() => setSidebarOpen(false)}>
                        <X size={20} />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {navItems.map((section, idx) => (
                        <div key={idx} className="sidebar-nav-section">
                            <div className="sidebar-nav-title">{section.section}</div>
                            {section.items.map((item) => (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    className={({ isActive }) =>
                                        `sidebar-nav-item ${isActive ? 'active' : ''}`
                                    }
                                    onClick={() => setSidebarOpen(false)}
                                >
                                    <item.icon size={20} />
                                    <span>{item.label}</span>
                                </NavLink>
                            ))}
                        </div>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-user">
                        <div className="sidebar-user-avatar">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="sidebar-user-info">
                            <div className="sidebar-user-name">{user?.name || 'User'}</div>
                            <div className="sidebar-user-role">{user?.role || 'Member'}</div>
                        </div>
                        <button
                            className="btn-icon btn-ghost"
                            onClick={logout}
                            title="Logout"
                        >
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Header */}
            <header className="header">
                <div className="header-left">
                    <button
                        className="header-menu-btn"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>

                    <div className="header-search" onClick={() => setSearchOpen(true)} style={{ cursor: 'pointer' }}>
                        <Search size={18} />
                        <span className="header-search-placeholder">Search... <kbd>Ctrl+K</kbd></span>
                    </div>
                </div>

                <div className="header-right">
                    {/* Quick Theme Toggle for Header */}
                    <button
                        className="header-icon-btn theme-btn"
                        onClick={toggleTheme}
                        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                    >
                        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                    </button>

                    <button className="header-icon-btn notification-btn">
                        <Bell size={20} />
                        <span className="notification-dot"></span>
                    </button>

                    <div className="header-user-menu">
                        <button className="header-user-btn">
                            <div className="header-user-avatar">
                                {user?.name?.charAt(0) || 'U'}
                            </div>
                            <span className="header-user-name">{user?.name?.split(' ')[0] || 'User'}</span>
                            <ChevronDown size={16} />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="main-content">
                {children}
            </main>

            {/* Global Search Modal */}
            <GlobalSearch isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        </div>
    );
};

export default Layout;
