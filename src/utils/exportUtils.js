import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

// Export to Excel
export const exportToExcel = (data, filename = 'export', sheetName = 'Sheet1') => {
    try {
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();

        // Auto-size columns
        const colWidths = Object.keys(data[0] || {}).map(key => ({
            wch: Math.max(key.length, ...data.map(row => String(row[key] || '').length))
        }));
        worksheet['!cols'] = colWidths;

        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        saveAs(blob, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
        return true;
    } catch (error) {
        console.error('Export to Excel failed:', error);
        return false;
    }
};

// Export to CSV
export const exportToCSV = (data, filename = 'export') => {
    try {
        const worksheet = XLSX.utils.json_to_sheet(data);
        const csv = XLSX.utils.sheet_to_csv(worksheet);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        saveAs(blob, `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
        return true;
    } catch (error) {
        console.error('Export to CSV failed:', error);
        return false;
    }
};

// Generate PDF-style HTML for printing
export const exportToPDF = (data, title = 'Report', columns = []) => {
    const printWindow = window.open('', '_blank');

    const styles = `
        <style>
            body { font-family: 'Inter', Arial, sans-serif; padding: 40px; color: #1e293b; }
            h1 { color: #7c3aed; border-bottom: 3px solid #7c3aed; padding-bottom: 10px; }
            .meta { color: #64748b; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: linear-gradient(135deg, #7c3aed, #a855f7); color: white; padding: 12px; text-align: left; }
            td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) { background: #f8fafc; }
            tr:hover { background: #f1f5f9; }
            .footer { margin-top: 40px; text-align: center; color: #94a3b8; font-size: 12px; }
            @media print { 
                body { padding: 20px; }
                .no-print { display: none; }
            }
        </style>
    `;

    const headers = columns.length > 0 ? columns : Object.keys(data[0] || {});

    const tableRows = data.map(row =>
        `<tr>${headers.map(col => `<td>${row[col.key || col] || '-'}</td>`).join('')}</tr>`
    ).join('');

    const tableHeaders = headers.map(col =>
        `<th>${col.label || col}</th>`
    ).join('');

    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>${title}</title>
            ${styles}
        </head>
        <body>
            <h1>${title}</h1>
            <div class="meta">
                <p>Generated on: ${new Date().toLocaleString()}</p>
                <p>Total Records: ${data.length}</p>
            </div>
            <table>
                <thead><tr>${tableHeaders}</tr></thead>
                <tbody>${tableRows}</tbody>
            </table>
            <div class="footer">
                <p>ASK Finance - Finance Management System</p>
            </div>
            <div class="no-print" style="margin-top: 20px; text-align: center;">
                <button onclick="window.print()" style="background: #7c3aed; color: white; padding: 10px 30px; border: none; border-radius: 8px; cursor: pointer; font-size: 16px;">
                    🖨️ Print / Save as PDF
                </button>
            </div>
        </body>
        </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
};

// Export bills with formatting
export const exportBills = (bills, centers) => {
    const formattedData = bills.map(bill => ({
        'Bill No': bill.billNumber || bill.id,
        'Date': bill.billDate,
        'Vendor': bill.vendorName,
        'Category': bill.category,
        'Center': centers.find(c => c.id === bill.centerId)?.name || 'Unknown',
        'Amount': parseFloat(bill.total || 0),
        'Status': bill.status,
        'Due Date': bill.dueDate,
        'Notes': bill.notes || ''
    }));

    return exportToExcel(formattedData, 'bills_report');
};

// Export payments with formatting
export const exportPayments = (payments, centers) => {
    const formattedData = payments.map(payment => ({
        'Date': payment.paidDate,
        'Center': centers.find(c => c.id === payment.centerId)?.name || 'Unknown',
        'Amount': parseFloat(payment.amount || 0),
        'Mode': payment.paymentMode,
        'Reference': payment.transactionRef || '-',
        'Paid By': payment.paidBy,
        'Notes': payment.notes || ''
    }));

    return exportToExcel(formattedData, 'payments_report');
};

// Export staff salaries
export const exportStaffSalaries = (staff, centers) => {
    const formattedData = staff.map(s => ({
        'Name': s.name,
        'Type': s.type,
        'Center': centers.find(c => c.id === s.centerId)?.name || 'Unknown',
        'Designation': s.designation || '-',
        'Phone': s.phone || '-',
        'Email': s.email || '-',
        'Monthly Salary': parseFloat(s.salary || 0),
        'Status': s.status
    }));

    return exportToExcel(formattedData, 'staff_report');
};

export default {
    exportToExcel,
    exportToCSV,
    exportToPDF,
    exportBills,
    exportPayments,
    exportStaffSalaries
};
