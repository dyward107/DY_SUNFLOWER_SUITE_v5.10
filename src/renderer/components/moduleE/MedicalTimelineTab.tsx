import React, { useState, useEffect } from 'react';
import { Plus, Download, Calendar, ChevronDown, ChevronUp, Flag } from 'lucide-react';
import { CaseFact, FactImage } from '../../types/Chronology';
import { NewFactModal } from './NewFactModal';
import { FactDetailModal } from './FactDetailModal';

interface MedicalTimelineTabProps {
  caseId: string;
  caseName: string;
}

export function MedicalTimelineTab({ caseId, caseName }: MedicalTimelineTabProps) {
  const [facts, setFacts] = useState<CaseFact[]>([]);
  const [filteredFacts, setFilteredFacts] = useState<CaseFact[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedFacts, setExpandedFacts] = useState<Set<string>>(new Set());
  const [imageUrls, setImageUrls] = useState<Record<string, Record<string, string>>>({});
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');
  const [searchQuery, setSearchQuery] = useState('');

  // Sort order
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Modals
  const [showNewFactModal, setShowNewFactModal] = useState(false);
  const [selectedFactId, setSelectedFactId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [caseId]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [facts, sortOrder, searchQuery]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const factsData = await window.electronAPI.caseFacts.getMedicalTimeline(caseId);
        setFacts(factsData || []);
        
        // Load images for all facts
        await loadImagesForFacts(factsData || []);
      }
    } catch (error) {
      console.error('Error loading medical timeline:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadImagesForFacts(factsList: CaseFact[]) {
    const newImageUrls: Record<string, Record<string, string>> = {};
    
    for (const fact of factsList) {
      if (fact.image_list && fact.image_list.length > 0) {
        newImageUrls[fact.id] = {};
        
        for (const img of fact.image_list) {
          try {
            const dataDir = await window.electronAPI?.fs.getDataDir();
            const imagePath = `${dataDir}/${caseId}/chronology/${fact.id}/${img.filename}`;
            const base64 = await window.electronAPI?.fs.readFileBinary(imagePath);
            const fileExtension = img.filename.split('.').pop()?.toLowerCase() || '';
            newImageUrls[fact.id][img.filename] = `data:image/${fileExtension};base64,${base64}`;
          } catch (error) {
            console.error(`Error loading image ${img.filename}:`, error);
          }
        }
      }
    }
    
    setImageUrls(newImageUrls);
  }

  function applyFiltersAndSort() {
    let filtered = [...facts];

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(f => 
        f.fact_description.toLowerCase().includes(query) ||
        f.fact_date?.toLowerCase().includes(query) ||
        f.source_document_title?.toLowerCase().includes(query)
      );
    }

    // Sort by date
    filtered.sort((a, b) => {
      const dateA = a.fact_date ? new Date(a.fact_date).getTime() : 0;
      const dateB = b.fact_date ? new Date(b.fact_date).getTime() : 0;
      return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    });

    setFilteredFacts(filtered);
  }

  function toggleExpand(factId: string) {
    setExpandedFacts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(factId)) {
        newSet.delete(factId);
      } else {
        newSet.add(factId);
      }
      return newSet;
    });
  }

  async function handleExportMedicalSummary() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.caseFacts.exportMedicalSummary(caseId);
        if (result && result.success) {
          const blob = new Blob([result.content], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = result.filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      }
    } catch (error) {
      console.error('Error exporting medical summary:', error);
      alert('Failed to export medical summary');
    }
  }

  // Parse provider, diagnosis, treatment from fact_description
  function parseMedicalInfo(description: string): { provider?: string; diagnosis?: string; treatment?: string } {
    const lines = description.split('\n');
    const info: { provider?: string; diagnosis?: string; treatment?: string } = {};
    
    for (const line of lines) {
      const lowerLine = line.toLowerCase();
      if (lowerLine.includes('provider:') || lowerLine.includes('doctor:')) {
        info.provider = line.split(':').slice(1).join(':').trim();
      } else if (lowerLine.includes('diagnosis:')) {
        info.diagnosis = line.split(':').slice(1).join(':').trim();
      } else if (lowerLine.includes('treatment:')) {
        info.treatment = line.split(':').slice(1).join(':').trim();
      }
    }
    
    return info;
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#6EA072' }}></div>
        <p className="mt-4" style={{ color: 'var(--text-brown)' }}>Loading medical timeline...</p>
      </div>
    );
  }

  return (
    <div className="p-8" style={{ 
      background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
      minHeight: '100vh',
      fontFamily: 'var(--font-primary)'
    }}>
      {/* Header Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg p-4 text-center" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <div className="text-3xl font-bold" style={{ color: 'var(--text-brown)' }}>{filteredFacts.length}</div>
          <div className="text-sm" style={{ color: '#7A6E63' }}>Total Medical Events</div>
        </div>
        <div className="rounded-lg p-4 text-center" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <div className="text-3xl font-bold" style={{ color: '#6EA072' }}>
            {filteredFacts.filter(f => {
              const followUp = typeof f.follow_up_needed === 'boolean' ? f.follow_up_needed : f.follow_up_needed === 1;
              return followUp;
            }).length}
          </div>
          <div className="text-sm" style={{ color: '#7A6E63' }}>Follow-ups Needed</div>
        </div>
        <div className="rounded-lg p-4 text-center" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <div className="text-3xl font-bold" style={{ color: '#5B7CBE' }}>
            {filteredFacts.filter(f => f.image_list && f.image_list.length > 0).length}
          </div>
          <div className="text-sm" style={{ color: '#7A6E63' }}>With Attachments</div>
        </div>
      </div>

      {/* Search Bar & View Toggle */}
      <div className="mb-6 flex gap-4">
        <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-lg" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <span style={{ color: '#7A6E63' }}>🔍</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search medical events by date, description, provider, diagnosis..."
            className="flex-1 bg-transparent outline-none"
            style={{ color: 'var(--text-brown)' }}
          />
        </div>
        
        {/* View Mode Toggle */}
        <div className="flex gap-2 rounded-lg p-1" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <button
            onClick={() => setViewMode('timeline')}
            className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
            style={{
              background: viewMode === 'timeline' ? '#6EA072' : 'transparent',
              color: viewMode === 'timeline' ? 'white' : 'var(--text-brown)'
            }}
          >
            <span>📅</span> Timeline
          </button>
          <button
            onClick={() => setViewMode('table')}
            className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
            style={{
              background: viewMode === 'table' ? '#6EA072' : 'transparent',
              color: viewMode === 'table' ? 'white' : 'var(--text-brown)'
            }}
          >
            <span>📋</span> Table
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mb-8 flex justify-end gap-3">
        <button
          onClick={handleExportMedicalSummary}
          className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
          style={{
            background: '#FFFDF7',
            color: 'var(--text-brown)',
            border: '1px solid #E1DACF'
          }}
          onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
          onMouseOut={(e) => e.currentTarget.style.background = '#FFFDF7'}
        >
          <Download className="h-4 w-4" />
          Export Medical Summary
        </button>
        <button
          onClick={() => setShowNewFactModal(true)}
          className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
          style={{
            background: '#6EA072',
            color: 'white',
            border: '1px solid #5C8E62'
          }}
          onMouseOver={(e) => e.currentTarget.style.background = '#5C8E62'}
          onMouseOut={(e) => e.currentTarget.style.background = '#6EA072'}
        >
          <Plus className="h-4 w-4" />
          Add Medical Event
        </button>
      </div>

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="rounded-lg overflow-hidden" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <table className="w-full">
            <thead>
              <tr style={{ background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)', borderBottom: '2px solid #E1DACF' }}>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '15%' }}>
                  Date
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '20%' }}>
                  Provider
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '30%' }}>
                  Diagnosis / Treatment
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '25%' }}>
                  Notes
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '10%' }}>
                  Evidence
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredFacts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center" style={{ color: '#7A6E63' }}>
                    {facts.length === 0 
                      ? 'No medical events yet. Click "Add Medical Event" to get started.'
                      : 'No medical events match your search.'}
                  </td>
                </tr>
              ) : (
                filteredFacts.map((fact, index) => {
                  const factImages = fact.image_list || [];
                  const followUpNeeded = typeof fact.follow_up_needed === 'boolean'
                    ? fact.follow_up_needed
                    : fact.follow_up_needed === 1;
                  const medicalInfo = parseMedicalInfo(fact.fact_description);
                  
                  return (
                    <tr 
                      key={fact.id}
                      className="cursor-pointer transition-colors"
                      style={{ 
                        borderBottom: '1px solid #E1DACF',
                        background: index % 2 === 0 ? 'transparent' : 'rgba(247, 243, 232, 0.3)'
                      }}
                      onClick={() => setSelectedFactId(fact.id)}
                    >
                      {/* Date Column */}
                      <td className="px-4 py-4 align-top">
                        <div className="text-sm font-medium" style={{ color: 'var(--text-brown)' }}>
                          {fact.fact_date ? new Date(fact.fact_date).toLocaleDateString('en-US', {
                            month: 'numeric',
                            day: 'numeric',
                            year: 'numeric'
                          }) : 'No date'}
                        </div>
                        {followUpNeeded && (
                          <div className="mt-1 flex items-center gap-1">
                            <Flag className="h-3 w-3" style={{ color: '#C8655D' }} />
                            <span className="text-xs" style={{ color: '#C8655D' }}>Follow-up</span>
                          </div>
                        )}
                      </td>

                      {/* Provider Column */}
                      <td className="px-4 py-4 align-top">
                        <div className="text-sm" style={{ color: 'var(--text-brown)' }}>
                          {medicalInfo.provider || '-'}
                        </div>
                      </td>

                      {/* Diagnosis/Treatment Column */}
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-1">
                          {medicalInfo.diagnosis && (
                            <div>
                              <span className="text-xs font-medium" style={{ color: '#7A6E63' }}>Diagnosis: </span>
                              <span className="text-sm" style={{ color: 'var(--text-brown)' }}>{medicalInfo.diagnosis}</span>
                            </div>
                          )}
                          {medicalInfo.treatment && (
                            <div>
                              <span className="text-xs font-medium" style={{ color: '#7A6E63' }}>Treatment: </span>
                              <span className="text-sm" style={{ color: 'var(--text-brown)' }}>{medicalInfo.treatment}</span>
                            </div>
                          )}
                          {!medicalInfo.diagnosis && !medicalInfo.treatment && (
                            <span className="text-sm" style={{ color: '#7A6E63' }}>-</span>
                          )}
                        </div>
                      </td>

                      {/* Notes Column */}
                      <td className="px-4 py-4 align-top">
                        <div className="text-sm" style={{ color: 'var(--text-brown)' }}>
                          {fact.fact_description.length > 100 
                            ? fact.fact_description.substring(0, 100) + '...'
                            : fact.fact_description}
                        </div>
                        {fact.source_document_title && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              console.log('Open document:', fact.source_document_id);
                            }}
                            className="text-xs hover:underline mt-1"
                            style={{ color: '#5B7CBE' }}
                          >
                            Source: {fact.source_document_title}
                          </button>
                        )}
                      </td>

                      {/* Evidence Column */}
                      <td className="px-4 py-4 align-top">
                        {factImages.length > 0 ? (
                          <div className="flex items-center gap-1 text-xs" style={{ color: '#7A6E63' }}>
                            <span>📎</span>
                            <span>{factImages.length} attachment{factImages.length > 1 ? 's' : ''}</span>
                          </div>
                        ) : (
                          <span className="text-xs" style={{ color: '#7A6E63' }}>-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Timeline View */}
      {viewMode === 'timeline' && (
        <div className="relative max-w-6xl mx-auto">
          {/* Vertical Timeline Line - Centered */}
          <div 
            className="absolute top-0 bottom-0 w-1"
            style={{ 
              left: '50%', 
              transform: 'translateX(-50%)',
              background: '#6EA072'
            }}
          ></div>

          {/* Timeline Entries */}
          <div className="space-y-8">
            {filteredFacts.length === 0 ? (
              <div className="p-12 text-center rounded-lg" style={{ 
                background: '#FFFDF7', 
                border: '1px solid #E1DACF',
                color: '#7A6E63'
              }}>
                {facts.length === 0 
                  ? 'No medical events yet. Click "Add Medical Event" to get started.'
                  : 'No medical events match your search.'}
              </div>
            ) : (
              filteredFacts.map((fact, index) => {
                const isExpanded = expandedFacts.has(fact.id);
                const factImages = fact.image_list || [];
                const factImageUrls = imageUrls[fact.id] || {};
                const followUpNeeded = typeof fact.follow_up_needed === 'boolean'
                  ? fact.follow_up_needed
                  : fact.follow_up_needed === 1;
                const isLeft = index % 2 === 0;
                const medicalInfo = parseMedicalInfo(fact.fact_description);

                return (
                  <div key={fact.id} className="relative flex items-start" style={{ 
                    justifyContent: isLeft ? 'flex-start' : 'flex-end'
                  }}>
                    {/* Timeline Dot */}
                    <div 
                      className="absolute z-10 w-4 h-4 rounded-full border-2 border-white shadow-lg"
                      style={{ 
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: '#6EA072',
                        top: '0.5rem'
                      }}
                    ></div>

                    {/* Content Card */}
                    <div 
                      className="w-[45%] rounded-lg p-5 shadow-lg transition-all cursor-pointer"
                      style={{ 
                        background: '#FFFDF7',
                        border: '2px solid #6EA072',
                        marginLeft: isLeft ? '0' : 'auto',
                        marginRight: isLeft ? 'auto' : '0'
                      }}
                      onClick={() => setSelectedFactId(fact.id)}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.02)';
                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(110, 160, 114, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                      }}
                    >
                      {/* Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span 
                            className="px-3 py-1 rounded-full text-sm font-semibold"
                            style={{ 
                              background: '#6EA072',
                              color: 'white'
                            }}
                          >
                            🏥 Medical
                          </span>
                          <div className="flex items-center gap-2 text-sm" style={{ color: '#7A6E63' }}>
                            <Calendar className="h-4 w-4" />
                            <span>{fact.fact_date ? new Date(fact.fact_date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            }) : 'No date'}</span>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(fact.id);
                          }}
                          className="transition"
                          style={{ color: '#7A6E63' }}
                        >
                          {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                        </button>
                      </div>

                      {/* Provider */}
                      {medicalInfo.provider && (
                        <div className="mb-2">
                          <span className="text-sm font-semibold" style={{ color: '#7A6E63' }}>Provider: </span>
                          <span className="text-sm" style={{ color: 'var(--text-brown)' }}>{medicalInfo.provider}</span>
                        </div>
                      )}

                      {/* Diagnosis/Treatment */}
                      {medicalInfo.diagnosis && (
                        <div className="mb-2">
                          <span className="text-sm font-semibold" style={{ color: '#7A6E63' }}>Diagnosis: </span>
                          <span className="text-sm" style={{ color: 'var(--text-brown)' }}>{medicalInfo.diagnosis}</span>
                        </div>
                      )}
                      {medicalInfo.treatment && (
                        <div className="mb-3">
                          <span className="text-sm font-semibold" style={{ color: '#7A6E63' }}>Treatment: </span>
                          <span className="text-sm" style={{ color: 'var(--text-brown)' }}>{medicalInfo.treatment}</span>
                        </div>
                      )}

                      {/* Description */}
                      <p className={`text-sm mb-3 ${!isExpanded && fact.fact_description.length > 150 ? 'line-clamp-3' : ''}`} style={{ color: 'var(--text-brown)' }}>
                        {fact.fact_description}
                      </p>

                      {/* Expanded View */}
                      {isExpanded && (
                        <div className="mt-4 pt-4" style={{ borderTop: '1px solid #E1DACF' }}>
                          {fact.source_document_title && (
                            <div className="mb-3">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  console.log('Open document:', fact.source_document_id);
                                }}
                                className="text-sm hover:underline"
                                style={{ color: '#5B7CBE' }}
                              >
                                📄 Source: {fact.source_document_title}
                              </button>
                            </div>
                          )}

                          {/* Image Thumbnails */}
                          {factImages.length > 0 && (
                            <div className="mb-3">
                              <div className="flex flex-wrap gap-2">
                                {factImages.map((img, imgIndex) => {
                                  const imageUrl = factImageUrls[img.filename];
                                  if (!imageUrl) return null;

                                  return (
                                    <div key={imgIndex} className="relative group">
                                      <img
                                        src={imageUrl}
                                        alt={img.caption || 'Image'}
                                        className="w-20 h-20 object-cover rounded cursor-pointer hover:opacity-75 transition"
                                        style={{ border: '1px solid #E1DACF' }}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedFactId(fact.id);
                                        }}
                                        title={img.caption}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {followUpNeeded && (
                            <div className="flex items-center gap-2 mt-3">
                              <Flag className="h-4 w-4" style={{ color: '#C8655D' }} />
                              <span className="text-sm font-medium" style={{ color: '#C8655D' }}>Follow-up needed</span>
                              {fact.follow_up_notes && (
                                <span className="text-sm" style={{ color: '#7A6E63' }}>: {fact.follow_up_notes}</span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      {showNewFactModal && (
        <NewFactModal
          isOpen={showNewFactModal}
          onClose={() => setShowNewFactModal(false)}
          onSave={async (factData, imageFiles) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.caseFacts.create(caseId, { ...factData, fact_type: 'Medical' }, imageFiles);
              if (result && result.success) {
                await loadData();
              }
            } else {
              throw new Error('Electron API not available');
            }
          }}
          caseId={caseId}
          defaultFactType="Medical"
        />
      )}

      {selectedFactId && (
        <FactDetailModal
          factId={selectedFactId}
          isOpen={!!selectedFactId}
          onClose={() => {
            setSelectedFactId(null);
            loadData();
          }}
          onUpdate={() => loadData()}
          caseId={caseId}
        />
      )}
    </div>
  );
}
