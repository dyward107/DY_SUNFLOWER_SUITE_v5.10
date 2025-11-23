import React, { useState, useEffect } from 'react';
import { X, Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import { FactFormData, CaseFact, FactImage, ImageFileInfo } from '../../types/Chronology';

interface FactEditModalProps {
  factId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  caseId: string;
}

const FACT_TYPES = ['Liability', 'Medical', 'Administrative'];

export function FactEditModal({ factId, isOpen, onClose, onUpdate, caseId }: FactEditModalProps) {
  const [fact, setFact] = useState<CaseFact | null>(null);
  const [formData, setFormData] = useState<FactFormData>({
    fact_date: '',
    fact_description: '',
    fact_type: 'Administrative',
    source_document_id: '',
    follow_up_needed: false,
    follow_up_notes: ''
  });
  const [documents, setDocuments] = useState<any[]>([]);
  const [existingImages, setExistingImages] = useState<FactImage[]>([]);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [imagesToRemove, setImagesToRemove] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && factId) {
      loadFact();
      loadDocuments();
    }
  }, [isOpen, factId, caseId]);

  async function loadFact() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const factData = await window.electronAPI.caseFacts.getById(factId);
        if (factData) {
          setFact(factData);
          setFormData({
            fact_date: factData.fact_date || '',
            fact_description: factData.fact_description || '',
            fact_type: factData.fact_type || 'Administrative',
            source_document_id: factData.source_document_id || '',
            follow_up_needed: typeof factData.follow_up_needed === 'boolean' 
              ? factData.follow_up_needed 
              : factData.follow_up_needed === 1,
            follow_up_notes: factData.follow_up_notes || ''
          });
          
          setExistingImages(factData.image_list || []);
          
          // Load existing images
          if (factData.image_list && factData.image_list.length > 0) {
            const newImageUrls: Record<string, string> = {};
            for (const img of factData.image_list) {
              try {
                const dataDir = await window.electronAPI.fs.getDataDir();
                const imagePath = `${dataDir}/${caseId}/chronology/${factId}/${img.filename}`;
                const base64 = await window.electronAPI.fs.readFileBinary(imagePath);
                const fileExtension = img.filename.split('.').pop()?.toLowerCase() || '';
                newImageUrls[img.filename] = `data:image/${fileExtension};base64,${base64}`;
              } catch (error) {
                console.error(`Error loading image ${img.filename}:`, error);
              }
            }
            setImageUrls(newImageUrls);
          }
        }
      }
    } catch (error) {
      console.error('Error loading fact:', error);
    } finally {
      setLoading(false);
    }
  }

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

  function handleRemoveImage(filename: string) {
    setImagesToRemove(prev => new Set([...prev, filename]));
  }

  function handleRestoreImage(filename: string) {
    setImagesToRemove(prev => {
      const newSet = new Set(prev);
      newSet.delete(filename);
      return newSet;
    });
  }

  function handleImageCaptionChange(filename: string, caption: string) {
    setExistingImages(prev => prev.map(img => 
      img.filename === filename ? { ...img, caption } : img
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

    setSaving(true);
    try {
      if (window.electronAPI) {
        // Remove images that are marked for deletion
        for (const filename of imagesToRemove) {
          try {
            await window.electronAPI.caseFacts.deleteImage(factId, filename);
          } catch (error) {
            console.error(`Error deleting image ${filename}:`, error);
          }
        }
        
        // Update fact with remaining images (with updated captions)
        const remainingImages = existingImages
          .filter(img => !imagesToRemove.has(img.filename))
          .map(img => ({
            filename: img.filename,
            caption: img.caption || undefined,
            upload_date: img.upload_date
          }));
        
        const result = await window.electronAPI.caseFacts.update(factId, {
          ...formData,
          image_list: remainingImages
        });
        
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error updating fact:', error);
      setErrors({ submit: error?.message || 'Failed to update fact' });
    } finally {
      setSaving(false);
    }
  }

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
        <div className="rounded-lg shadow-xl p-8" style={{
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          fontFamily: 'var(--font-primary)'
        }}>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
          <p className="mt-4 text-center" style={{ color: 'var(--text-brown)' }}>Loading fact...</p>
        </div>
      </div>
    );
  }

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
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>Edit Fact/Event</h2>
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

          {/* Existing Images */}
          {existingImages.length > 0 && (
            <div>
              <label className="block font-semibold mb-3" style={{ color: 'var(--text-brown)' }}>Existing Images</label>
              <div className="grid grid-cols-3 gap-4 p-4 rounded" style={{
                background: '#F7F3E8',
                border: '1px solid #E1DACF'
              }}>
                {existingImages.map((img) => {
                  const isRemoved = imagesToRemove.has(img.filename);
                  const imageUrl = imageUrls[img.filename];
                  
                  return (
                    <div key={img.filename} className={`relative group ${isRemoved ? 'opacity-50' : ''}`}>
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={img.caption || 'Image'}
                          className="w-full h-32 object-cover rounded transition hover:opacity-90"
                          style={{ border: '1px solid #E1DACF' }}
                        />
                      ) : (
                        <div className="w-full h-32 rounded flex items-center justify-center" style={{
                          background: 'white',
                          border: '1px solid #E1DACF'
                        }}>
                          <ImageIcon className="h-8 w-8" style={{ color: '#7A6E63' }} />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => isRemoved ? handleRestoreImage(img.filename) : handleRemoveImage(img.filename)}
                        className="absolute top-2 right-2 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition shadow-lg"
                        style={{
                          background: isRemoved ? '#6EA072' : '#C8655D',
                          color: 'white'
                        }}
                      >
                        {isRemoved ? '↩' : <Trash2 className="h-4 w-4" />}
                      </button>
                      <textarea
                        value={img.caption || ''}
                        onChange={(e) => handleImageCaptionChange(img.filename, e.target.value)}
                        placeholder="Caption (optional)"
                        rows={2}
                        disabled={isRemoved}
                        className="mt-2 w-full px-2 py-1 rounded text-xs focus:outline-none resize-none disabled:opacity-50"
                        style={{
                          background: 'white',
                          border: '1px solid #E1DACF',
                          color: 'var(--text-brown)'
                        }}
                        onFocus={(e) => !isRemoved && (e.target.style.borderColor = '#E3A008')}
                        onBlur={(e) => !isRemoved && (e.target.style.borderColor = '#E1DACF')}
                      />
                      <p className="mt-1 text-xs truncate" style={{ color: '#7A6E63' }}>{img.filename}</p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-sm" style={{ color: '#7A6E63' }}>Note: To add more images, close this modal and use the "Add Images" button in the fact detail view.</p>
            </div>
          )}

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
              disabled={saving}
              className="px-6 py-2 rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: saving ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => !saving && (e.currentTarget.style.background = '#D99307')}
              onMouseOut={(e) => !saving && (e.currentTarget.style.background = '#E3A008')}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

