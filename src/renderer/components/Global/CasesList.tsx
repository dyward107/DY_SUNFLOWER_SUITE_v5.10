import React, { useEffect, useState } from 'react';
import { Plus, Search, Eye, Trash2 } from 'lucide-react';

interface CasesListProps {
  onNavigate: (page: string, caseId?: string) => void;
  onOpenNewCase: () => void;
}

interface Case {
  id: string;
  case_name: string;
  cm_number: string | null;
  lead_attorney: string | null;
  phase: string;
  status: string;
  date_opened: string;
}

const CasesList: React.FC<CasesListProps> = ({ onNavigate, onOpenNewCase }) => {
  const [cases, setCases] = useState<Case[]>([]);
  const [filteredCases, setFilteredCases] = useState<Case[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCases();
  }, []);

  useEffect(() => {
    filterCases();
  }, [cases, searchTerm, phaseFilter, statusFilter, typeFilter]);

  const loadCases = async () => {
    try {
      if (window.electronAPI) {
        const allCases = await window.electronAPI.cases.getAll();
        setCases(allCases);
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to load cases:', error);
      setLoading(false);
    }
  };

  const filterCases = () => {
    let filtered = [...cases];

    if (searchTerm) {
      filtered = filtered.filter(
        (c) =>
          c.case_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (c.cm_number && c.cm_number.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (phaseFilter !== 'all') {
      filtered = filtered.filter((c) => c.phase === phaseFilter);
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((c) => c.status === statusFilter);
    }

    setFilteredCases(filtered);
  };

  const handleDelete = async (caseId: string) => {
    if (window.confirm('Are you sure you want to delete this case?')) {
      try {
        if (window.electronAPI) {
          await window.electronAPI.cases.delete(caseId);
          loadCases();
        }
      } catch (error) {
        console.error('Failed to delete case:', error);
        alert('Failed to delete case');
      }
    }
  };

  const phases = ['Intake', 'Discovery', 'Litigation', 'Settlement', 'Trial', 'Appeal', 'Closed'];
  const statuses = ['Open', 'Closed', 'Pending'];

  const getPhaseBadgeClass = (phase: string) => {
    const classes: Record<string, string> = {
      Intake: 'badge-phase-monitor',
      Discovery: 'badge-phase-discovery',
      Litigation: 'badge-phase-litigation',
      Settlement: 'badge-phase-settlement',
      Trial: 'badge-phase-trial',
      Appeal: 'badge-phase-appeal',
      Closed: 'badge-phase-closed',
    };
    return classes[phase] || 'badge-phase-pending';
  };

  const getStatusBadgeClass = (status: string) => {
    const classes: Record<string, string> = {
      Open: 'badge-status-open',
      Closed: 'badge-status-closed',
      Pending: 'badge-status-pending',
    };
    return classes[status] || 'badge-status-active';
  };

  // Calculate statistics
  const totalCases = cases.length;
  const activeCases = cases.filter(c => c.status.toUpperCase() === 'OPEN').length;
  const inDiscovery = cases.filter(c => c.phase.toUpperCase() === 'DISCOVERY').length;
  const pendingMediation = cases.filter(c => c.phase.toUpperCase() === 'SETTLEMENT').length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-transparent border-t-sunflower-gold border-r-sunflower-gold"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8 bg-cream">
      <div className="max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-brown-text">
            Cases
          </h1>
          <button
            onClick={onOpenNewCase}
            className="btn-sunflower flex items-center gap-2"
          >
            <Plus className="h-5 w-5" />
            <span>+ New Case</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="filter-bar-warm mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-brown-caption" />
              <input
                type="text"
                placeholder="Search cases..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-warm w-full pl-10"
              />
            </div>

            {/* Phase Filter */}
            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              className="input-warm"
            >
              <option value="all">All Phases</option>
              {phases.map((phase) => (
                <option key={phase} value={phase}>
                  {phase}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-warm"
            >
              <option value="all">All Statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {/* Clear Filters */}
            <button
              onClick={() => {
                setSearchTerm('');
                setPhaseFilter('all');
                setStatusFilter('all');
                setTypeFilter('all');
              }}
              className="text-sm font-medium hover:underline self-center text-brown-muted"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Cases Table - Spreadsheet Style */}
        <div className="table-warm overflow-x-auto">
          {/* Tailwind divide utilities give visible grid without relying on custom CSS */}
          <table className="min-w-full text-sm divide-y divide-divider">
            <thead>
              <tr className="bg-oatmeal text-brown-text">
                <th className="px-4 py-3 text-left border border-divider font-semibold">Case Name</th>
                <th className="px-4 py-3 text-left border border-divider font-semibold">C/M #</th>
                <th className="px-4 py-3 text-left border border-divider font-semibold">Lead Attorney</th>
                <th className="px-4 py-3 text-left border border-divider font-semibold">Phase</th>
                <th className="px-4 py-3 text-left border border-divider font-semibold">Status</th>
                <th className="px-4 py-3 text-left border border-divider font-semibold">Opened</th>
                <th className="px-4 py-3 text-right border border-divider font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-brown-caption" style={{ background: '#FFFFFF' }}>
                    No cases found. Create your first case to get started.
                  </td>
                </tr>
              ) : (
                filteredCases.map((caseItem, index) => (
                  <tr
                    key={caseItem.id}
                    className="cursor-pointer"
                    onClick={() => onNavigate('case-detail', caseItem.id)}
                    style={{ 
                      background: index % 2 === 0 ? '#FFFFFF' : '#FFFDF7',
                      borderBottom: '1px solid #E1DACF'
                    }}
                  >
                    <td className="font-semibold text-brown-text border border-divider px-4 py-3">
                      {caseItem.case_name}
                    </td>
                    <td className="text-brown-muted border border-divider px-4 py-3">
                      {caseItem.cm_number || '-'}
                    </td>
                    <td className="text-brown-muted border border-divider px-4 py-3">
                      {caseItem.lead_attorney || '-'}
                    </td>
                    <td className="border border-divider px-4 py-3">
                      <span className={`badge-warm ${getPhaseBadgeClass(caseItem.phase)}`}>
                        {caseItem.phase}
                      </span>
                    </td>
                    <td className="border border-divider px-4 py-3">
                      <span className={`badge-warm ${getStatusBadgeClass(caseItem.status)}`}>
                        {caseItem.status}
                      </span>
                    </td>
                    <td className="text-brown-muted border border-divider px-4 py-3">
                      {new Date(caseItem.date_opened).toLocaleDateString()}
                    </td>
                    <td className="border border-divider px-4 py-3">
                      <div 
                        className="flex justify-end gap-2" 
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => onNavigate('case-detail', caseItem.id)}
                          className="action-btn action-btn-view"
                          title="View Case"
                        >
                          <Eye className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(caseItem.id)}
                          className="action-btn action-btn-delete"
                          title="Delete Case"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
          <div className="stat-card-warm">
            <div className="stat-number">{totalCases}</div>
            <div className="stat-label">Total Cases</div>
          </div>
          <div className="stat-card-warm">
            <div className="stat-number">{activeCases}</div>
            <div className="stat-label">Active Cases</div>
          </div>
          <div className="stat-card-warm">
            <div className="stat-number">{inDiscovery}</div>
            <div className="stat-label">In Discovery</div>
          </div>
          <div className="stat-card-warm">
            <div className="stat-number">{pendingMediation}</div>
            <div className="stat-label">Pending Settlement</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CasesList;