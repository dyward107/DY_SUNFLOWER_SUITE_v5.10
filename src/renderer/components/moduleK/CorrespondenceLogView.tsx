import React, { useState, useEffect } from 'react';
import { Plus, Download, Filter, ArrowUpDown } from 'lucide-react';
import { Correspondence, CorrespondenceFilters } from '../../types/Correspondence';
import { NewCorrespondenceModal } from './NewCorrespondenceModal';
import { CorrespondenceDetailModal } from './CorrespondenceDetailModal';

interface CorrespondenceLogViewProps {
  onNavigate: (page: string, caseId?: string) => void;
  onOpenNewCorrespondence: () => void;
}

type SortColumn = 'date' | 'case' | 'type' | 'contact' | null;
type SortDirection = 'asc' | 'desc';

export function CorrespondenceLogView({ onNavigate, onOpenNewCorrespondence }: CorrespondenceLogViewProps) {
  const [correspondence, setCorrespondence] = useState<Correspondence[]>([]);
  const [filteredCorrespondence, setFilteredCorrespondence] = useState<Correspondence[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedCorrId, setSelectedCorrId] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState<SortColumn>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  
  const [filters, setFilters] = useState<CorrespondenceFilters>({
    caseId: '',
    type: '',
    contact: '',
    dateFrom: '',
    dateTo: '',
    followUpPending: false
  });

  const [appliedFilters, setAppliedFilters] = useState<CorrespondenceFilters>({});

  const [stats, setStats] = useState({
    total: 0,
    followUpsPending: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    calculateStats();
    applySorting();
  }, [correspondence, appliedFilters]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [corrData, casesData] = await Promise.all([
          window.electronAPI.correspondence.getAll(),
          window.electronAPI.cases.getAll()
        ]);
        setCorrespondence(corrData || []);
        setCases(casesData || []);
        setAppliedFilters({}); // Load all initially
      }
    } catch (error) {
      console.error('Error loading correspondence:', error);
    } finally {
      setLoading(false);
    }
  }

  async function applyFilters() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.correspondence.getAll(filters);
        setCorrespondence(result || []);
        setAppliedFilters({ ...filters });
      }
    } catch (error) {
      console.error('Error applying filters:', error);
    } finally {
      setLoading(false);
    }
  }

  function clearFilters() {
    const emptyFilters: CorrespondenceFilters = {
      caseId: '',
      type: '',
      contact: '',
      dateFrom: '',
      dateTo: '',
      followUpPending: false
    };
    setFilters(emptyFilters);
    setAppliedFilters({});
    loadData();
  }

  function calculateStats() {
    const today = new Date().toISOString().split('T')[0];
    const filtered = correspondence.filter(corr => {
      if (appliedFilters.caseId && corr.case_id !== appliedFilters.caseId) return false;
      if (appliedFilters.type && corr.communication_type !== appliedFilters.type) return false;
      if (appliedFilters.contact) {
        const contactName = corr.contact_name || '';
        const searchTerm = appliedFilters.contact.toLowerCase();
        if (!contactName.toLowerCase().includes(searchTerm)) return false;
      }
      if (appliedFilters.dateFrom && corr.communication_date < appliedFilters.dateFrom) return false;
      if (appliedFilters.dateTo && corr.communication_date > appliedFilters.dateTo) return false;
      if (appliedFilters.followUpPending) {
        const followUpNeeded = typeof corr.follow_up_needed === 'boolean' ? corr.follow_up_needed : corr.follow_up_needed === 1;
        if (!followUpNeeded || (corr.follow_up_date && corr.follow_up_date < today)) return false;
      }
      return true;
    });

    setStats({
      total: correspondence.length, // All time total
      followUpsPending: correspondence.filter(c => {
        const followUpNeeded = typeof c.follow_up_needed === 'boolean' ? c.follow_up_needed : c.follow_up_needed === 1;
        return followUpNeeded && (!c.follow_up_date || c.follow_up_date >= today);
      }).length
    });

    setFilteredCorrespondence(filtered);
  }

  function applySorting() {
    if (!sortColumn) {
      return;
    }

    const sorted = [...filteredCorrespondence].sort((a, b) => {
      let comparison = 0;

      switch (sortColumn) {
        case 'date':
          comparison = new Date(a.communication_date).getTime() - new Date(b.communication_date).getTime();
          break;
        case 'case':
          comparison = (a.case_name || '').localeCompare(b.case_name || '');
          break;
        case 'type':
          comparison = a.communication_type.localeCompare(b.communication_type);
          break;
        case 'contact':
          comparison = (a.contact_name || '').localeCompare(b.contact_name || '');
          break;
        default:
          return 0;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    setFilteredCorrespondence(sorted);
  }

  function handleSort(column: SortColumn) {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  }

  async function handleExportCSV() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.correspondence.exportCSV(appliedFilters);
        if (result && result.success) {
          const blob = new Blob([result.content], { type: 'text/csv' });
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
      console.error('Error exporting CSV:', error);
      alert('Failed to export correspondence log');
    }
  }

  function getTypeBadgeColor(type: string): string {
    const colors: Record<string, string> = {
      'Email': 'bg-blue-600',
      'Phone Call': 'bg-green-600',
      'Letter': 'bg-orange-600',
      'Meeting': 'bg-purple-600'
    };
    return colors[type] || 'bg-card';
  }

  function isFollowUpNeeded(corr: Correspondence): boolean {
    const followUpNeeded = typeof corr.follow_up_needed === 'boolean' 
      ? corr.follow_up_needed 
      : corr.follow_up_needed === 1;
    
    if (!followUpNeeded) return false;
    
    if (!corr.follow_up_date) return true;
    
    const today = new Date().toISOString().split('T')[0];
    return corr.follow_up_date >= today;
  }

  if (loading && correspondence.length === 0) {
    return (
      <div className="min-h-screen bg-gray-25 text-gray-900 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
          <p className="mt-4">Loading correspondence...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-25 text-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-sunflower-gold">Communications</h1>
            <div className="flex gap-3">
              <button
                onClick={handleExportCSV}
                className="px-4 py-2 bg-background text-gray-900 rounded hover:bg-card transition flex items-center gap-2"
              >
                <Download className="h-5 w-5" />
                Export Log
              </button>
              <button
                onClick={() => setShowNewModal(true)}
                className="px-4 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 transition flex items-center gap-2"
              >
                <Plus className="h-5 w-5" />
                Log Communication
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-background p-4 rounded-lg border border-border">
              <div className="text-3xl font-bold text-sunflower-gold">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total Communications (All Time)</div>
            </div>
            <div className="bg-background p-4 rounded-lg border border-border">
              <div className="text-3xl font-bold text-sunflower-gold">{stats.followUpsPending}</div>
              <div className="text-sm text-muted-foreground">Follow-ups Pending</div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-background p-4 rounded-lg border border-border">
            <div className="grid grid-cols-3 gap-4 mb-4">
              <select
                value={filters.caseId}
                onChange={(e) => setFilters(prev => ({ ...prev, caseId: e.target.value }))}
                className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
              >
                <option value="">All Cases</option>
                {cases.map(c => (
                  <option key={c.id} value={c.id}>{c.case_name}</option>
                ))}
              </select>

              <select
                value={filters.type}
                onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
                className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
              >
                <option value="">All Types</option>
                <option value="Email">Email</option>
                <option value="Phone Call">Phone Call</option>
                <option value="Letter">Letter</option>
                <option value="Meeting">Meeting</option>
              </select>

              <input
                type="text"
                value={filters.contact}
                onChange={(e) => setFilters(prev => ({ ...prev, contact: e.target.value }))}
                placeholder="Search contact..."
                className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
                placeholder="From Date"
                className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
              />

              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
                placeholder="To Date"
                className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
              />

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.followUpPending || false}
                  onChange={(e) => setFilters(prev => ({ ...prev, followUpPending: e.target.checked }))}
                  className="w-4 h-4 text-sunflower-gold bg-background border-border rounded focus:ring-[#FFD700]"
                />
                <span className="text-gray-900">Follow-up Pending Only</span>
              </label>
            </div>

            <div className="flex gap-3">
              <button
                onClick={applyFilters}
                className="px-4 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 transition"
              >
                Apply Filters
              </button>
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-card text-gray-900 rounded hover:bg-card0 transition"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-background rounded-lg shadow overflow-hidden border border-border">
          {filteredCorrespondence.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              {correspondence.length === 0 
                ? 'No communications logged yet. Click "Log Communication" to get started.'
                : 'No communications match your filters.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-background border-b-2 border-border">
                  <tr>
                    <th 
                      className="px-6 py-3 text-left font-semibold text-sunflower-gold cursor-pointer hover:bg-gray-650 transition"
                      onClick={() => handleSort('date')}
                    >
                      <div className="flex items-center gap-2">
                        Date
                        <ArrowUpDown className="h-4 w-4" />
                      </div>
                    </th>
                    <th 
                      className="px-6 py-3 text-left font-semibold text-sunflower-gold cursor-pointer hover:bg-gray-650 transition"
                      onClick={() => handleSort('case')}
                    >
                      <div className="flex items-center gap-2">
                        Case Name
                        <ArrowUpDown className="h-4 w-4" />
                      </div>
                    </th>
                    <th 
                      className="px-6 py-3 text-left font-semibold text-sunflower-gold cursor-pointer hover:bg-gray-650 transition"
                      onClick={() => handleSort('type')}
                    >
                      <div className="flex items-center gap-2">
                        Communication Type
                        <ArrowUpDown className="h-4 w-4" />
                      </div>
                    </th>
                    <th 
                      className="px-6 py-3 text-left font-semibold text-sunflower-gold cursor-pointer hover:bg-gray-650 transition"
                      onClick={() => handleSort('contact')}
                    >
                      <div className="flex items-center gap-2">
                        Contact Name
                        <ArrowUpDown className="h-4 w-4" />
                      </div>
                    </th>
                    <th className="px-6 py-3 text-left font-semibold text-sunflower-gold">Summary</th>
                    <th className="px-6 py-3 text-left font-semibold text-sunflower-gold">Outcome</th>
                    <th className="px-6 py-3 text-left font-semibold text-sunflower-gold">Follow-up Needed?</th>
                    <th className="px-6 py-3 text-left font-semibold text-sunflower-gold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCorrespondence.map((corr, index) => (
                    <tr 
                      key={corr.id} 
                      className={`border-b border-border hover:bg-gray-750 transition ${
                        index % 2 === 0 ? 'bg-background' : 'bg-gray-850'
                      }`}
                    >
                      <td className="px-6 py-4">{new Date(corr.communication_date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-semibold">
                        <button
                          onClick={() => onNavigate('case-detail', corr.case_id)}
                          className="text-gray-900 hover:text-sunflower-gold transition"
                        >
                          {corr.case_name || '-'}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-gray-900 text-sm ${getTypeBadgeColor(corr.communication_type)}`}>
                          {corr.communication_type}
                        </span>
                      </td>
                      <td className="px-6 py-4">{corr.contact_name || '-'}</td>
                      <td className="px-6 py-4 max-w-md truncate" title={corr.summary}>
                        {corr.summary}
                      </td>
                      <td className="px-6 py-4 max-w-md truncate" title={corr.outcome || ''}>
                        {corr.outcome || '-'}
                      </td>
                      <td className="px-6 py-4">
                        {isFollowUpNeeded(corr) ? (
                          <span className="flex items-center gap-1 text-red-400">
                            🚩 Yes
                            {corr.follow_up_date && (
                              <span className="text-xs text-muted-foreground">({corr.follow_up_date})</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => setSelectedCorrId(corr.id)}
                          className="text-sunflower-gold font-semibold hover:text-[#E6C200] transition"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showNewModal && (
        <NewCorrespondenceModal
          isOpen={showNewModal}
          onClose={() => setShowNewModal(false)}
          onSave={async (corrData) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.correspondence.create(corrData);
              await loadData();
              return result;
            }
            throw new Error('Electron API not available');
          }}
        />
      )}

      {selectedCorrId && (
        <CorrespondenceDetailModal
          corrId={selectedCorrId}
          isOpen={!!selectedCorrId}
          onClose={() => {
            setSelectedCorrId(null);
            loadData();
          }}
          onUpdate={() => loadData()}
        />
      )}
    </div>
  );
}

