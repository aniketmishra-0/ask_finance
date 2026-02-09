/**
 * GOOGLE APPS SCRIPT - Finance Dashboard Backend
 * 
 * SETUP INSTRUCTIONS:
 * 1. Go to https://script.google.com
 * 2. Create new project
 * 3. Paste this entire code
 * 4. Click Deploy > New Deployment > Web App
 * 5. Set "Execute as" = "Me", "Who has access" = "Anyone"
 * 6. Copy the web app URL and paste in googleConfig.js
 */

// Configuration
const SPREADSHEET_ID = ''; // Will be set on first run to create new spreadsheet
const MASTER_FOLDER_ID = '1knMvP2Pfe9GysNfqmWjAjyWQb5i-iTwt'; // Your Drive folder ID

// Sheet names
const SHEETS = {
    CENTERS: 'Centers',
    VENDORS: 'Vendors',
    LANDLORDS: 'Landlords',
    STAFF: 'Staff',
    BILLS: 'Bills',
    PAYMENTS: 'Payments',
    SALARY_PAYMENTS: 'SalaryPayments',
    DOCUMENTS: 'Documents',
    AUDIT_LOG: 'AuditLog',
    SETTINGS: 'Settings'
};

// Column headers for each sheet
const HEADERS = {
    CENTERS: ['id', 'name', 'address', 'phone', 'email', 'category', 'status', 'createdAt', 'updatedAt'],
    VENDORS: ['id', 'centerId', 'name', 'phone', 'email', 'address', 'gstNumber', 'panNumber', 'bankName', 'accountNumber', 'ifscCode', 'category', 'createdAt', 'updatedAt'],
    LANDLORDS: ['id', 'centerId', 'name', 'phone', 'email', 'propertyAddress', 'rentAmount', 'paymentDay', 'panNumber', 'bankName', 'accountNumber', 'ifscCode', 'accountHolderName', 'rentAgreementFileId', 'bankPassbookFileId', 'panCardFileId', 'createdAt', 'updatedAt'],
    STAFF: ['id', 'centerId', 'name', 'fatherName', 'type', 'designation', 'phone', 'email', 'address', 'aadharNumber', 'panNumber', 'qualification', 'experience', 'salary', 'paymentDay', 'bankName', 'accountNumber', 'ifscCode', 'accountHolderName', 'joinDate', 'status', 'photoFileId', 'resumeFileId', 'aadharFileId', 'panCardFileId', 'createdAt', 'updatedAt'],
    BILLS: ['id', 'centerId', 'vendorId', 'landlordId', 'category', 'description', 'amount', 'gstRate', 'gstAmount', 'total', 'dueDate', 'invoiceNumber', 'status', 'paidDate', 'paymentMode', 'transactionRef', 'paidBy', 'isPersonalFund', 'attachmentFileId', 'notes', 'createdAt', 'updatedAt'],
    PAYMENTS: ['id', 'centerId', 'billId', 'invoiceNumber', 'amount', 'paymentMode', 'transactionRef', 'paidBy', 'isPersonalFund', 'paidDate', 'screenshotFileId', 'notes', 'createdAt'],
    SALARY_PAYMENTS: ['id', 'staffId', 'centerId', 'month', 'salary', 'bonus', 'deductions', 'netAmount', 'paymentMode', 'transactionRef', 'paidBy', 'paidDate', 'notes', 'createdAt'],
    DOCUMENTS: ['id', 'centerId', 'category', 'name', 'description', 'fileId', 'mimeType', 'expiryDate', 'createdAt', 'updatedAt'],
    AUDIT_LOG: ['id', 'userId', 'userName', 'action', 'module', 'recordId', 'oldValue', 'newValue', 'timestamp'],
    SETTINGS: ['key', 'value', 'updatedAt']
};

// Initialize or get spreadsheet
function getOrCreateSpreadsheet() {
    const props = PropertiesService.getScriptProperties();
    let spreadsheetId = props.getProperty('SPREADSHEET_ID');

    if (!spreadsheetId) {
        // Create new spreadsheet in master folder
        const ss = SpreadsheetApp.create('Finance Dashboard Data');
        const file = DriveApp.getFileById(ss.getId());
        const folder = DriveApp.getFolderById(MASTER_FOLDER_ID);
        folder.addFile(file);
        DriveApp.getRootFolder().removeFile(file);

        spreadsheetId = ss.getId();
        props.setProperty('SPREADSHEET_ID', spreadsheetId);

        // Create all sheets
        Object.keys(SHEETS).forEach(key => {
            const sheetName = SHEETS[key];
            let sheet = ss.getSheetByName(sheetName);
            if (!sheet) {
                sheet = ss.insertSheet(sheetName);
            }
            // Add headers
            if (HEADERS[key]) {
                sheet.getRange(1, 1, 1, HEADERS[key].length).setValues([HEADERS[key]]);
                sheet.setFrozenRows(1);
            }
        });

        // Delete default Sheet1
        const defaultSheet = ss.getSheetByName('Sheet1');
        if (defaultSheet) ss.deleteSheet(defaultSheet);
    }

    return SpreadsheetApp.openById(spreadsheetId);
}

// Web App entry point - GET requests
function doGet(e) {
    const action = e.parameter.action;
    const sheet = e.parameter.sheet;
    const id = e.parameter.id;

    let result;

    try {
        switch (action) {
            case 'getAll':
                result = getAllRows(sheet);
                break;
            case 'getById':
                result = getRowById(sheet, id);
                break;
            case 'init':
                getOrCreateSpreadsheet();
                result = { success: true, message: 'Initialized' };
                break;
            default:
                result = { error: 'Invalid action' };
        }
    } catch (error) {
        result = { error: error.message };
    }

    // Return with CORS headers
    return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
}

// Web App entry point - POST requests
function doPost(e) {
    let data;
    try {
        data = JSON.parse(e.postData.contents);
    } catch (err) {
        return ContentService.createTextOutput(JSON.stringify({ error: 'Invalid JSON: ' + err.message }))
            .setMimeType(ContentService.MimeType.JSON);
    }

    const action = data.action;
    const sheet = data.sheet;

    let result;

    try {
        switch (action) {
            case 'create':
                result = createRow(sheet, data.record);
                break;
            case 'update':
                result = updateRow(sheet, data.id, data.record);
                break;
            case 'delete':
                result = deleteRow(sheet, data.id);
                break;
            case 'uploadFile':
                // Pass folderName if provided, otherwise just use MASTER_FOLDER_ID as parent
                result = uploadFile(data.fileName, data.mimeType, data.base64Data, MASTER_FOLDER_ID, data.folderName);
                break;
            case 'bulkCreate':
                result = bulkCreateRows(sheet, data.records);
                break;
            default:
                result = { error: 'Invalid action' };
        }
    } catch (error) {
        result = { error: error.message };
    }

    return ContentService.createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
}

// Get all rows from a sheet
function getAllRows(sheetName) {
    const ss = getOrCreateSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return [];

    const headers = data[0];
    const rows = data.slice(1);

    return rows.map(row => {
        const obj = {};
        headers.forEach((header, i) => {
            obj[header] = row[i];
        });
        return obj;
    });
}

// Get row by ID
function getRowById(sheetName, id) {
    const rows = getAllRows(sheetName);
    return rows.find(row => row.id === id) || null;
}

// Create a new row
function createRow(sheetName, record) {
    const ss = getOrCreateSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) throw new Error(`Sheet ${sheetName} not found`);

    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

    // Generate ID if not provided
    if (!record.id) {
        record.id = Utilities.getUuid();
    }

    // Set timestamps
    const now = new Date().toISOString();
    record.createdAt = now;
    record.updatedAt = now;

    // Create row array based on headers
    const row = headers.map(header => record[header] || '');

    sheet.appendRow(row);

    return record;
}

// Update a row
function updateRow(sheetName, id, updates) {
    const ss = getOrCreateSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) throw new Error(`Sheet ${sheetName} not found`);

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const idIndex = headers.indexOf('id');

    for (let i = 1; i < data.length; i++) {
        if (data[i][idIndex] === id) {
            // Update fields
            updates.updatedAt = new Date().toISOString();

            headers.forEach((header, j) => {
                if (updates.hasOwnProperty(header)) {
                    sheet.getRange(i + 1, j + 1).setValue(updates[header]);
                }
            });

            return { success: true, id: id };
        }
    }

    throw new Error('Record not found');
}

// Delete a row
function deleteRow(sheetName, id) {
    const ss = getOrCreateSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) throw new Error(`Sheet ${sheetName} not found`);

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const idIndex = headers.indexOf('id');

    for (let i = 1; i < data.length; i++) {
        if (data[i][idIndex] === id) {
            sheet.deleteRow(i + 1);
            return { success: true };
        }
    }

    throw new Error('Record not found');
}

// Bulk create rows
function bulkCreateRows(sheetName, records) {
    const ss = getOrCreateSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) throw new Error(`Sheet ${sheetName} not found`);

    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const now = new Date().toISOString();

    const rows = records.map(record => {
        if (!record.id) record.id = Utilities.getUuid();
        record.createdAt = now;
        record.updatedAt = now;
        return headers.map(header => record[header] || '');
    });

    if (rows.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
    }

    return { success: true, count: rows.length };
}

// Upload file to Drive and return lh3 format URL for direct embedding
function uploadFile(fileName, mimeType, base64Data, parentFolderId, folderName) {
    let folder = DriveApp.getFolderById(parentFolderId);

    // If folderName is provided, find or create that subfolder
    if (folderName) {
        const subFolders = folder.getFoldersByName(folderName);
        if (subFolders.hasNext()) {
            folder = subFolders.next();
        } else {
            folder = folder.createFolder(folderName);
            // Make the subfolder accessible too if needed, or inherit permissions
            folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
    }

    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
    const file = folder.createFile(blob);

    // Make file publicly accessible for anyone with link
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    const fileId = file.getId();

    // lh3 format URL for direct image viewing in web apps (no authentication required)
    const lh3Url = `https://lh3.googleusercontent.com/d/${fileId}`;
    const directViewUrl = `https://drive.google.com/uc?export=view&id=${fileId}`;
    const downloadUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
    const thumbnailUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w400`;

    return {
        fileId: fileId,
        fileName: file.getName(),
        mimeType: file.getMimeType(),
        url: file.getUrl(),
        viewUrl: lh3Url, // Primary URL for displaying images
        lh3Url: lh3Url,
        directUrl: directViewUrl,
        downloadUrl: downloadUrl,
        thumbnailUrl: thumbnailUrl
    };
}

// Get or create subfolder (Helper - can be used if needed separately)
function getOrCreateFolder(parentFolderId, folderName) {
    const parent = DriveApp.getFolderById(parentFolderId);
    const folders = parent.getFoldersByName(folderName);
    if (folders.hasNext()) {
        return folders.next().getId();
    }
    return parent.createFolder(folderName).getId();
}

// Delete file from Drive
function deleteFile(fileId) {
    try {
        DriveApp.getFileById(fileId).setTrashed(true);
        return { success: true };
    } catch (e) {
        return { error: e.message };
    }
}
