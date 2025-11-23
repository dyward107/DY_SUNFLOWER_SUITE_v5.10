import React, { useState, useEffect } from 'react';
import { X, Upload, Image as ImageIcon, Trash2 } from 'lucide-react';
import { FactFormData, ImageFileInfo } from '../../types/Chronology';

interface NewFactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (factData: FactFormData, imageFiles: ImageFileInfo[]) => Promise<{ success: boolean; id: string }>;
  caseId: string;
  defaultFactType?: 'Liability' | 'Medical' | 'Administrative';
}

const FACT_TYPES = ['Liability', 'Medical', 'Administrative'];

export function NewFactModal({ isOpen, onClose, onSave, caseId, defaultFactType }: NewFactModalProps) {
  const [formData, setFormData] = useState<FactFormData>({
    fact_date: new Date().toISOString().split('T')[0],
    fact_description: '',
    fact_type: defaultFactType || 'Administrative',
    source_document_id: '',
    follow_up_needed: false,
    follow_up_notes: ''
  });
  const [documents, setDocuments] = useState<any[]>([]);
  const [imageFiles, setImageFiles] = useState<Array<ImageFileInfo & { preview?: string; tempId: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      loadDocuments();
      if (defaultFactType) {
        setFormData(prev => ({ ...prev, fact_type: defaultFactType }));
      }
    }
  }, [isOpen, defaultFactType]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        
        // Check if the item is an image
        if (item.type.indexOf('image') !== -1) {
          e.preventDefault();
          e.stopPropagation();
          
          const blob = item.getAsFile();
          if (!blob) continue;

          try {
            // Convert blob to base64 for preview
            const reader = new FileReader();
            reader.onload = (event) => {
              const base64 = event.target?.result as string;
              const preview = base64; // Already data URL format
              
              // Generate filename with timestamp
              const timestamp = Date.now();
              const extension = blob.type.split('/')[1] || 'png';
              const filename = `pasted-${timestamp}.${extension}`;
              
              // Create a temporary file path (we'll handle this differently for Electron)
              // For now, we'll use the blob directly and convert it when saving
              const tempId = `temp-paste-${timestamp}-${Math.random()}`;
              
              // Write blob to temporary file immediately
              blob.arrayBuffer().then(async (buffer) => {
                try {
                  // Get temp directory
                  const dataDir = await window.electronAPI?.fs.getDataDir();
                  const tempDir = `${dataDir}/temp`;
                  await window.electronAPI?.fs.mkdir(tempDir);
                  
                  // Write to temp file
                  const tempFilePath = `${tempDir}/${filename}`;
                  const uint8Array = new Uint8Array(buffer);
                  const base64Data = btoa(String.fromCharCode(...uint8Array));
                  
                  // Write binary file
                  await window.electronAPI?.fs.writeFileBinary(tempFilePath, base64Data);
                  
                  // Store with temp file path
                  setImageFiles(prev => [...prev, {
                    sourcePath: tempFilePath,
                    filename: filename,
                    caption: '',
                    preview: preview,
                    tempId: tempId,
                    isPasted: true // Mark as pasted for cleanup
                  } as any]);
                } catch (error) {
                  console.error('Error saving pasted image to temp file:', error);
                }
              });
            };
            reader.readAsDataURL(blob);
          } catch (error) {
            console.error('Error handling pasted image:', error);
          }
        }
      }
    };

    // Add paste event listener
    window.addEventListener('paste', handlePaste);
    
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [isOpen]);

  // Clean up temp files when modal closes without saving
  useEffect(() => {
    return () => {
      // Clean up on unmount (when modal closes) - only unsaved pasted images
      if (!isOpen && imageFiles.length > 0) {
        imageFiles.forEach(img => {
          if ((img as any).isPasted && img.sourcePath) {
            window.electronAPI?.fs.deleteFile(img.sourcePath).catch(() => {
              // Ignore cleanup errors
            });
          }
        });
      }
    };
  }, [isOpen, imageFiles]);

  async function loadDocuments() {
    try {
      if (window.electronAPI) {
        const docs = await window.electronAPI.discoveryDocuments.getByCase(caseId);
        setDocuments(docs || []);
      }
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  }

  async function handleImageSelect() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.fs.showOpenDialog({
          properties: ['openFile', 'multiSelections'],
          filters: [
            { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'tiff', 'bmp'] },
            { name: 'All Files', extensions: ['*'] }
          ]
        });

        if (!result.canceled && result.filePaths && result.filePaths.length > 0) {
          const newImages: Array<ImageFileInfo & { preview?: string; tempId: string }> = [];
          
          for (const filePath of result.filePaths) {
            const fileName = filePath.split(/[/\\]/).pop() || '';
            const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';
            
            // Create preview URL
            try {
              const base64 = await window.electronAPI.fs.readFileBinary(filePath);
              const preview = `data:image/${fileExtension};base64,${base64}`;
              
              newImages.push({
                sourcePath: filePath,
                filename: fileName,
                caption: '',
                preview,
                tempId: `temp-${Date.now()}-${Math.random()}`
              });
            } catch (error) {
              console.error('Error loading image preview:', error);
              newImages.push({
                sourcePath: filePath,
                filename: fileName,
                caption: '',
                tempId: `temp-${Date.now()}-${Math.random()}`
              });
            }
          }
          
          setImageFiles(prev => [...prev, ...newImages]);
        }
      }
    } catch (error) {
      console.error('Error selecting images:', error);
      setErrors({ images: 'Failed to select images' });
    }
  }

  function handleRemoveImage(tempId: string) {
    setImageFiles(prev => prev.filter(img => img.tempId !== tempId));
  }

  function handleImageCaptionChange(tempId: string, caption: string) {
    setImageFiles(prev => prev.map(img => 
      img.tempId === tempId ? { ...img, caption } : img
    ));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};
    
    if (!formData.fact_date) {
      newErrors.fact_date = 'Event date is required';
    }

    if (!formData.fact_description.trim()) {
      newErrors.fact_description = 'Fact description is required';
    } else if (formData.fact_description.length > 1000) {
      newErrors.fact_description = 'Fact description must be 1000 characters or less';
    }

    if (!formData.fact_type) {
      newErrors.fact_type = 'Fact type is required';
    }

    if (formData.follow_up_notes && formData.follow_up_notes.length > 500) {
      newErrors.follow_up_notes = 'Follow-up notes must be 500 characters or less';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      // Convert image files to the format expected by the API
      const imageFilesForSave: ImageFileInfo[] = imageFiles.map(img => ({
        sourcePath: img.sourcePath,
        filename: img.filename,
        caption: img.caption || undefined
      }));

      await onSave(formData, imageFilesForSave);
      
      // Clean up temporary files (for pasted images)
      for (const img of imageFiles) {
        if ((img as any).isPasted && img.sourcePath) {
          try {
            await window.electronAPI?.fs.deleteFile(img.sourcePath);
          } catch (error) {
            console.error('Error cleaning up temp file:', error);
          }
        }
      }
      
      // Reset form
      setFormData({
        fact_date: new Date().toISOString().split('T')[0],
        fact_description: '',
        fact_type: defaultFactType || 'Administrative',
        source_document_id: '',
        follow_up_needed: false,
        follow_up_notes: ''
      });
      setImageFiles([]);
      setErrors({});
      onClose();
    } catch (error: any) {
      console.error('Error saving fact:', error);
      setErrors({ submit: error?.message || 'Failed to save fact' });
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto m-4" style={{
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="sticky top-0 px-6 py-4 flex justify-between items-center z-10" style={{
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>New Fact/Event</h2>
          <button
            onClick={onClose}
            className="transition"
            style={{ color: '#7A6E63' }}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errors.submit && (
            <div className="px-4 py-3 rounded" style={{
              background: 'rgba(200, 101, 93, 0.1)',
              border: '1px solid #C8655D',
              color: '#C8655D'
            }}>
              {errors.submit}
            </div>
          )}

          {/* Event Date */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Event Date <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <input
              type="date"
              value={formData.fact_date || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, fact_date: e.target.value }))}
              className="w-full px-4 py-2 rounded focus:outline-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              required
            />
            {errors.fact_date && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.fact_date}</p>
            )}
          </div>

          {/* Fact Type */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Fact Type <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <div className="flex gap-2">
              {FACT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, fact_type: type as any }))}
                  className="flex-1 px-4 py-2 rounded font-medium transition"
                  style={{
                    background: formData.fact_type === type 
                      ? type === 'Liability' ? '#C8655D' 
                        : type === 'Medical' ? '#6EA072' 
                        : '#E3A008'
                      : 'white',
                    color: formData.fact_type === type ? 'white' : 'var(--text-brown)',
                    border: `1px solid ${
                      type === 'Liability' ? '#C8655D' 
                      : type === 'Medical' ? '#6EA072' 
                      : '#E3A008'
                    }`
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
            {errors.fact_type && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.fact_type}</p>
            )}
          </div>

          {/* Fact Description */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Fact Description <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <textarea
              value={formData.fact_description}
              onChange={(e) => setFormData(prev => ({ ...prev, fact_description: e.target.value }))}
              maxLength={1000}
              rows={6}
              className="w-full px-4 py-2 rounded focus:outline-none resize-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="What happened..."
              required
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.fact_description.length} / 1000 characters
            </p>
            {errors.fact_description && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.fact_description}</p>
            )}
          </div>

          {/* Source Document */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>Source Document (Optional)</label>
            <select
              value={formData.source_document_id || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, source_document_id: e.target.value || undefined }))}
              className="w-full px-4 py-2 rounded focus:outline-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#5B7CBE'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            >
              <option value="">None</option>
              {documents.map(doc => (
                <option key={doc.id} value={doc.id}>{doc.document_title}</option>
              ))}
            </select>
          </div>

          {/* Follow-up Needed */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="follow_up_needed"
              checked={formData.follow_up_needed}
              onChange={(e) => setFormData(prev => ({ ...prev, follow_up_needed: e.target.checked }))}
              className="w-4 h-4 rounded"
              style={{ accentColor: '#6EA072' }}
            />
            <label htmlFor="follow_up_needed" className="font-semibold cursor-pointer" style={{ color: 'var(--text-brown)' }}>
              Follow-up Needed?
            </label>
          </div>

          {/* Follow-up Notes */}
          {formData.follow_up_needed && (
            <div>
              <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>Follow-up Notes</label>
              <textarea
                value={formData.follow_up_notes || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, follow_up_notes: e.target.value }))}
                maxLength={500}
                rows={3}
                className="w-full px-4 py-2 rounded focus:outline-none resize-none"
                style={{
                  background: 'white',
                  border: '1px solid #E1DACF',
                  color: 'var(--text-brown)'
                }}
                onFocus={(e) => e.target.style.borderColor = '#6EA072'}
                onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
                placeholder="Enter follow-up notes"
              />
              <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
                {formData.follow_up_notes?.length || 0} / 500 characters
              </p>
              {errors.follow_up_notes && (
                <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.follow_up_notes}</p>
              )}
            </div>
          )}

          {/* Image Upload Section */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="block font-semibold" style={{ color: 'var(--text-brown)' }}>Images</label>
              <button
                type="button"
                onClick={handleImageSelect}
                className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                style={{
                  background: '#E3A008',
                  color: 'var(--text-brown)',
                  border: '1px solid #B57F00'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
                onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
              >
                <Upload className="h-4 w-4" />
                Add Images
              </button>
            </div>
            
            <p className="text-sm mb-3" style={{ color: '#7A6E63' }}>
              💡 Tip: You can also paste images directly from your clipboard (Ctrl+V / Cmd+V) after taking a screenshot
            </p>

            {/* Image Gallery */}
            {imageFiles.length > 0 && (
              <div className="grid grid-cols-3 gap-4 p-4 rounded" style={{
                background: '#F7F3E8',
                border: '1px solid #E1DACF'
              }}>
                {imageFiles.map((img) => (
                  <div key={img.tempId} className="relative group">
                    {img.preview && (
                      <img
                        src={img.preview}
                        alt={img.filename}
                        className="w-full h-32 object-cover rounded transition hover:opacity-90"
                        style={{ border: '1px solid #E1DACF' }}
                      />
                    )}
                    {!img.preview && (
                      <div className="w-full h-32 rounded flex items-center justify-center" style={{
                        background: 'white',
                        border: '1px solid #E1DACF'
                      }}>
                        <ImageIcon className="h-8 w-8" style={{ color: '#7A6E63' }} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(img.tempId)}
                      className="absolute top-2 right-2 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition shadow-lg"
                      style={{
                        background: '#C8655D',
                        color: 'white'
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <textarea
                      value={img.caption || ''}
                      onChange={(e) => handleImageCaptionChange(img.tempId, e.target.value)}
                      placeholder="Caption (optional)"
                      rows={2}
                      className="mt-2 w-full px-2 py-1 rounded text-xs focus:outline-none resize-none"
                      style={{
                        background: 'white',
                        border: '1px solid #E1DACF',
                        color: 'var(--text-brown)'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#E3A008'}
                      onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
                    />
                    <p className="mt-1 text-xs truncate" style={{ color: '#7A6E63' }}>{img.filename}</p>
                  </div>
                ))}
              </div>
            )}

            {errors.images && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.images}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: '1px solid #E1DACF', background: '#F7F3E8' }}>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded font-medium transition"
              style={{
                background: 'white',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
              onMouseOut={(e) => e.currentTarget.style.background = 'white'}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: loading ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#D99307')}
              onMouseOut={(e) => !loading && (e.currentTarget.style.background = '#E3A008')}
            >
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

