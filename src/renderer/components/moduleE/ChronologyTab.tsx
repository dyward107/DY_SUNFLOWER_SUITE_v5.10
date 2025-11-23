import { useState, useEffect } from 'react';
import { Plus, Download, Flag, ChevronDown, ChevronUp } from 'lucide-react';
import { CaseFact } from '../../types/Chronology';
import { NewFactModal } from './NewFactModal';
import { FactDetailModal } from './FactDetailModal';

interface ChronologyTabProps {
  caseId: string;
  caseName: string;
}

export function ChronologyTab({ caseId, caseName }: ChronologyTabProps) {
  const [facts, setFacts] = useState<CaseFact[]>([]);
  const [filteredFacts, setFilteredFacts] = useState<CaseFact[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedFacts, setExpandedFacts] = useState<Set<string>>(new Set());
  const [imageUrls, setImageUrls] = useState<Record<string, Record<string, string>>>({});
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');
  const [searchQuery, setSearchQuery] = useState('');

  // Filters
  const [filters, setFilters] = useState({
    factType: '',
    dateFrom: '',
    dateTo: ''
  });
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Modals
  const [showNewFactModal, setShowNewFactModal] = useState(false);
  const [selectedFactId, setSelectedFactId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [caseId]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [facts, filters, sortOrder, searchQuery]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const factsData = await window.electronAPI.caseFacts.getByCase(caseId);
        setFacts(factsData || []);
        
        // Load images for all facts
        await loadImagesForFacts(factsData || []);
      }
    } catch (error) {
      console.error('Error loading chronology data:', error);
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
            newImageUrls[fact.id][img.filename] = `data:image/${img.filename.split('.').pop()?.toLowerCase()};base64,${base64}`;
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
        f.fact_type.toLowerCase().includes(query) ||
        f.source_document_title?.toLowerCase().includes(query)
      );
    }

    // Filter by type
    if (filters.factType) {
      filtered = filtered.filter(f => f.fact_type === filters.factType);
    }

    // Filter by date range
    if (filters.dateFrom) {
      filtered = filtered.filter(f => f.fact_date && f.fact_date >= filters.dateFrom);
    }

    if (filters.dateTo) {
      filtered = filtered.filter(f => f.fact_date && f.fact_date <= filters.dateTo);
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

  async function handleExportChronology() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.caseFacts.exportChronology(caseId);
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
      console.error('Error exporting chronology:', error);
      alert('Failed to export chronology');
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

  function getFactTypeDotColor(type: string): string {
    const colors: Record<string, string> = {
      'Liability': '#C8655D',
      'Medical': '#6EA072',
      'Administrative': '#E3A008'
    };
    return colors[type] || '#7A6E63';
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
        <p className="mt-4 text-foreground">Loading chronology...</p>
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
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="rounded-lg p-4 text-center" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <div className="text-3xl font-bold" style={{ color: 'var(--text-brown)' }}>{filteredFacts.length}</div>
          <div className="text-sm" style={{ color: '#7A6E63' }}>Total Events</div>
        </div>
        <div className="rounded-lg p-4 text-center" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <div className="text-3xl font-bold" style={{ color: '#6EA072' }}>
            {filteredFacts.filter(f => f.fact_type === 'Medical').length}
          </div>
          <div className="text-sm" style={{ color: '#7A6E63' }}>Medical Events</div>
        </div>
        <div className="rounded-lg p-4 text-center" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <div className="text-3xl font-bold" style={{ color: '#C8655D' }}>
            {filteredFacts.filter(f => f.fact_type === 'Liability').length}
          </div>
          <div className="text-sm" style={{ color: '#7A6E63' }}>Liability Events</div>
        </div>
        <div className="rounded-lg p-4 text-center" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <div className="text-3xl font-bold" style={{ color: '#E3A008' }}>
            {filteredFacts.filter(f => f.fact_type === 'Administrative').length}
          </div>
          <div className="text-sm" style={{ color: '#7A6E63' }}>Administrative Events</div>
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
            placeholder="Search facts by date, description, type, source..."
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
              background: viewMode === 'timeline' ? '#5B7CBE' : 'transparent',
              color: viewMode === 'timeline' ? 'white' : 'var(--text-brown)'
            }}
          >
            <span>📅</span> Timeline
          </button>
          <button
            onClick={() => setViewMode('table')}
            className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
            style={{
              background: viewMode === 'table' ? '#5B7CBE' : 'transparent',
              color: viewMode === 'table' ? 'white' : 'var(--text-brown)'
            }}
          >
            <span>📋</span> Table
          </button>
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm font-medium" style={{ color: '#7A6E63' }}>Filter by Category:</span>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => setFilters(prev => ({ ...prev, factType: '' }))}
            className="px-4 py-2 rounded-full font-medium transition"
            style={{
              background: !filters.factType ? '#5B7CBE' : '#FFFDF7',
              color: !filters.factType ? 'white' : 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
          >
            All Events
          </button>
          <button
            onClick={() => setFilters(prev => ({ ...prev, factType: 'Liability' }))}
            className="px-4 py-2 rounded-full font-medium transition flex items-center gap-2"
            style={{
              background: filters.factType === 'Liability' ? '#C8655D' : '#FFFDF7',
              color: filters.factType === 'Liability' ? 'white' : 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
          >
            <span>⚖️</span> Liability
          </button>
          <button
            onClick={() => setFilters(prev => ({ ...prev, factType: 'Medical' }))}
            className="px-4 py-2 rounded-full font-medium transition flex items-center gap-2"
            style={{
              background: filters.factType === 'Medical' ? '#6EA072' : '#FFFDF7',
              color: filters.factType === 'Medical' ? 'white' : 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
          >
            <span>🏥</span> Medical
          </button>
          <button
            onClick={() => setFilters(prev => ({ ...prev, factType: 'Administrative' }))}
            className="px-4 py-2 rounded-full font-medium transition flex items-center gap-2"
            style={{
              background: filters.factType === 'Administrative' ? '#E3A008' : '#FFFDF7',
              color: filters.factType === 'Administrative' ? 'white' : 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
          >
            <span>💼</span> Administrative
          </button>
          <div className="ml-auto flex gap-3">
            <button
              onClick={handleExportChronology}
              className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
              style={{
                background: '#FFFDF7',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
            >
              <Download className="h-4 w-4" />
              Export
            </button>
            <button
              onClick={() => setShowNewFactModal(true)}
              className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
              style={{
                background: '#E3A008',
                color: 'white',
                border: '1px solid #B57F00'
              }}
            >
              <Plus className="h-4 w-4" />
              Add Event
            </button>
          </div>
        </div>
      </div>

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="rounded-lg overflow-hidden" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
          <table className="w-full">
            <thead>
              <tr style={{ background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)', borderBottom: '2px solid #E1DACF' }}>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '15%' }}>
                  Date / Time
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '45%' }}>
                  Fact
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '20%' }}>
                  Issues
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--text-brown)', width: '20%' }}>
                  Evidence
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredFacts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center" style={{ color: '#7A6E63' }}>
                    {facts.length === 0 
                      ? 'No facts/events yet. Click "Add Event" to get started.'
                      : 'No facts match your search or filters.'}
                  </td>
                </tr>
              ) : (
                filteredFacts.map((fact, index) => {
                  const factImages = fact.image_list || [];
                  const followUpNeeded = typeof fact.follow_up_needed === 'boolean'
                    ? fact.follow_up_needed
                    : fact.follow_up_needed === 1;
                  const typeColors = getFactTypeColor(fact.fact_type);
                  
                  return (
                    <tr 
                      key={fact.id}
                      className="cursor-pointer transition-colors hover:bg-opacity-50"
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
                      </td>

                      {/* Fact Column */}
                      <td className="px-4 py-4 align-top">
                        <div className="space-y-2">
                          <p className="text-sm" style={{ color: 'var(--text-brown)' }}>
                            {fact.fact_description.length > 150 
                              ? fact.fact_description.substring(0, 150) + '...'
                              : fact.fact_description}
                          </p>
                          {fact.source_document_title && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                console.log('Open document:', fact.source_document_id);
                              }}
                              className="text-xs hover:underline"
                              style={{ color: '#5B7CBE' }}
                            >
                              Source: {fact.source_document_title}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Issues/Tags Column */}
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-wrap gap-1.5">
                          <span 
                            className="px-2 py-1 rounded text-xs font-medium"
                            style={{ 
                              background: typeColors.bg,
                              color: typeColors.text
                            }}
                          >
                            {fact.fact_type}
                          </span>
                          {followUpNeeded && (
                            <span 
                              className="px-2 py-1 rounded text-xs font-medium flex items-center gap-1"
                              style={{ 
                                background: '#C8655D',
                                color: 'white'
                              }}
                            >
                              <Flag className="h-3 w-3" />
                              Follow-up
                            </span>
                          )}
                        </div>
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
            background: '#5B7CBE'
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
                ? 'No facts/events yet. Click "Add Event" to get started.'
                : 'No facts match your filters.'}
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
              const typeColors = getFactTypeColor(fact.fact_type);
              const dotColor = getFactTypeDotColor(fact.fact_type);

              return (
                <div key={fact.id} className="relative flex items-start" style={{ 
                  justifyContent: isLeft ? 'flex-start' : 'flex-end'
                }}>
                  {/* Timeline Dot */}
                  <div 
                    className="absolute"
                    style={{ 
                      left: '50%', 
                      transform: 'translate(-50%, 8px)',
                      zIndex: 10
                    }}
                  >
                    <div 
                      className="w-4 h-4 rounded-full border-4"
                      style={{ 
                        background: dotColor,
                        borderColor: '#5B7CBE'
                      }}
                    ></div>
                  </div>

                  {/* Content Card - Alternating sides */}
                  <div 
                    className="rounded-lg overflow-hidden transition-all cursor-pointer"
                    style={{ 
                      width: '45%',
                      background: '#FFFDF7',
                      border: '1px solid #E1DACF',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
                      marginLeft: isLeft ? '0' : 'auto',
                      marginRight: isLeft ? 'auto' : '0'
                    }}
                    onClick={() => toggleExpand(fact.id)}
                  >
                    {/* Card Header */}
                    <div className="px-5 py-3 flex items-center justify-between" style={{ 
                      background: typeColors.bg
                    }}>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm" style={{ color: typeColors.text }}>
                          {new Date(fact.fact_date || '').toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                          })}
                        </span>
                        <span className="px-2 py-0.5 rounded text-xs font-semibold" style={{ 
                          background: 'rgba(255, 255, 255, 0.25)',
                          color: typeColors.text
                        }}>
                          {fact.fact_type.toUpperCase()}
                        </span>
                      </div>
                      {followUpNeeded && (
                        <Flag className="h-4 w-4" style={{ color: typeColors.text }} />
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="px-5 py-4">
                      <h3 className="font-bold text-base mb-2" style={{ color: 'var(--text-brown)' }}>
                        {fact.fact_type === 'Medical' && '🏥 '}
                        {fact.fact_type === 'Liability' && '⚖️ '}
                        {fact.fact_type === 'Administrative' && '📋 '}
                        {fact.fact_description.split('\n')[0].substring(0, 80)}
                        {fact.fact_description.split('\n')[0].length > 80 && '...'}
                      </h3>
                      
                      {!isExpanded && fact.fact_description.length > 100 && (
                        <p className="text-sm mb-3" style={{ color: '#7A6E63' }}>
                          {fact.fact_description.substring(0, 120)}...
                        </p>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(fact.id);
                        }}
                        className="px-4 py-1.5 rounded font-medium text-sm transition flex items-center gap-2"
                        style={{
                          background: typeColors.bg,
                          color: 'white'
                        }}
                      >
                        {isExpanded ? (
                          <>
                            Hide Details <ChevronUp className="h-4 w-4" />
                          </>
                        ) : (
                          <>
                            Show Details <ChevronDown className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>

                    {/* Expanded Content */}
                    {isExpanded && (
                      <div className="px-5 pb-4 space-y-3" style={{ borderTop: '1px solid #E1DACF' }}>
                        <div className="pt-4">
                          <p className="text-sm whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>
                            {fact.fact_description}
                          </p>
                        </div>

                        {/* Source Document */}
                        {fact.source_document_title && (
                          <div className="pt-2">
                            <span className="text-xs font-medium" style={{ color: '#7A6E63' }}>Source Document:</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                console.log('Open document:', fact.source_document_id);
                              }}
                              className="block text-sm hover:underline mt-1"
                              style={{ color: '#5B7CBE' }}
                            >
                              {fact.source_document_title}
                            </button>
                          </div>
                        )}

                        {/* Images */}
                        {factImages.length > 0 && (
                          <div className="pt-2">
                            <span className="text-xs font-medium mb-2 block" style={{ color: '#7A6E63' }}>
                              Attachments ({factImages.length}):
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {factImages.map((img, imgIndex) => {
                                const imageUrl = factImageUrls[img.filename];
                                if (!imageUrl) return null;

                                return (
                                  <div key={imgIndex} className="relative group">
                                    <img
                                      src={imageUrl}
                                      alt={img.caption || 'Image'}
                                      className="w-20 h-20 object-cover rounded border-2 hover:opacity-75 transition"
                                      style={{ borderColor: '#E1DACF' }}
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

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFactId(fact.id);
                          }}
                          className="px-4 py-2 rounded font-medium text-sm transition mt-2"
                          style={{
                            background: '#E3A008',
                            color: 'white',
                            border: '1px solid #B57F00'
                          }}
                        >
                          View Full Details & Edit
                        </button>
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
              const result = await window.electronAPI.caseFacts.create(caseId, factData, imageFiles);
              if (result && result.success) {
                await loadData();
              }
            } else {
              throw new Error('Electron API not available');
            }
          }}
          caseId={caseId}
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

