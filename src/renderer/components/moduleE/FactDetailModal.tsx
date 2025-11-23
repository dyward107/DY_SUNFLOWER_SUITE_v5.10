import { useState, useEffect } from 'react';
import { X, Edit, Trash2, Flag, Plus, Image as ImageIcon } from 'lucide-react';
import { CaseFact } from '../../types/Chronology';
import { FactEditModal } from './FactEditModal';
import { ImageLightbox } from './ImageLightbox';
import { AddImagesModal } from './AddImagesModal';

interface FactDetailModalProps {
  factId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  caseId: string;
}

export function FactDetailModal({ factId, isOpen, onClose, onUpdate, caseId }: FactDetailModalProps) {
  const [fact, setFact] = useState<CaseFact | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddImagesModal, setShowAddImagesModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    if (isOpen && factId) {
      loadFact();
    }
  }, [isOpen, factId, caseId]);

  async function loadFact() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const factData = await window.electronAPI.caseFacts.getById(factId);
        setFact(factData);
        
        // Load images
        if (factData && factData.image_list && factData.image_list.length > 0) {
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
    } catch (error) {
      console.error('Error loading fact:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!fact || !confirm('Are you sure you want to delete this fact/event? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.caseFacts.delete(factId);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error deleting fact:', error);
      alert(error?.message || 'Failed to delete fact');
    } finally {
      setDeleting(false);
    }
  }

  async function handleDeleteImage(imageFilename: string) {
    if (!confirm('Are you sure you want to delete this image?')) {
      return;
    }

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.caseFacts.deleteImage(factId, imageFilename);
        if (result && result.success) {
          await loadFact();
          onUpdate();
        }
      }
    } catch (error: any) {
      console.error('Error deleting image:', error);
      alert(error?.message || 'Failed to delete image');
    }
  }

  async function handleCreateTask() {
    if (!fact) return;

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.tasks.create({
          title: `Follow-up: ${fact.fact_description.substring(0, 50)}...`,
          case_id: caseId,
          description: `Created from fact: ${fact.fact_description}`,
          status: 'Open',
          priority: 'Medium'
        });
        if (result && result.success) {
          alert('Task created successfully');
        }
      }
    } catch (error: any) {
      console.error('Error creating task:', error);
      alert(error?.message || 'Failed to create task');
    }
  }


  function getFactTypeColor(type: string): { bg: string; text: string } {
    const colors: Record<string, { bg: string; text: string }> = {
      'Liability': { bg: '#C8655D', text: '#FFFFFF' },
      'Medical': { bg: '#6EA072', text: '#FFFFFF' },
      'Administrative': { bg: '#E3A008', text: '#FFFFFF' }
      
    };
    return colors[type] || { bg: '#7A6E63', text: '#FFFFFF' };
  }

  function openLightbox(index: number) {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-8 border border-border">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
          <p className="mt-4 text-foreground text-center">Loading fact...</p>
        </div>
      </div>
    );
  }

  if (!fact) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-8 border border-border">
          <p className="text-foreground text-center">Fact not found</p>
          <button
            onClick={onClose}
            className="mt-4 px-6 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 transition mx-auto block"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const factImages = fact.image_list || [];
  const followUpNeeded = typeof fact.follow_up_needed === 'boolean'
    ? fact.follow_up_needed
    : fact.follow_up_needed === 1;

  // Prepare images for lightbox
  const lightboxImages = factImages.map(img => ({
    src: imageUrls[img.filename] || '',
    caption: img.caption
  })).filter(img => img.src);

  const typeColors = getFactTypeColor(fact.fact_type);

  return (
    <>
      <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
        <div className="rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto m-4" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          fontFamily: 'var(--font-primary)'
        }}>
          {/* Header */}
          <div className="sticky top-0 px-6 py-4 flex justify-between items-center z-10" style={{ 
            background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
            borderBottom: '1px solid #E1DACF',
            borderTopLeftRadius: '0.5rem',
            borderTopRightRadius: '0.5rem'
          }}>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 rounded text-sm font-semibold" style={{ 
                  background: typeColors.bg,
                  color: typeColors.text
                }}>
                  {fact.fact_type}
                </span>
                <span style={{ color: 'var(--text-brown)' }}>{fact.fact_date || 'No date'}</span>
              </div>
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Fact Details</h2>
            </div>
            <button
              onClick={onClose}
              className="transition"
              style={{ color: '#7A6E63' }}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Description */}
            <div>
              <label className="block text-sm font-semibold mb-1" style={{ color: '#7A6E63' }}>Description</label>
              <p className="whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>{fact.fact_description}</p>
            </div>

            {/* Source Document */}
            {fact.source_document_title && (
              <div>
                <label className="block text-sm font-semibold mb-1" style={{ color: '#7A6E63' }}>Source Document</label>
                <button
                  onClick={() => {
                    // Navigate to discovery tab or open document
                    console.log('Open document:', fact.source_document_id);
                  }}
                  className="underline hover:no-underline"
                  style={{ color: '#5B7CBE' }}
                >
                  {fact.source_document_title}
                </button>
              </div>
            )}

            {/* Follow-up Info */}
            {followUpNeeded && (
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-1" style={{ color: '#7A6E63' }}>
                  <Flag className="h-4 w-4" style={{ color: '#C8655D' }} />
                  Follow-up Needed
                </label>
                {fact.follow_up_notes && (
                  <p className="whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>{fact.follow_up_notes}</p>
                )}
              </div>
            )}

            {/* Image Gallery */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block text-sm font-semibold" style={{ color: '#7A6E63' }}>
                  Images ({factImages.length})
                </label>
                <button
                  onClick={() => setShowAddImagesModal(true)}
                  className="px-3 py-1.5 rounded transition flex items-center gap-2 text-sm font-medium"
                  style={{
                    background: '#6EA072',
                    color: 'white'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#5C8E62'}
                  onMouseOut={(e) => e.currentTarget.style.background = '#6EA072'}
                >
                  <Plus className="h-4 w-4" />
                  Add Images
                </button>
              </div>

              {factImages.length > 0 ? (
                <div className="grid grid-cols-4 gap-4">
                  {factImages.map((img, index) => {
                    const imageUrl = imageUrls[img.filename];
                    if (!imageUrl) return null;

                    return (
                      <div key={index} className="relative group">
                        <img
                          src={imageUrl}
                          alt={img.caption || 'Image'}
                          className="w-full h-40 object-cover rounded cursor-pointer hover:opacity-75 transition"
                          style={{ border: '1px solid #E1DACF' }}
                          onClick={() => openLightbox(index)}
                        />
                        {img.caption && (
                          <p className="mt-1 text-xs text-center line-clamp-2" style={{ color: 'var(--text-brown)' }}>
                            {img.caption}
                          </p>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteImage(img.filename);
                          }}
                          className="absolute top-2 right-2 rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                          style={{ background: '#C8655D', color: 'white' }}
                          title="Delete image"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openLightbox(index);
                          }}
                          className="absolute bottom-2 left-2 rounded px-2 py-1 text-xs opacity-0 group-hover:opacity-100 transition"
                          style={{ background: 'rgba(0, 0, 0, 0.7)', color: 'white' }}
                        >
                          View Full
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center rounded" style={{ border: '1px solid #E1DACF', color: '#7A6E63' }}>
                  <ImageIcon className="h-12 w-12 mx-auto mb-2" style={{ opacity: 0.5 }} />
                  <p>No images uploaded</p>
                </div>
              )}
            </div>

            {/* Created Date */}
            {fact.created_date && (
              <div>
                <label className="block text-sm font-semibold mb-1" style={{ color: '#7A6E63' }}>Created Date</label>
                <p className="text-sm" style={{ color: 'var(--text-brown)' }}>{fact.created_date}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="sticky bottom-0 px-6 py-4 flex justify-between items-center" style={{ 
            background: '#F7F3E8',
            borderTop: '1px solid #E1DACF',
            borderBottomLeftRadius: '0.5rem',
            borderBottomRightRadius: '0.5rem'
          }}>
            <div className="flex gap-2">
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2 rounded transition flex items-center gap-2 font-medium"
                style={{
                  background: '#5B7CBE',
                  color: 'white'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#4A6AA8'}
                onMouseOut={(e) => e.currentTarget.style.background = '#5B7CBE'}
              >
                <Edit className="h-5 w-5" />
                Edit
              </button>
              {followUpNeeded && (
                <button
                  onClick={handleCreateTask}
                  className="px-4 py-2 rounded transition flex items-center gap-2 font-medium"
                  style={{
                    background: '#E3A008',
                    color: 'white'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
                  onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
                >
                  <Flag className="h-5 w-5" />
                  Create Task
                </button>
              )}
            </div>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-4 py-2 rounded transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
              style={{
                background: '#C8655D',
                color: 'white'
              }}
              onMouseOver={(e) => !deleting && (e.currentTarget.style.background = '#B55449')}
              onMouseOut={(e) => !deleting && (e.currentTarget.style.background = '#C8655D')}
            >
              <Trash2 className="h-5 w-5" />
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <FactEditModal
          factId={factId}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadFact();
            onUpdate();
          }}
          onUpdate={async () => {
            await loadFact();
            onUpdate();
          }}
          caseId={caseId}
        />
      )}

      {/* Add Images Modal */}
      {showAddImagesModal && (
        <AddImagesModal
          factId={factId}
          isOpen={showAddImagesModal}
          onClose={() => {
            setShowAddImagesModal(false);
            loadFact();
            onUpdate();
          }}
          onAdd={async () => {
            await loadFact();
            onUpdate();
          }}
        />
      )}

      {/* Lightbox */}
      {lightboxOpen && lightboxImages.length > 0 && (
        <ImageLightbox
          isOpen={lightboxOpen}
          images={lightboxImages}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
          onPrevious={() => setLightboxIndex(prev => Math.max(0, prev - 1))}
          onNext={() => setLightboxIndex(prev => Math.min(lightboxImages.length - 1, prev + 1))}
        />
      )}
    </>
  );
}

