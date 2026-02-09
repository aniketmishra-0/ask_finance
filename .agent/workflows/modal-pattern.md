---
description: How to create and structure modals in the Finance Dashboard
---

# Modal Pattern Guide

All modals in this application follow a consistent structure. Use this guide when creating new modals.

## Standard Modal Structure

```jsx
<div className={`modal-overlay ${showModal ? 'open' : ''}`} onClick={handleCloseModal}>
    <div className="modal lg" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
            <h2 className="modal-title">{editing ? 'Edit Item' : 'Add New Item'}</h2>
            <button className="modal-close" onClick={handleCloseModal}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
            {/* Body */}
            <div className="modal-body">
                {/* For large forms with many fields, use tabs */}
                {/* For simple forms (5-8 fields), use form-rows directly */}
                
                <div className="form-row">
                    <div className="form-group">
                        <label className="form-label required">Field Name</label>
                        <input type="text" className="form-input" />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Field Name</label>
                        <select className="form-select">...</select>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : (editing ? 'Update' : 'Add')}
                </button>
            </div>
        </form>
    </div>
</div>
```

## When to Use Tabs

Use tabs (like in Staff.jsx) when:
- Form has **10+ fields**
- Fields can be grouped into logical sections (Personal, Bank, Documents, etc.)

Tab Structure:
```jsx
<div className="modal-tabs">
    <button type="button" onClick={() => setActiveTab('tab1')} 
        className={`modal-tab ${activeTab === 'tab1' ? 'active' : ''}`}>Tab 1</button>
    <button type="button" onClick={() => setActiveTab('tab2')} 
        className={`modal-tab ${activeTab === 'tab2' ? 'active' : ''}`}>Tab 2</button>
</div>

{activeTab === 'tab1' && (
    <div className="tab-content">
        {/* Tab 1 fields */}
    </div>
)}
```

## CSS Classes Used

| Class | Purpose |
|-------|---------|
| `modal-overlay` | Backdrop with blur effect |
| `modal` | Modal container (add `lg` for large modals) |
| `modal-header` | Title and close button row |
| `modal-body` | Scrollable content area |
| `modal-footer` | Action buttons (Cancel, Save) |
| `form-row` | Two-column layout for form fields |
| `form-group` | Individual field container |
| `form-label` | Label (add `required` for asterisk) |
| `form-input` | Text input styling |
| `form-select` | Dropdown styling |
| `form-section` | Grouped section with border |
| `modal-tabs` | Tab navigation container |
| `modal-tab` | Individual tab button |

## State Pattern

```jsx
const [showModal, setShowModal] = useState(false);
const [editingItem, setEditingItem] = useState(null);
const [saving, setSaving] = useState(false);
const [formData, setFormData] = useState({...});

// For tabbed modals
const [activeTab, setActiveTab] = useState('personal');

const resetForm = () => {
    setFormData({...initialState});
    setEditingItem(null);
    setActiveTab('personal'); // Reset tab on close
};

const handleOpenModal = (item = null) => {
    if (item) {
        setEditingItem(item);
        setFormData({...item});
    } else {
        resetForm();
    }
    setActiveTab('personal');
    setShowModal(true);
};

const handleCloseModal = () => {
    setShowModal(false);
    resetForm();
};
```

## Reference Files

- **Staff.jsx** - Example with Tabs (Personal, Bank, Documents)
- **Bills.jsx** - Standard modal without tabs
- **Centers.jsx** - Simple modal with view modal
- **index.css** - All modal CSS styles (lines 950-1100)
