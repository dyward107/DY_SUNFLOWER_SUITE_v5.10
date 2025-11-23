import React, { useState, useEffect } from 'react';
import { X, CheckSquare, Square } from 'lucide-react';
import { CaseFact } from '../../types/Chronology';

interface ImportFactsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (factIds: string[]) => Promise<void>;
  caseId: string;
}

export function ImportFactsModal({ isOpen, onClose, onSave, caseId }: ImportFactsModalProps) {
  const [facts, setFacts] = useState<CaseFact[]>([]);
  const [selectedFactIds, setSelectedFactIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadFacts();
    }
  }, [isOpen, caseId]);

  async function loadFacts() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const factsData = await window.electronAPI.caseFacts.getByCase(caseId);
        setFacts(factsData || []);
      }
    } catch (error) {
      console.error('Error loading facts:', error);
    } finally {
      setLoading(false);
    }
  }

  function toggleFactSelection(factId: string) {
    setSelectedFactIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(factId)) {
        newSet.delete(factId);
      } else {
        newSet.add(factId);
      }
      return newSet;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (selectedFactIds.size === 0) {
      alert('Please select at least one fact to import');
      return;
    }
    
    setSaving(true);
    try {
      await onSave(Array.from(selectedFactIds));
      onClose();
    } catch (error: any) {
      console.error('Error importing facts:', error);
      alert(error?.message || 'Failed to import facts');
    } finally {
      setSaving(false);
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

  function truncateText(text: string, maxLength: number = 150): string {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto m-4" style={{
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
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>Import Facts from Chronology</h2>
          <button
            onClick={onClose}
            className="transition"
            style={{ color: '#7A6E63' }}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm mb-4" style={{ color: '#7A6E63' }}>
            Selected facts will be imported in the format: [Fact Date] - [Fact Description]
          </p>

          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
              <p className="mt-4" style={{ color: 'var(--text-brown)' }}>Loading facts...</p>
            </div>
          ) : (
            <>
              {facts.length === 0 ? (
                <div className="p-8 text-center" style={{ color: '#7A6E63' }}>
                  No facts found in chronology. Add facts to the chronology first.
                </div>
              ) : (
                <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                  <div className="grid grid-cols-12 gap-4 p-3 font-semibold text-sm sticky top-0" style={{
                    background: '#F7F3E8',
                    borderBottom: '2px solid #E1DACF',
                    color: 'var(--text-brown)'
                  }}>
                    <div className="col-span-1 text-center">Import</div>
                    <div className="col-span-2">Date</div>
                    <div className="col-span-2">Type</div>
                    <div className="col-span-7">Description</div>
                  </div>
                  
                  {facts.map((fact) => {
                    const isSelected = selectedFactIds.has(fact.id);
                    const typeColors = getFactTypeColor(fact.fact_type);
                    
                    return (
                      <div
                        key={fact.id}
                        className="grid grid-cols-12 gap-4 p-3 transition cursor-pointer"
                        style={{
                          borderBottom: '1px solid #E1DACF',
                          background: isSelected ? 'rgba(227, 160, 8, 0.1)' : 'transparent'
                        }}
                        onClick={() => toggleFactSelection(fact.id)}
                        onMouseEnter={(e) => !isSelected && (e.currentTarget.style.background = '#F7F3E8')}
                        onMouseLeave={(e) => !isSelected && (e.currentTarget.style.background = 'transparent')}
                      >
                        <div className="col-span-1 flex items-center justify-center">
                          {isSelected ? (
                            <CheckSquare className="h-5 w-5" style={{ color: '#E3A008' }} />
                          ) : (
                            <Square className="h-5 w-5" style={{ color: '#7A6E63' }} />
                          )}
                        </div>
                        
                        <div className="col-span-2 text-sm" style={{ color: 'var(--text-brown)' }}>
                          {fact.fact_date || 'N/A'}
                        </div>
                        
                        <div className="col-span-2">
                          <span className="px-2 py-1 rounded text-xs font-semibold" style={{
                            background: typeColors.bg,
                            color: typeColors.text
                          }}>
                            {fact.fact_type}
                          </span>
                        </div>
                        
                        <div className="col-span-7 text-sm" style={{ color: 'var(--text-brown)' }}>
                          {truncateText(fact.fact_description)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 pt-4 flex justify-between items-center" style={{ borderTop: '1px solid #E1DACF', background: '#F7F3E8' }}>
                <p className="text-sm" style={{ color: '#7A6E63' }}>
                  {selectedFactIds.size} fact{selectedFactIds.size !== 1 ? 's' : ''} selected
                </p>
                <div className="flex gap-3">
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
                    disabled={saving || selectedFactIds.size === 0}
                    className="px-6 py-2 rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: saving || selectedFactIds.size === 0 ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                      color: 'var(--text-brown)',
                      border: '1px solid #B57F00'
                    }}
                    onMouseOver={(e) => !saving && selectedFactIds.size > 0 && (e.currentTarget.style.background = '#D99307')}
                    onMouseOut={(e) => !saving && selectedFactIds.size > 0 && (e.currentTarget.style.background = '#E3A008')}
                  >
                    {saving ? 'Importing...' : 'Import Facts'}
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

