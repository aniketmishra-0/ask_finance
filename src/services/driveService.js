// Google Drive Service for File Upload and Preview
// This service handles file uploads to Google Drive and generates viewable URLs

const DRIVE_CONFIG = {
    // In production, these would be your actual Google Drive folder IDs
    FOLDERS: {
        BILLS: 'bills_folder_id',
        DOCUMENTS: 'documents_folder_id',
        RECEIPTS: 'receipts_folder_id'
    },
    // Base URL for viewing files (lh3 style)
    VIEW_BASE_URL: 'https://lh3.googleusercontent.com/d/',
    // Direct download base URL
    DOWNLOAD_BASE_URL: 'https://drive.google.com/uc?export=download&id='
};

// Generate a structured filename with date and month
export const generateFileName = (originalName, prefix = 'Bill') => {
    const now = new Date();
    const month = now.toLocaleDateString('en-IN', { month: 'short' });
    const year = now.getFullYear();
    const day = now.getDate();
    const timestamp = now.getTime();

    // Get file extension
    const ext = originalName.split('.').pop();
    const baseName = originalName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9]/g, '_');

    // Format: Prefix_BaseName_DD-MMM-YYYY_Timestamp.ext
    return `${prefix}_${baseName}_${day}-${month}-${year}_${timestamp}.${ext}`;
};

// Mock function to simulate Google Drive upload
// In production, this would use the Google Drive API
export const uploadToGoogleDrive = async (file, folder = 'BILLS', metadata = {}) => {
    return new Promise((resolve, reject) => {
        try {
            // Read file as base64 for local storage (demo)
            const reader = new FileReader();

            reader.onload = (e) => {
                const fileId = `file_${Date.now()}_${Math.random().toString(36).substring(7)}`;
                const fileName = generateFileName(file.name, metadata.prefix || 'Bill');

                // Create file record
                const fileRecord = {
                    id: fileId,
                    name: fileName,
                    originalName: file.name,
                    mimeType: file.type,
                    size: file.size,
                    folder: folder,
                    // For demo, store base64 data
                    // In production, this would be the Google Drive file ID
                    data: e.target.result,
                    uploadedAt: new Date().toISOString(),
                    uploadedBy: metadata.uploadedBy || 'Unknown',
                    metadata: {
                        category: metadata.category || 'general',
                        centerId: metadata.centerId || '',
                        description: metadata.description || '',
                        month: new Date().toISOString().slice(0, 7) // YYYY-MM format
                    },
                    // Generated URLs (in production, these would be real Drive URLs)
                    viewUrl: `${DRIVE_CONFIG.VIEW_BASE_URL}${fileId}`,
                    downloadUrl: `${DRIVE_CONFIG.DOWNLOAD_BASE_URL}${fileId}`,
                    thumbnailUrl: `${DRIVE_CONFIG.VIEW_BASE_URL}${fileId}=s200`
                };

                // Save to localStorage (demo) - in production, this goes to Drive
                saveFileRecord(fileRecord);

                resolve({
                    success: true,
                    fileId: fileId,
                    fileName: fileName,
                    viewUrl: fileRecord.data, // For demo, use base64 directly
                    downloadUrl: fileRecord.data,
                    thumbnailUrl: fileRecord.data,
                    record: fileRecord
                });
            };

            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };

            reader.readAsDataURL(file);
        } catch (error) {
            reject(error);
        }
    });
};

// Save file record to localStorage
const saveFileRecord = (record) => {
    const files = getFileRecords();
    files.push(record);
    localStorage.setItem('fd_drive_files', JSON.stringify(files));
};

// Get all file records
export const getFileRecords = () => {
    const data = localStorage.getItem('fd_drive_files');
    return data ? JSON.parse(data) : [];
};

// Get files by folder
export const getFilesByFolder = (folder) => {
    return getFileRecords().filter(f => f.folder === folder);
};

// Get files by month
export const getFilesByMonth = (month) => {
    return getFileRecords().filter(f => f.metadata?.month === month);
};

// Get file by ID
export const getFileById = (fileId) => {
    return getFileRecords().find(f => f.id === fileId);
};

// Delete file
export const deleteFile = (fileId) => {
    const files = getFileRecords().filter(f => f.id !== fileId);
    localStorage.setItem('fd_drive_files', JSON.stringify(files));
    return true;
};

// Get viewable URL for a file
// For images: returns the base64 or lh3 URL
// For PDFs: returns a URL that can be used with PDF viewers
export const getViewableUrl = (fileId) => {
    const file = getFileById(fileId);
    if (!file) return null;

    // For demo, return the base64 data
    // In production with real Google Drive:
    // - Images: Use lh3 URL like https://lh3.googleusercontent.com/d/{fileId}
    // - PDFs: Use Google Docs viewer or direct Drive link
    return file.data;
};

// Get thumbnail URL (smaller version for lists)
export const getThumbnailUrl = (fileId, size = 200) => {
    const file = getFileById(fileId);
    if (!file) return null;

    // For demo, return same data
    // In production: https://lh3.googleusercontent.com/d/{fileId}=s{size}
    return file.data;
};

// Check if file is an image
export const isImageFile = (mimeType) => {
    return mimeType && mimeType.startsWith('image/');
};

// Check if file is a PDF
export const isPdfFile = (mimeType) => {
    return mimeType === 'application/pdf';
};

// Format file size
export const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default {
    uploadToGoogleDrive,
    getFileRecords,
    getFilesByFolder,
    getFilesByMonth,
    getFileById,
    deleteFile,
    getViewableUrl,
    getThumbnailUrl,
    generateFileName,
    isImageFile,
    isPdfFile,
    formatFileSize
};
