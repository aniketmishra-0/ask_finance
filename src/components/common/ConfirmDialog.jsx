import { createContext, useContext, useState, useCallback } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

const ConfirmContext = createContext(null);

export const ConfirmProvider = ({ children }) => {
    const [confirmState, setConfirmState] = useState({
        isOpen: false,
        title: '',
        message: '',
        type: 'danger',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        onConfirm: null,
        onCancel: null,
    });

    const confirm = useCallback(({
        title = 'Are you sure?',
        message = 'This action cannot be undone.',
        type = 'danger',
        confirmText = 'Confirm',
        cancelText = 'Cancel',
    }) => {
        return new Promise((resolve) => {
            setConfirmState({
                isOpen: true,
                title,
                message,
                type,
                confirmText,
                cancelText,
                onConfirm: () => {
                    setConfirmState(prev => ({ ...prev, isOpen: false }));
                    resolve(true);
                },
                onCancel: () => {
                    setConfirmState(prev => ({ ...prev, isOpen: false }));
                    resolve(false);
                },
            });
        });
    }, []);

    const confirmDelete = useCallback((itemName) => {
        return confirm({
            title: 'Delete Item',
            message: `Are you sure you want to delete "${itemName}"? This action cannot be undone.`,
            type: 'danger',
            confirmText: 'Delete',
            cancelText: 'Cancel',
        });
    }, [confirm]);

    return (
        <ConfirmContext.Provider value={{ confirm, confirmDelete }}>
            {children}

            {/* Confirm Dialog */}
            <div className={`modal-overlay ${confirmState.isOpen ? 'open' : ''}`} onClick={confirmState.onCancel}>
                <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
                    <div className="confirm-modal-icon">
                        {confirmState.type === 'danger' ? (
                            <Trash2 size={28} />
                        ) : (
                            <AlertTriangle size={28} />
                        )}
                    </div>
                    <h3 className="confirm-modal-title">{confirmState.title}</h3>
                    <p className="confirm-modal-message">{confirmState.message}</p>
                    <div className="confirm-modal-actions">
                        <button
                            className="btn btn-secondary"
                            onClick={confirmState.onCancel}
                        >
                            {confirmState.cancelText}
                        </button>
                        <button
                            className={`btn ${confirmState.type === 'danger' ? 'btn-danger' : 'btn-primary'}`}
                            onClick={confirmState.onConfirm}
                        >
                            {confirmState.confirmText}
                        </button>
                    </div>
                </div>
            </div>
        </ConfirmContext.Provider>
    );
};

export const useConfirm = () => {
    const context = useContext(ConfirmContext);
    if (!context) {
        throw new Error('useConfirm must be used within a ConfirmProvider');
    }
    return context;
};

export default ConfirmProvider;
