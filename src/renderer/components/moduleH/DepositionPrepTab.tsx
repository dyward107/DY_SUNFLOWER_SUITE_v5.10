import React, { useState, useEffect } from 'react';
import { Plus, Download, Edit, Trash2, FileText, Upload } from 'lucide-react';
import { DepositionOutline } from '../../types/Depositions';
import { NewDepositionModal } from './NewDepositionModal';
import { DepositionDetailModal } from './DepositionDetailModal';

interface DepositionPrepTabProps {
  caseId: string;
  caseName: string;
}

type SortOption = 'witness_name' | 'date';
type StatusFilter = 'all' | 'Scheduled' | 'Completed';

export function DepositionPrepTab({ caseId, caseName }: DepositionPrepTabProps) {
  const [depositions, setDepositions] = useState<DepositionOutline[]>([]);
  const [filteredDepositions, setFilteredDepositions] = useState<DepositionOutline[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOption, setSortOption] = useState<SortOption>('witness_name');
  const [showNewDepositionModal, setShowNewDepositionModal] = useState(false);
  const [selectedDepositionId, setSelectedDepositionId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [caseId]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [depositions, statusFilter, sortOption]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const depositionsData = await window.electronAPI.depositions.getByCase(caseId);
        setDepositions(depositionsData || []);
      }
    } catch (error) {
      console.error('Error loading depositions:', error);
    } finally {
      setLoading(false);
    }
  }

  function applyFiltersAndSort() {
    let filtered = [...depositions];

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(d => d.status === statusFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortOption === 'witness_name') {
        return (a.witness_name || '').localeCompare(b.witness_name || '');
      } else {
        // date
        const dateA = a.deposition_date ? new Date(a.deposition_date).getTime() : 0;
        const dateB = b.deposition_date ? new Date(b.deposition_date).getTime() : 0;
        return dateA - dateB;
      }
    });

    setFilteredDepositions(filtered);
  }

  async function handleDelete(depId: string) {
    if (!confirm('Are you sure you want to delete this deposition? This action cannot be undone.')) {
      return;
    }

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.depositions.delete(depId);
        if (result && result.success) {
          await loadData();
        }
      }
    } catch (error: any) {
      console.error('Error deleting deposition:', error);
      alert(error?.message || 'Failed to delete deposition');
    }
  }

  function getStatusColor(status: string): { bg: string; text: string } {
    return status === 'Completed' 
      ? { bg: '#6EA072', text: '#FFFFFF' }
      : { bg: '#E3A008', text: '#FFFFFF' };
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
        <p className="mt-4" style={{ color: 'var(--text-brown)' }}>Loading depositions...</p>
      </div>
    );
  }

  return (
    <div className="p-8" style={{ 
      background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
      minHeight: '100vh',
      fontFamily: 'var(--font-primary)'
    }}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>{caseName} - Deposition Prep</h2>
        <div className="flex gap-3">
          <button
            onClick={() => setShowNewDepositionModal(true)}
            className="px-4 py-2 rounded font-semibold transition flex items-center gap-2"
            style={{
              background: '#E3A008',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
            onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
          >
            <Plus className="h-5 w-5" />
            New Deposition
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-lg mb-6 grid grid-cols-2 gap-4" style={{
        background: '#FFFDF7',
        border: '1px solid #E1DACF'
      }}>
        <div>
          <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 rounded focus:outline-none"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          >
            <option value="all">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>Sort by</label>
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as SortOption)}
            className="w-full px-3 py-2 rounded focus:outline-none"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          >
            <option value="witness_name">Witness Name</option>
            <option value="date">Deposition Date</option>
          </select>
        </div>
      </div>

      {/* Depositions Table */}
      <div className="rounded-lg overflow-hidden" style={{
        background: '#FFFDF7',
        border: '1px solid #E1DACF'
      }}>
        {filteredDepositions.length === 0 ? (
          <div className="p-8 text-center" style={{ color: '#7A6E63' }}>
            {depositions.length === 0 
              ? 'No depositions yet. Click "New Deposition" to get started.'
              : 'No depositions match your filters.'}
          </div>
        ) : (
          <table className="w-full">
            <thead style={{
              background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
              borderBottom: '2px solid #E1DACF'
            }}>
              <tr>
                <th className="px-4 py-3 text-left font-semibold" style={{ color: 'var(--text-brown)' }}>Witness Name</th>
                <th className="px-4 py-3 text-left font-semibold" style={{ color: 'var(--text-brown)' }}>Deposition Date</th>
                <th className="px-4 py-3 text-left font-semibold" style={{ color: 'var(--text-brown)' }}>Status</th>
                <th className="px-4 py-3 text-center font-semibold" style={{ color: 'var(--text-brown)' }}># Questions</th>
                <th className="px-4 py-3 text-center font-semibold" style={{ color: 'var(--text-brown)' }}># Exhibits</th>
                <th className="px-4 py-3 text-right font-semibold" style={{ color: 'var(--text-brown)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDepositions.map((dep, index) => {
                const statusColors = getStatusColor(dep.status);
                return (
                  <tr
                    key={dep.id}
                    className="transition cursor-pointer"
                    style={{
                      borderBottom: '1px solid #E1DACF',
                      background: index % 2 === 0 ? 'transparent' : 'rgba(247, 243, 232, 0.3)'
                    }}
                    onClick={() => setSelectedDepositionId(dep.id)}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#FBEBC8'}
                    onMouseLeave={(e) => e.currentTarget.style.background = index % 2 === 0 ? 'transparent' : 'rgba(247, 243, 232, 0.3)'}
                  >
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-brown)' }}>{dep.witness_name}</td>
                    <td className="px-4 py-3" style={{ color: '#7A6E63' }}>
                      {dep.deposition_date || 'Not scheduled'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 rounded text-sm font-semibold" style={{
                        background: statusColors.bg,
                        color: statusColors.text
                      }}>
                        {dep.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center" style={{ color: '#7A6E63' }}>
                      {dep.question_count || 0}
                    </td>
                    <td className="px-4 py-3 text-center" style={{ color: '#7A6E63' }}>
                      {dep.exhibit_count || 0}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedDepositionId(dep.id)}
                          className="transition p-1"
                          style={{ color: '#5B7CBE' }}
                          onMouseOver={(e) => e.currentTarget.style.color = '#4A6BA8'}
                          onMouseOut={(e) => e.currentTarget.style.color = '#5B7CBE'}
                          title="Edit"
                        >
                          <Edit className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(dep.id)}
                          className="transition p-1"
                          style={{ color: '#C8655D' }}
                          onMouseOver={(e) => e.currentTarget.style.color = '#B5544D'}
                          onMouseOut={(e) => e.currentTarget.style.color = '#C8655D'}
                          title="Delete"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modals */}
      {showNewDepositionModal && (
        <NewDepositionModal
          isOpen={showNewDepositionModal}
          onClose={() => setShowNewDepositionModal(false)}
          onSave={async (depositionData) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.depositions.create(caseId, depositionData);
              if (result && result.success) {
                await loadData();
              }
              return result;
            } else {
              throw new Error('Electron API not available');
            }
          }}
        />
      )}

      {selectedDepositionId && (
        <DepositionDetailModal
          depId={selectedDepositionId}
          isOpen={!!selectedDepositionId}
          onClose={() => {
            setSelectedDepositionId(null);
            loadData();
          }}
          onUpdate={() => loadData()}
          caseId={caseId}
        />
      )}
    </div>
  );
}

