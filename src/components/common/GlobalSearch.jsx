import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, X, Building2, Users, Home, Receipt, CreditCard,
    FileText, BarChart3, Settings, Calendar, ArrowRight
} from 'lucide-react';
import { billsApi, vendorsApi, landlordsApi, staffApi, centersApi, paymentsApi } from '../../services/dataService';

const GlobalSearch = ({ isOpen, onClose }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (isOpen) {
            inputRef.current?.focus();
            setQuery('');
            setResults([]);
            setSelectedIndex(0);
        }
    }, [isOpen]);

    useEffect(() => {
        if (!query.trim()) {
            setResults(getQuickLinks());
            return;
        }

        const searchResults = performSearch(query.toLowerCase());
        setResults(searchResults);
        setSelectedIndex(0);
    }, [query]);

    const getQuickLinks = () => [
        { type: 'page', icon: Building2, title: 'Centers', path: '/centers', subtitle: 'Manage centers' },
        { type: 'page', icon: Receipt, title: 'Bills', path: '/bills', subtitle: 'View all bills' },
        { type: 'page', icon: CreditCard, title: 'Payments', path: '/payments', subtitle: 'Payment records' },
        { type: 'page', icon: Users, title: 'Staff', path: '/staff', subtitle: 'Teachers Salaries' },
        { type: 'page', icon: Calendar, title: 'Calendar', path: '/calendar', subtitle: 'View schedule' },
        { type: 'page', icon: Settings, title: 'Admin Settings', path: '/admin-settings', subtitle: 'Configure app' },
    ];

    const performSearch = (searchQuery) => {
        const allResults = [];

        // Search Centers
        const centers = centersApi.getAll().filter(c =>
            c.name?.toLowerCase().includes(searchQuery) ||
            c.city?.toLowerCase().includes(searchQuery)
        );
        centers.forEach(c => allResults.push({
            type: 'center', icon: Building2, title: c.name,
            subtitle: c.city || 'Center', path: '/centers', data: c
        }));

        // Search Vendors
        const vendors = vendorsApi.getAll().filter(v =>
            v.name?.toLowerCase().includes(searchQuery) ||
            v.category?.toLowerCase().includes(searchQuery)
        );
        vendors.forEach(v => allResults.push({
            type: 'vendor', icon: Users, title: v.name,
            subtitle: v.category || 'Vendor', path: '/vendors', data: v
        }));

        // Search Bills
        const bills = billsApi.getAll().filter(b =>
            b.billNumber?.toLowerCase().includes(searchQuery) ||
            b.vendorName?.toLowerCase().includes(searchQuery) ||
            b.category?.toLowerCase().includes(searchQuery)
        );
        bills.forEach(b => allResults.push({
            type: 'bill', icon: Receipt, title: `Bill: ${b.billNumber || b.id}`,
            subtitle: `${b.vendorName} - ₹${b.total}`, path: '/bills', data: b
        }));

        // Search Staff
        const staff = staffApi.getAll().filter(s =>
            s.name?.toLowerCase().includes(searchQuery) ||
            s.designation?.toLowerCase().includes(searchQuery)
        );
        staff.forEach(s => allResults.push({
            type: 'staff', icon: Users, title: s.name,
            subtitle: s.designation || 'Staff', path: '/staff', data: s
        }));

        // Search Landlords
        const landlords = landlordsApi.getAll().filter(l =>
            l.name?.toLowerCase().includes(searchQuery) ||
            l.propertyName?.toLowerCase().includes(searchQuery)
        );
        landlords.forEach(l => allResults.push({
            type: 'landlord', icon: Home, title: l.name,
            subtitle: l.propertyName || 'Landlord', path: '/landlords', data: l
        }));

        return allResults.slice(0, 10);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(i => Math.min(i + 1, results.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(i => Math.max(i - 1, 0));
        } else if (e.key === 'Enter' && results[selectedIndex]) {
            handleSelect(results[selectedIndex]);
        } else if (e.key === 'Escape') {
            onClose();
        }
    };

    const handleSelect = (result) => {
        navigate(result.path);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="global-search-overlay" onClick={onClose}>
            <div className="global-search-modal" onClick={e => e.stopPropagation()}>
                <div className="global-search-header">
                    <Search size={20} className="search-icon" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Search bills, vendors, centers, staff..."
                        className="global-search-input"
                    />
                    <div className="search-shortcut">
                        <kbd>ESC</kbd>
                    </div>
                    <button className="search-close" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <div className="global-search-results">
                    {!query && <div className="search-section-title">Quick Links</div>}
                    {query && results.length === 0 && (
                        <div className="search-empty">
                            <p>No results found for "{query}"</p>
                        </div>
                    )}
                    {results.map((result, index) => (
                        <div
                            key={index}
                            className={`search-result-item ${selectedIndex === index ? 'selected' : ''}`}
                            onClick={() => handleSelect(result)}
                            onMouseEnter={() => setSelectedIndex(index)}
                        >
                            <div className="search-result-icon">
                                <result.icon size={18} />
                            </div>
                            <div className="search-result-content">
                                <div className="search-result-title">{result.title}</div>
                                <div className="search-result-subtitle">{result.subtitle}</div>
                            </div>
                            <ArrowRight size={16} className="search-result-arrow" />
                        </div>
                    ))}
                </div>

                <div className="global-search-footer">
                    <span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
                    <span><kbd>Enter</kbd> to select</span>
                    <span><kbd>Esc</kbd> to close</span>
                </div>
            </div>

            <style>{`
                .global-search-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(0,0,0,0.6);
                    backdrop-filter: blur(4px);
                    z-index: 9999;
                    display: flex;
                    align-items: flex-start;
                    justify-content: center;
                    padding-top: 10vh;
                    animation: fadeIn 0.15s ease;
                }
                
                .global-search-modal {
                    width: 100%;
                    max-width: 600px;
                    background: linear-gradient(145deg, rgba(30,41,59,0.98), rgba(15,23,42,0.98));
                    border: 1px solid rgba(99,102,241,0.3);
                    border-radius: 16px;
                    box-shadow: 0 25px 50px rgba(0,0,0,0.5);
                    overflow: hidden;
                    animation: slideDown 0.2s ease;
                }
                
                @keyframes slideDown {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                
                .global-search-header {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 16px 20px;
                    border-bottom: 1px solid rgba(255,255,255,0.1);
                }
                
                .search-icon {
                    color: rgba(255,255,255,0.5);
                }
                
                .global-search-input {
                    flex: 1;
                    background: transparent;
                    border: none;
                    font-size: 1.1rem;
                    color: white;
                    outline: none;
                }
                
                .global-search-input::placeholder {
                    color: rgba(255,255,255,0.4);
                }
                
                .search-shortcut kbd {
                    background: rgba(255,255,255,0.1);
                    padding: 4px 8px;
                    border-radius: 4px;
                    font-size: 11px;
                    color: rgba(255,255,255,0.5);
                }
                
                .search-close {
                    background: transparent;
                    border: none;
                    color: rgba(255,255,255,0.5);
                    cursor: pointer;
                    padding: 4px;
                }
                
                .global-search-results {
                    max-height: 400px;
                    overflow-y: auto;
                    padding: 8px;
                }
                
                .search-section-title {
                    padding: 8px 12px;
                    font-size: 11px;
                    font-weight: 600;
                    text-transform: uppercase;
                    color: rgba(255,255,255,0.4);
                    letter-spacing: 0.5px;
                }
                
                .search-empty {
                    padding: 40px;
                    text-align: center;
                    color: rgba(255,255,255,0.5);
                }
                
                .search-result-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 16px;
                    border-radius: 10px;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }
                
                .search-result-item:hover,
                .search-result-item.selected {
                    background: rgba(99,102,241,0.2);
                }
                
                .search-result-icon {
                    width: 36px;
                    height: 36px;
                    background: rgba(99,102,241,0.2);
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #a855f7;
                }
                
                .search-result-content {
                    flex: 1;
                }
                
                .search-result-title {
                    font-weight: 500;
                    color: white;
                }
                
                .search-result-subtitle {
                    font-size: 12px;
                    color: rgba(255,255,255,0.5);
                }
                
                .search-result-arrow {
                    color: rgba(255,255,255,0.3);
                }
                
                .global-search-footer {
                    display: flex;
                    gap: 16px;
                    padding: 12px 20px;
                    border-top: 1px solid rgba(255,255,255,0.1);
                    font-size: 12px;
                    color: rgba(255,255,255,0.4);
                }
                
                .global-search-footer kbd {
                    background: rgba(255,255,255,0.1);
                    padding: 2px 6px;
                    border-radius: 4px;
                    margin-right: 4px;
                }
            `}</style>
        </div>
    );
};

export default GlobalSearch;
