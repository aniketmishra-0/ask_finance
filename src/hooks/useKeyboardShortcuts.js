import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const useKeyboardShortcuts = (handlers = {}) => {
    const navigate = useNavigate();

    const handleKeyDown = useCallback((e) => {
        // Ignore if typing in input/textarea
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
            // Only allow Escape
            if (e.key !== 'Escape') return;
        }

        const key = e.key.toLowerCase();
        const ctrl = e.ctrlKey || e.metaKey;
        const shift = e.shiftKey;
        const alt = e.altKey;

        // Ctrl+K - Open search
        if (ctrl && key === 'k') {
            e.preventDefault();
            handlers.onSearch?.();
            return;
        }

        // Ctrl+N - New item
        if (ctrl && key === 'n') {
            e.preventDefault();
            handlers.onNew?.();
            return;
        }

        // Escape - Close modal/search
        if (key === 'escape') {
            handlers.onEscape?.();
            return;
        }

        // Ctrl+/ - Show shortcuts help
        if (ctrl && key === '/') {
            e.preventDefault();
            handlers.onShowHelp?.();
            return;
        }

        // Navigation shortcuts (Alt + key)
        if (alt) {
            switch (key) {
                case 'd':
                    e.preventDefault();
                    navigate('/');
                    break;
                case 'c':
                    e.preventDefault();
                    navigate('/centers');
                    break;
                case 'b':
                    e.preventDefault();
                    navigate('/bills');
                    break;
                case 'p':
                    e.preventDefault();
                    navigate('/payments');
                    break;
                case 's':
                    e.preventDefault();
                    navigate('/staff');
                    break;
                case 'v':
                    e.preventDefault();
                    navigate('/vendors');
                    break;
                case 'l':
                    e.preventDefault();
                    navigate('/calendar');
                    break;
                default:
                    break;
            }
        }

        // Arrow keys for table navigation
        if (!ctrl && !alt && !shift) {
            switch (key) {
                case 'arrowdown':
                    handlers.onArrowDown?.();
                    break;
                case 'arrowup':
                    handlers.onArrowUp?.();
                    break;
                case 'enter':
                    handlers.onEnter?.();
                    break;
                default:
                    break;
            }
        }
    }, [handlers, navigate]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    return null;
};

// Shortcuts Help Component
export const ShortcutsHelp = ({ isOpen, onClose }) => {
    if (!isOpen) return null;

    const shortcuts = [
        {
            category: 'General', items: [
                { keys: ['Ctrl', 'K'], description: 'Open search' },
                { keys: ['Ctrl', 'N'], description: 'New item' },
                { keys: ['Ctrl', '/'], description: 'Show shortcuts' },
                { keys: ['Esc'], description: 'Close modal' },
            ]
        },
        {
            category: 'Navigation', items: [
                { keys: ['Alt', 'D'], description: 'Go to Dashboard' },
                { keys: ['Alt', 'C'], description: 'Go to Centers' },
                { keys: ['Alt', 'B'], description: 'Go to Bills' },
                { keys: ['Alt', 'P'], description: 'Go to Payments' },
                { keys: ['Alt', 'S'], description: 'Go to Staff' },
                { keys: ['Alt', 'V'], description: 'Go to Vendors' },
                { keys: ['Alt', 'L'], description: 'Go to Calendar' },
            ]
        },
    ];

    return (
        <div className="shortcuts-overlay" onClick={onClose}>
            <div className="shortcuts-modal" onClick={e => e.stopPropagation()}>
                <h2>⌨️ Keyboard Shortcuts</h2>
                {shortcuts.map((section, idx) => (
                    <div key={idx} className="shortcuts-section">
                        <h3>{section.category}</h3>
                        <div className="shortcuts-list">
                            {section.items.map((item, i) => (
                                <div key={i} className="shortcut-item">
                                    <div className="shortcut-keys">
                                        {item.keys.map((key, k) => (
                                            <kbd key={k}>{key}</kbd>
                                        ))}
                                    </div>
                                    <span>{item.description}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
                <button className="btn btn-primary" onClick={onClose} style={{ width: '100%', marginTop: '20px' }}>
                    Got it!
                </button>
            </div>

            <style>{`
                .shortcuts-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(0,0,0,0.7);
                    z-index: 9999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                
                .shortcuts-modal {
                    background: linear-gradient(145deg, rgba(30,41,59,0.98), rgba(15,23,42,0.98));
                    border: 1px solid rgba(99,102,241,0.3);
                    border-radius: 16px;
                    padding: 24px;
                    max-width: 500px;
                    width: 90%;
                }
                
                .shortcuts-modal h2 {
                    margin-bottom: 20px;
                    font-size: 1.3rem;
                }
                
                .shortcuts-section {
                    margin-bottom: 20px;
                }
                
                .shortcuts-section h3 {
                    font-size: 12px;
                    text-transform: uppercase;
                    color: rgba(255,255,255,0.5);
                    margin-bottom: 12px;
                }
                
                .shortcuts-list {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                
                .shortcut-item {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 8px 12px;
                    background: rgba(255,255,255,0.03);
                    border-radius: 8px;
                }
                
                .shortcut-keys {
                    display: flex;
                    gap: 4px;
                }
                
                .shortcut-keys kbd {
                    background: rgba(99,102,241,0.2);
                    padding: 4px 10px;
                    border-radius: 6px;
                    font-size: 12px;
                    font-weight: 600;
                    color: #a855f7;
                }
            `}</style>
        </div>
    );
};

export default useKeyboardShortcuts;
