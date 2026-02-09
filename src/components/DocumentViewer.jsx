import { useState } from 'react';
import { X, Download, ExternalLink, ZoomIn, ZoomOut, RotateCw, FileText, Image } from 'lucide-react';
import { isImageFile, isPdfFile, formatFileSize } from '../services/driveService';

const DocumentViewer = ({ file, onClose }) => {
    const [zoom, setZoom] = useState(100);
    const [rotation, setRotation] = useState(0);

    if (!file) return null;

    const isImage = isImageFile(file.mimeType);
    const isPdf = isPdfFile(file.mimeType);

    const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 200));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 50));
    const handleRotate = () => setRotation(prev => (prev + 90) % 360);

    const handleDownload = () => {
        // For base64 data
        if (file.data && file.data.startsWith('data:')) {
            const link = document.createElement('a');
            link.href = file.data;
            link.download = file.name || file.originalName || 'download';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    return (
        <div className="viewer-overlay" onClick={onClose}>
            <div className="viewer-container" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="viewer-header">
                    <div className="viewer-title">
                        {isImage ? <Image size={20} /> : <FileText size={20} />}
                        <span>{file.name || file.originalName}</span>
                        {file.size && <span className="file-size">({formatFileSize(file.size)})</span>}
                    </div>
                    <div className="viewer-actions">
                        {isImage && (
                            <>
                                <button className="viewer-btn" onClick={handleZoomOut} title="Zoom Out">
                                    <ZoomOut size={18} />
                                </button>
                                <span className="zoom-level">{zoom}%</span>
                                <button className="viewer-btn" onClick={handleZoomIn} title="Zoom In">
                                    <ZoomIn size={18} />
                                </button>
                                <button className="viewer-btn" onClick={handleRotate} title="Rotate">
                                    <RotateCw size={18} />
                                </button>
                            </>
                        )}
                        <button className="viewer-btn" onClick={handleDownload} title="Download">
                            <Download size={18} />
                        </button>
                        <button className="viewer-btn close" onClick={onClose} title="Close">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="viewer-content">
                    {isImage ? (
                        <div className="image-container">
                            <img
                                src={file.data || file.viewUrl}
                                alt={file.name}
                                style={{
                                    transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                                    maxWidth: '100%',
                                    maxHeight: '100%',
                                    objectFit: 'contain'
                                }}
                            />
                        </div>
                    ) : isPdf ? (
                        <div className="pdf-container">
                            <iframe
                                src={file.data || file.viewUrl}
                                title={file.name}
                                width="100%"
                                height="100%"
                            />
                        </div>
                    ) : (
                        <div className="unsupported-file">
                            <FileText size={64} />
                            <h3>Preview not available</h3>
                            <p>This file type cannot be previewed directly.</p>
                            <button className="btn btn-primary" onClick={handleDownload}>
                                <Download size={18} /> Download File
                            </button>
                        </div>
                    )}
                </div>

                {/* File Info */}
                <div className="viewer-footer">
                    <div className="file-info">
                        <span>Uploaded: {new Date(file.uploadedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        })}</span>
                        {file.metadata?.category && (
                            <span className="badge badge-primary">{file.metadata.category}</span>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                .viewer-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(0, 0, 0, 0.9);
                    z-index: 2000;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                }

                .viewer-container {
                    width: 100%;
                    max-width: 1200px;
                    max-height: 90vh;
                    background: var(--bg-secondary);
                    border-radius: var(--radius-xl);
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                }

                .viewer-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 16px 20px;
                    background: var(--bg-tertiary);
                    border-bottom: 1px solid var(--border-color);
                }

                .viewer-title {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    font-weight: 600;
                    color: var(--text-primary);
                }

                .viewer-title .file-size {
                    font-size: 0.8rem;
                    color: var(--text-muted);
                    font-weight: 400;
                }

                .viewer-actions {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .viewer-btn {
                    width: 36px;
                    height: 36px;
                    border: none;
                    background: var(--bg-secondary);
                    border-radius: var(--radius-sm);
                    color: var(--text-secondary);
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all var(--transition-fast);
                }

                .viewer-btn:hover {
                    background: var(--accent-primary);
                    color: white;
                }

                .viewer-btn.close:hover {
                    background: var(--danger);
                }

                .zoom-level {
                    font-size: 0.8rem;
                    color: var(--text-muted);
                    min-width: 50px;
                    text-align: center;
                }

                .viewer-content {
                    flex: 1;
                    min-height: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: #0a0a0f;
                    overflow: auto;
                    padding: 20px;
                }

                .image-container {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 100%;
                    height: 100%;
                    min-height: 400px;
                }

                .image-container img {
                    transition: transform 0.3s ease;
                    border-radius: var(--radius-md);
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
                }

                .pdf-container {
                    width: 100%;
                    height: 100%;
                    min-height: 500px;
                }

                .pdf-container iframe {
                    border: none;
                    border-radius: var(--radius-md);
                }

                .unsupported-file {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 16px;
                    color: var(--text-muted);
                    text-align: center;
                }

                .unsupported-file h3 {
                    color: var(--text-primary);
                    margin: 0;
                }

                .unsupported-file p {
                    margin: 0;
                }

                .viewer-footer {
                    padding: 12px 20px;
                    background: var(--bg-tertiary);
                    border-top: 1px solid var(--border-color);
                }

                .file-info {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 0.8rem;
                    color: var(--text-muted);
                }
            `}</style>
        </div>
    );
};

export default DocumentViewer;
