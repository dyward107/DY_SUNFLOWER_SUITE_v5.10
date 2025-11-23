import React, { useState, useEffect } from 'react';
import { referenceData } from '../../../data/reference/loadReferenceData';
import { Case, CasePhase, CaseStatus } from '../../types/ModuleA';

interface FilterState {
  leadAttorney: string;
  phase: string;
  status: string;
  caseType: string;
  searchTerm: string;
}

interface CaseListViewProps {
  onNavigate: (page: string, caseId?: string) => void;
  onOpenNewCase: () => void;
}

export function CaseListView({ onNavigate, onOpenNewCase }: CaseListViewProps) {
  const [cases, setCases] = useState<Case[]>([]);
  const [filteredCases, setFilteredCases] = useState<Case[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    leadAttorney: '',
    phase: '',
    status: '',
    caseType: '',
    searchTerm: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCases();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [cases, filters]);

  async function loadCases() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.cases.getAll();
        setCases(result || []);
      }
    } catch (error) {
      console.error('Error loading cases:', error);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    let filtered = [...cases];

    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(c =>
        c.case_name?.toLowerCase().includes(term) ||
        c.cm_number?.toLowerCase().includes(term) ||
        c.primary_plaintiff_name?.toLowerCase().includes(term) ||
        c.primary_defendant_name?.toLowerCase().includes(term)
      );
    }

    if (filters.leadAttorney) {
      filtered = filtered.filter(c => c.lead_attorney === filters.leadAttorney);
    }

    if (filters.phase) {
      filtered = filtered.filter(c => c.phase === filters.phase);
    }

    if (filters.status) {
      filtered = filtered.filter(c => c.status === filters.status);
    }

    if (filters.caseType) {
      filtered = filtered.filter(c => c.case_type === filters.caseType);
    }

    setFilteredCases(filtered);
  }

  function handleFilterChange(key: keyof FilterState, value: string) {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  }

  const attorneys = referenceData.getAttorneyList();
  const caseTypes = [...new Set(cases.map(c => c.case_type).filter(Boolean))];
  const phases: CasePhase[] = ['monitor-for-service', 'pre-suit', 'pending-mediation', 'pending-lawsuit', 'discovery', 'pre-trial', 'trial-prep', 'settled', 'dismissed', 'closed-file'];
  const statuses: CaseStatus[] = ['pending', 'pending-service', 'pending-lawsuit', 'active', 'on-hold', 'settled', 'dismissed', 'closed', 'conflict-clearance'];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-25 text-gray-900 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
          <p className="mt-4">Loading cases...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-25 text-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-sunflower-gold mb-4">Cases</h1>
          <div className="flex justify-between items-center mb-6">
            <input
              type="text"
              placeholder="Search cases..."
              className="px-4 py-2 bg-background border-2 border-border rounded text-gray-900 placeholder-gray-400 focus:border-sunflower-gold focus:outline-none"
              value={filters.searchTerm}
              onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
            />
            <button
              onClick={onOpenNewCase}
              className="px-4 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 transition"
            >
              + New Case
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-background p-4 rounded-lg mb-6 grid grid-cols-5 gap-4">
          <select
            value={filters.leadAttorney}
            onChange={(e) => handleFilterChange('leadAttorney', e.target.value)}
            className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
          >
            <option value="">All Attorneys</option>
            {attorneys.map(att => (
              <option key={att} value={att}>{att}</option>
            ))}
          </select>

          <select
            value={filters.phase}
            onChange={(e) => handleFilterChange('phase', e.target.value)}
            className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
          >
            <option value="">All Phases</option>
            {phases.map(phase => (
              <option key={phase} value={phase}>
                {phase.replace(/-/g, ' ').toUpperCase()}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
          >
            <option value="">All Statuses</option>
            {statuses.map(status => (
              <option key={status} value={status}>
                {status.replace(/-/g, ' ').toUpperCase()}
              </option>
            ))}
          </select>

          <select
            value={filters.caseType}
            onChange={(e) => handleFilterChange('caseType', e.target.value)}
            className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
          >
            <option value="">All Types</option>
            {caseTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          <button
            onClick={() => setFilters({
              leadAttorney: '',
              phase: '',
              status: '',
              caseType: '',
              searchTerm: ''
            })}
            className="px-3 py-2 bg-card text-gray-900 rounded hover:bg-card0 transition"
          >
            Clear Filters
          </button>
        </div>

        {/* Cases Table */}
        <div className="table-warm">
          {filteredCases.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              {cases.length === 0 ? 'No cases yet. Click "New Case" to get started.' : 'No cases match your filters.'}
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th>Case Name</th>
                  <th>C/M #</th>
                  <th>Lead Attorney</th>
                  <th>Phase</th>
                  <th>Status</th>
                  <th>Opened</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.map((caseRecord, index) => (
                  <tr key={caseRecord.id} onClick={() => onNavigate('case-detail', caseRecord.id)}>
                    <td className="font-semibold">{caseRecord.case_name}</td>
                    <td>{caseRecord.cm_number || '-'}</td>
                    <td>{caseRecord.lead_attorney || '-'}</td>
                    <td>
                      <span className="badge-warm-blue">
                        {caseRecord.phase?.replace(/-/g, ' ').toUpperCase() || '-'}
                      </span>
                    </td>
                    <td>
                      <span className="badge-warm-green">
                        {caseRecord.status?.replace(/-/g, ' ').toUpperCase() || '-'}
                      </span>
                    </td>
                    <td>{caseRecord.date_opened || '-'}</td>
                    <td className="text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigate('case-detail', caseRecord.id);
                        }}
                        className="text-sunflower-gold font-semibold hover:text-[#E6C200] transition"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mt-8">
          <div className="bg-background p-4 rounded-lg">
            <div className="text-3xl font-bold text-sunflower-gold">{cases.length}</div>
            <div className="text-sm text-muted-foreground">Total Cases</div>
          </div>
          <div className="bg-background p-4 rounded-lg">
            <div className="text-3xl font-bold text-sunflower-gold">{cases.filter(c => c.status === 'active').length}</div>
            <div className="text-sm text-muted-foreground">Active Cases</div>
          </div>
          <div className="bg-background p-4 rounded-lg">
            <div className="text-3xl font-bold text-sunflower-gold">{cases.filter(c => c.phase === 'discovery').length}</div>
            <div className="text-sm text-muted-foreground">In Discovery</div>
          </div>
          <div className="bg-background p-4 rounded-lg">
            <div className="text-3xl font-bold text-sunflower-gold">{cases.filter(c => c.phase === 'pending-mediation').length}</div>
            <div className="text-sm text-muted-foreground">Pending Mediation</div>
          </div>
        </div>
      </div>
    </div>
  );
}

