import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import { DocumentFormData } from '../../types/Discovery';

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (documentData: DocumentFormData, filePath: string) => Promise<void>;
  caseId: string;
}

const DOCUMENT_TYPES = [
  'Complaint', 'Answer', 'Discovery Request', 'Discovery Response',
  'Medical Records', 'Police Report', 'Witness Statement', 'Expert Report',
  'Scene Photos', 'Correspondence', 'Other'
];

const PRODUCED_BY_OPTIONS = ['Our Side', 'Plaintiff', 'Defendant', 'Third Party'];

const REVIEW_STATUSES = ['Pending', 'Reviewed', 'Key', 'For Follow-up'];

export function DocumentUploadModal({ isOpen, onClose, onUpload, caseId }: DocumentUploadModalProps) {
  const [formData, setFormData] = useState<DocumentFormData>({
    document_title: '',
    document_type: 'Other',
    bates_range: '',
    produced_by: 'Our Side',
    page_count: undefined,
    received_date: new Date().toISOString().split('T')[0],
    review_status: 'Pending',
    source_notes: ''
  });
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  async function handleFileSelect() {
    try {
      if (window.electronAPI) {
        const result = await (window.electronAPI.fs as any).showOpenDialog({
          properties: ['openFile'],
          filters: [
            { name: 'Documents', extensions: ['pdf', 'doc', 'docx'] },
            { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'tiff'] },
            { name: 'All Files', extensions: ['*'] }
          ]
        });

        if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
          const filePath = result.filePaths[0];
          setSelectedFilePath(filePath);
          
          // Extract filename and pre-fill document title
          const fileName = filePath.split(/[/\\]/).pop() || '';
          setSelectedFileName(fileName);
          
          if (!formData.document_title) {
            // Remove extension from filename for title
            const titleWithoutExt = fileName.replace(/\.[^/.]+$/, '');
            setFormData(prev => ({ ...prev, document_title: titleWithoutExt }));
          }

          // Get file info for page count (if PDF)
          try {
            const fileInfo = await (window.electronAPI.fs as any).getFileInfo(filePath);
            if (fileInfo && fileInfo.size) {
              // For PDFs, we'd need a library to get page count
              // For now, we'll just show the file size
              console.log('File info:', fileInfo);
            }
          } catch (error) {
            console.error('Error getting file info:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error selecting file:', error);
      setErrors({ file: 'Failed to select file' });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};
    
    if (!formData.document_title.trim()) {
      newErrors.document_title = 'Document title is required';
    } else if (formData.document_title.length > 255) {
      newErrors.document_title = 'Document title must be 255 characters or less';
    }

    if (!formData.document_type) {
      newErrors.document_type = 'Document type is required';
    }

    if (!selectedFilePath) {
      newErrors.file = 'Please select a file to upload';
    }

    if (formData.source_notes && formData.source_notes.length > 500) {
      newErrors.source_notes = 'Source notes must be 500 characters or less';
    }

    // Validate Bates range format (optional)
    if (formData.bates_range && !/^[A-Z]+\d+-[A-Z]+\d+$/.test(formData.bates_range)) {
      newErrors.bates_range = 'Bates range should be in format "START-END" (e.g., "DEF0001-DEF0045")';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      await onUpload(formData, selectedFilePath!);
      // Reset form
      setFormData({
        document_title: '',
        document_type: 'Other',
        bates_range: '',
        produced_by: 'Our Side',
        page_count: undefined,
        received_date: new Date().toISOString().split('T')[0],
        review_status: 'Pending',
        source_notes: ''
      });
      setSelectedFilePath(null);
      setSelectedFileName('');
      setErrors({});
      onClose();
    } catch (error: any) {
      console.error('Error uploading document:', error);
      setErrors({ submit: error?.message || 'Failed to upload document' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="sticky top-0 px-6 py-4 flex justify-between items-center" style={{ 
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Upload Document</h2>
          <button
            onClick={onClose}
            className="transition"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
            onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errors.submit && (
            <div className="px-4 py-3 rounded" style={{ 
              background: 'rgba(200, 101, 93, 0.12)', 
              border: '1px solid rgba(200, 101, 93, 0.3)',
              color: '#8b3a35'
            }}>
              {errors.submit}
            </div>
          )}

          {/* File Selection */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              File <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleFileSelect}
                className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                style={{
                  background: '#F7F3E8',
                  color: 'var(--text-brown)',
                  border: '1px solid #E1DACF'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
                onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
              >
                <Upload className="h-5 w-5" />
                Select File (PDF/DOCX/DOC/JPG/PNG/TIFF, max 50MB)
              </button>
              {selectedFileName && (
                <span className="px-4 py-2 rounded flex items-center text-sm" style={{
                  background: 'white',
                  color: 'var(--text-brown)',
                  border: '1px solid #E1DACF'
                }}>
                  {selectedFileName}
                </span>
              )}
            </div>
            {errors.file && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.file}</p>
            )}
          </div>

          {/* Document Title */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Document Title <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <input
              type="text"
              value={formData.document_title}
              onChange={(e) => setFormData(prev => ({ ...prev, document_title: e.target.value }))}
              maxLength={255}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="Enter document title"
            />
            {errors.document_title && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.document_title}</p>
            )}
          </div>

          {/* Document Type */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Document Type <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <select
              value={formData.document_type}
              onChange={(e) => setFormData(prev => ({ ...prev, document_type: e.target.value as any }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            >
              {DOCUMENT_TYPES.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {errors.document_type && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.document_type}</p>
            )}
          </div>

          {/* Bates Range */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Bates Range</label>
            <input
              type="text"
              value={formData.bates_range}
              onChange={(e) => setFormData(prev => ({ ...prev, bates_range: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: errors.bates_range ? '1px solid #C8655D' : '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => !errors.bates_range && (e.target.style.borderColor = '#E3A008')}
              onBlur={(e) => !errors.bates_range && (e.target.style.borderColor = '#E1DACF')}
              placeholder="e.g., DEF0001-DEF0045"
            />
            {errors.bates_range && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.bates_range}</p>
            )}
          </div>

          {/* Produced By */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Produced By</label>
            <select
              value={formData.produced_by}
              onChange={(e) => setFormData(prev => ({ ...prev, produced_by: e.target.value as any }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            >
              {PRODUCED_BY_OPTIONS.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>

          {/* Page Count */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Page Count</label>
            <input
              type="number"
              value={formData.page_count || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, page_count: e.target.value ? parseInt(e.target.value) : undefined }))}
              min="1"
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="Optional, can be auto-calculated for PDFs"
            />
          </div>

          {/* Received Date */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Received Date</label>
            <input
              type="date"
              value={formData.received_date || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, received_date: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
          </div>

          {/* Review Status */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Review Status</label>
            <select
              value={formData.review_status}
              onChange={(e) => setFormData(prev => ({ ...prev, review_status: e.target.value as any }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            >
              {REVIEW_STATUSES.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {/* Source Notes */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Source Notes</label>
            <textarea
              value={formData.source_notes}
              onChange={(e) => setFormData(prev => ({ ...prev, source_notes: e.target.value }))}
              maxLength={500}
              rows={4}
              className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none resize-none"
              placeholder="Optional notes about the document source"
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.source_notes?.length || 0} / 500 characters
            </p>
            {errors.source_notes && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.source_notes}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: '1px solid #E1DACF' }}>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded font-medium transition"
              style={{
                background: '#F7F3E8',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
              onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded font-medium transition"
              style={{
                background: loading ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                color: 'var(--text-brown)',
                cursor: loading ? 'not-allowed' : 'pointer',
                border: loading ? '1px solid rgba(181, 127, 0, 0.3)' : '1px solid #B57F00',
                opacity: loading ? 0.5 : 1
              }}
              onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#D99307')}
              onMouseOut={(e) => !loading && (e.currentTarget.style.background = '#E3A008')}
            >
              {loading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

