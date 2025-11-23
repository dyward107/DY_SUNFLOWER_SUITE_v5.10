import React, { useState, useEffect } from 'react';
import { X, Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import { ImageFileInfo } from '../../types/Chronology';

interface AddImagesModalProps {
  factId: string;
  isOpen: boolean;
  onClose: () => void;
  onAdd: () => void;
}

export function AddImagesModal({ factId, isOpen, onClose, onAdd }: AddImagesModalProps) {
  const [imageFiles, setImageFiles] = useState<Array<ImageFileInfo & { preview?: string; tempId: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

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
            reader.onload = async (event) => {
              const base64 = event.target?.result as string;
              const preview = base64; // Already data URL format
              
              // Generate filename with timestamp
              const timestamp = Date.now();
              const extension = blob.type.split('/')[1] || 'png';
              const filename = `pasted-${timestamp}.${extension}`;
              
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
                  const tempId = `temp-paste-${timestamp}-${Math.random()}`;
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

  if (!isOpen) return null;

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
    
    if (imageFiles.length === 0) {
      setErrors({ images: 'Please select at least one image' });
      return;
    }

    setLoading(true);
    try {
      if (window.electronAPI) {
        // Convert image files to the format expected by the API
        const imageFilesForSave: ImageFileInfo[] = imageFiles.map(img => ({
          sourcePath: img.sourcePath,
          filename: img.filename,
          caption: img.caption || undefined
        }));

        const result = await window.electronAPI.caseFacts.addImages(factId, imageFilesForSave);
        if (result && result.success) {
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
          
          setImageFiles([]);
          setErrors({});
          onAdd();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error adding images:', error);
      setErrors({ submit: error?.message || 'Failed to add images' });
    } finally {
      setLoading(false);
    }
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
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>Add Images</h2>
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
                  color: 'white',
                  border: '1px solid #B57F00'
                }}
              >
                <Upload className="h-4 w-4" />
                Add Images (JPG, PNG, GIF, WEBP, TIFF, BMP)
              </button>
            </div>
            
            <p className="text-sm mb-3" style={{ color: '#7A6E63' }}>
              💡 Tip: You can also paste images directly from your clipboard (Ctrl+V / Cmd+V) after taking a screenshot
            </p>

            {/* Image Gallery */}
            {imageFiles.length > 0 ? (
              <div className="grid grid-cols-3 gap-4 p-4 rounded" style={{ background: 'rgba(247, 243, 232, 0.3)', border: '1px solid #E1DACF' }}>
                {imageFiles.map((img) => (
                  <div key={img.tempId} className="relative group">
                    {img.preview && (
                      <img
                        src={img.preview}
                        alt={img.filename}
                        className="w-full h-32 object-cover rounded"
                        style={{ border: '1px solid #E1DACF' }}
                      />
                    )}
                    {!img.preview && (
                      <div className="w-full h-32 rounded flex items-center justify-center" style={{ 
                        background: '#FFFDF7',
                        border: '1px solid #E1DACF'
                      }}>
                        <ImageIcon className="h-8 w-8" style={{ color: '#7A6E63', opacity: 0.5 }} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(img.tempId)}
                      className="absolute top-2 right-2 rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                      style={{ background: '#C8655D', color: 'white' }}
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
            ) : (
              <div className="p-8 text-center rounded" style={{ border: '1px solid #E1DACF', color: '#7A6E63' }}>
                <ImageIcon className="h-12 w-12 mx-auto mb-2" style={{ opacity: 0.5 }} />
                <p>No images selected</p>
              </div>
            )}

            {errors.images && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.images}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: '1px solid #E1DACF' }}>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded font-medium transition"
              style={{
                background: 'white',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#F7F3E8'}
              onMouseOut={(e) => e.currentTarget.style.background = 'white'}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || imageFiles.length === 0}
              className="px-6 py-2 rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: imageFiles.length > 0 && !loading ? '#E3A008' : 'rgba(227, 160, 8, 0.3)',
                color: 'white',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => !loading && imageFiles.length > 0 && (e.currentTarget.style.background = '#D99307')}
              onMouseOut={(e) => !loading && imageFiles.length > 0 && (e.currentTarget.style.background = '#E3A008')}
            >
              {loading ? 'Adding...' : 'Add Images'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

