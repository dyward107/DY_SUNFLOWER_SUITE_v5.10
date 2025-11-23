import React, { useState, useEffect } from 'react';
import { Plus, Upload, Download, FileText, Image, File, FileEdit } from 'lucide-react';
import { DiscoveryDocument, SubpoenaTarget } from '../../types/Discovery';
import { DocumentUploadModal } from './DocumentUploadModal';
import { DocumentDetailModal } from './DocumentDetailModal';
import { AddSubpoenaTargetModal } from './AddSubpoenaTargetModal';
import { SubpoenaTargetDetailModal } from './SubpoenaTargetDetailModal';
import { DocumentAnnotationViewer } from './DocumentAnnotationViewer';

interface DiscoveryTabProps {
  caseId: string;
  caseName: string;
}

type DocumentSortColumn = 'title' | 'received_date' | 'review_status' | 'bates_range' | null;
type SortDirection = 'asc' | 'desc';

const DOCUMENT_TYPES = [
  'Complaint', 'Answer', 'Discovery Request', 'Discovery Response',
  'Medical Records', 'Police Report', 'Witness Statement', 'Expert Report',
  'Scene Photos', 'Correspondence', 'Other'
];

const PRODUCED_BY_OPTIONS = ['Our Side', 'Plaintiff', 'Defendant', 'Third Party'];

const REVIEW_STATUSES = ['Pending', 'Reviewed', 'Key', 'For Follow-up'];

export function DiscoveryTab({ caseId, caseName }: DiscoveryTabProps) {
  const [documents, setDocuments] = useState<DiscoveryDocument[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<DiscoveryDocument[]>([]);
  const [subpoenaTargets, setSubpoenaTargets] = useState<SubpoenaTarget[]>([]);
  const [filteredSubpoenaTargets, setFilteredSubpoenaTargets] = useState<SubpoenaTarget[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Document filters
  const [docFilters, setDocFilters] = useState({
    documentType: '',
    reviewStatus: '',
    producedBy: '',
    searchTerm: ''
  });
  const [docSortColumn, setDocSortColumn] = useState<DocumentSortColumn>(null);
  const [docSortDirection, setDocSortDirection] = useState<SortDirection>('desc');
  
  // Subpoena filters
  const [subpFilters, setSubpFilters] = useState({
    status: '',
    followUpNeeded: false
  });

  // Modals
  const [showDocumentUploadModal, setShowDocumentUploadModal] = useState(false);
  const [showAddSubpoenaModal, setShowAddSubpoenaModal] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [selectedSubpoenaId, setSelectedSubpoenaId] = useState<string | null>(null);
  const [showDocumentEditModal, setShowDocumentEditModal] = useState(false);
  const [showAnnotationViewer, setShowAnnotationViewer] = useState(false);
  const [documentForAnnotation, setDocumentForAnnotation] = useState<DiscoveryDocument | null>(null);

  useEffect(() => {
    loadData();
  }, [caseId]);

  useEffect(() => {
    applyDocumentFilters();
    applyDocumentSorting();
  }, [documents, docFilters, docSortColumn, docSortDirection]);

  useEffect(() => {
    applySubpoenaFilters();
  }, [subpoenaTargets, subpFilters]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [docsData, subpData] = await Promise.all([
          window.electronAPI.discoveryDocuments.getByCase(caseId),
          window.electronAPI.subpoenaTargets.getByCase(caseId)
        ]);
        setDocuments(docsData || []);
        setSubpoenaTargets(subpData || []);
      }
    } catch (error) {
      console.error('Error loading discovery data:', error);
    } finally {
      setLoading(false);
    }
  }

  function applyDocumentFilters() {
    let filtered = [...documents];

    if (docFilters.documentType) {
      filtered = filtered.filter(d => d.document_type === docFilters.documentType);
    }

    if (docFilters.reviewStatus) {
      filtered = filtered.filter(d => d.review_status === docFilters.reviewStatus);
    }

    if (docFilters.producedBy) {
      filtered = filtered.filter(d => d.produced_by === docFilters.producedBy);
    }

    if (docFilters.searchTerm) {
      const search = docFilters.searchTerm.toLowerCase();
      filtered = filtered.filter(d => 
        d.document_title.toLowerCase().includes(search) ||
        (d.bates_range && d.bates_range.toLowerCase().includes(search))
      );
    }

    setFilteredDocuments(filtered);
  }

  function applyDocumentSorting() {
    if (!docSortColumn) {
      return;
    }

    const sorted = [...filteredDocuments].sort((a, b) => {
      let comparison = 0;

      switch (docSortColumn) {
        case 'title':
          comparison = (a.document_title || '').localeCompare(b.document_title || '');
          break;
        case 'received_date':
          const dateA = a.received_date ? new Date(a.received_date).getTime() : 0;
          const dateB = b.received_date ? new Date(b.received_date).getTime() : 0;
          comparison = dateA - dateB;
          break;
        case 'review_status':
          comparison = a.review_status.localeCompare(b.review_status);
          break;
        case 'bates_range':
          comparison = (a.bates_range || '').localeCompare(b.bates_range || '');
          break;
        default:
          return 0;
      }

      return docSortDirection === 'asc' ? comparison : -comparison;
    });

    setFilteredDocuments(sorted);
  }

  function handleDocumentSort(column: DocumentSortColumn) {
    if (docSortColumn === column) {
      setDocSortDirection(docSortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setDocSortColumn(column);
      setDocSortDirection('asc');
    }
  }

  function applySubpoenaFilters() {
    let filtered = [...subpoenaTargets];

    if (subpFilters.status) {
      filtered = filtered.filter(s => s.subpoena_status === subpFilters.status);
    }

    if (subpFilters.followUpNeeded) {
      const followUpNeeded = typeof filtered[0]?.follow_up_needed === 'boolean'
        ? (s: SubpoenaTarget) => s.follow_up_needed === true
        : (s: SubpoenaTarget) => s.follow_up_needed === 1;
      filtered = filtered.filter(followUpNeeded);
    }

    setFilteredSubpoenaTargets(filtered);
  }

  async function handleExportDocumentList() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.discoveryDocuments.exportCSV(caseId);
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
      console.error('Error exporting document list:', error);
      alert('Failed to export document list');
    }
  }

  async function handleExportSubpoenaList() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.subpoenaTargets.exportCSV(caseId);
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
      console.error('Error exporting subpoena list:', error);
      alert('Failed to export subpoena list');
    }
  }

  async function handleImportCSV(file: File) {
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      
      const csvData: any[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
        const row: any = {};
        headers.forEach((header, idx) => {
          row[header.toLowerCase().replace(/\s+/g, '_')] = values[idx] || '';
        });
        csvData.push(row);
      }

      if (window.electronAPI) {
        const result = await window.electronAPI.discoveryDocuments.importCSV(caseId, csvData);
        if (result && result.success) {
          alert(`Imported ${result.imported} documents`);
          await loadData();
        }
      }
    } catch (error) {
      console.error('Error importing CSV:', error);
      alert('Failed to import CSV');
    }
  }

  function getDocumentTypeColor(type: string): string {
    const colors: Record<string, string> = {
      'Complaint': 'bg-red-600',
      'Answer': 'bg-orange-600',
      'Discovery Request': 'bg-blue-600',
      'Discovery Response': 'bg-green-600',
      'Medical Records': 'bg-green-700',
      'Police Report': 'bg-card',
      'Witness Statement': 'bg-purple-600',
      'Expert Report': 'bg-yellow-600',
      'Scene Photos': 'bg-pink-600',
      'Correspondence': 'bg-teal-600',
      'Other': 'bg-card0'
    };
    return colors[type] || 'bg-card0';
  }

  function getReviewStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'Pending': 'bg-yellow-600',
      'Reviewed': 'bg-card',
      'Key': 'bg-blue-600',
      'For Follow-up': 'bg-red-600'
    };
    return colors[status] || 'bg-card';
  }

  function getSubpoenaStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'Not Yet Served': 'bg-card',
      'Served': 'bg-yellow-600',
      'Compliance Pending': 'bg-orange-600',
      'Complied': 'bg-green-600',
      'Objected': 'bg-red-600',
      'Compel Pending': 'bg-purple-600',
      'Compelled': 'bg-green-700',
      'Other': 'bg-blue-600'
    };
    return colors[status] || 'bg-card';
  }

  function getFileIcon(fileType: string | null | undefined) {
    if (!fileType) return <File className="h-5 w-5" />;
    
    const type = fileType.toLowerCase();
    if (type === 'pdf') return <FileText className="h-5 w-5" />;
    if (['jpg', 'jpeg', 'png', 'tiff', 'gif'].includes(type)) return <Image className="h-5 w-5" />;
    if (['doc', 'docx'].includes(type)) return <FileText className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
        <p className="mt-4" style={{ color: 'var(--text-brown)' }}>Loading discovery...</p>
      </div>
    );
  }

  return (
    <div className="p-8" style={{ fontFamily: 'var(--font-primary)' }}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold" style={{ color: '#E3A008' }}>{caseName}</h2>
        <div className="flex gap-3">
          <button
            onClick={handleExportDocumentList}
            className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
            style={{
              background: '#F7F3E8',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
          >
            <Download className="h-5 w-5" />
            Export Document List
          </button>
          <label className="px-4 py-2 rounded transition flex items-center gap-2 cursor-pointer text-sm font-medium" style={{
            background: '#F7F3E8',
            color: 'var(--text-brown)',
            border: '1px solid #E1DACF'
          }}
          onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
          onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}>
            <Upload className="h-5 w-5" />
            Import from CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleImportCSV(file);
                }
              }}
            />
          </label>
          <button
            onClick={() => setShowAddSubpoenaModal(true)}
            className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
            style={{
              background: 'rgba(156, 115, 200, 0.15)',
              color: '#5d3d8b',
              border: '1px solid rgba(156, 115, 200, 0.3)'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(156, 115, 200, 0.25)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'rgba(156, 115, 200, 0.15)'}
          >
            <Plus className="h-5 w-5" />
            Add Subpoena Target
          </button>
          <button
            onClick={() => setShowDocumentUploadModal(true)}
            className="px-4 py-2 rounded font-semibold transition flex items-center gap-2 text-sm"
            style={{
              background: '#E3A008',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
            onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
          >
            <Plus className="h-5 w-5" />
            Upload Document
          </button>
        </div>
      </div>

      {/* PART 1: DOCUMENT LIST */}
      <div className="mb-12">
        <h3 className="text-xl font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Discovery Documents</h3>

        {/* Document Filters */}
        <div className="p-4 rounded-lg grid grid-cols-4 gap-4 mb-4" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
        }}>
          <select
            value={docFilters.documentType}
            onChange={(e) => setDocFilters(prev => ({ ...prev, documentType: e.target.value }))}
            className="px-3 py-2 rounded focus:outline-none transition"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)',
              fontSize: '0.9375rem'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          >
            <option value="">All Document Types</option>
            {DOCUMENT_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          <select
            value={docFilters.reviewStatus}
            onChange={(e) => setDocFilters(prev => ({ ...prev, reviewStatus: e.target.value }))}
            className="px-3 py-2 rounded focus:outline-none transition"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)',
              fontSize: '0.9375rem'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          >
            <option value="">All Review Statuses</option>
            {REVIEW_STATUSES.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select
            value={docFilters.producedBy}
            onChange={(e) => setDocFilters(prev => ({ ...prev, producedBy: e.target.value }))}
            className="px-3 py-2 rounded focus:outline-none transition"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)',
              fontSize: '0.9375rem'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          >
            <option value="">All Produced By</option>
            {PRODUCED_BY_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>

          <input
            type="text"
            value={docFilters.searchTerm}
            onChange={(e) => setDocFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
            placeholder="Search by title or Bates range..."
            className="px-3 py-2 rounded focus:outline-none transition"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)',
              fontSize: '0.9375rem'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          />
        </div>

        {/* Document Table */}
        <div className="table-warm">
          {filteredDocuments.length === 0 ? (
            <div className="p-8 text-center" style={{ color: '#7A6E63' }}>
              {documents.length === 0 
                ? 'No documents yet. Click "Upload Document" to get started.'
                : 'No documents match your filters.'}
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th 
                    className="cursor-pointer transition"
                    onClick={() => handleDocumentSort('title')}
                  >
                    Document Title
                  </th>
                  <th>Type</th>
                  <th 
                    className="cursor-pointer transition"
                    onClick={() => handleDocumentSort('bates_range')}
                  >
                    Bates Range
                  </th>
                  <th>Produced By</th>
                  <th>Page Count</th>
                  <th 
                    className="cursor-pointer transition"
                    onClick={() => handleDocumentSort('received_date')}
                  >
                    Received Date
                  </th>
                  <th 
                    className="cursor-pointer transition"
                    onClick={() => handleDocumentSort('review_status')}
                  >
                    Review Status
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocuments.map((doc) => (
                  <tr 
                    key={doc.id} 
                    onClick={() => setSelectedDocumentId(doc.id)}
                  >
                    <td>
                      <div className="flex items-center gap-2">
                        <div style={{ color: '#E3A008' }}>{getFileIcon(doc.file_type)}</div>
                        <span className="font-semibold">{doc.document_title}</span>
                      </div>
                    </td>
                    <td>
                      <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
                        background: 'rgba(76, 141, 202, 0.15)',
                        color: '#2c5f8d',
                        border: '1px solid rgba(76, 141, 202, 0.3)'
                      }}>
                        {doc.document_type}
                      </span>
                    </td>
                    <td className="font-mono">{doc.bates_range || '-'}</td>
                    <td>{doc.produced_by}</td>
                    <td>{doc.page_count || '-'}</td>
                    <td>{doc.received_date || '-'}</td>
                    <td>
                      <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
                        background: doc.review_status === 'Pending' ? 'rgba(217, 164, 65, 0.15)' :
                                   doc.review_status === 'Reviewed' ? 'rgba(110, 160, 114, 0.15)' :
                                   doc.review_status === 'Key' ? 'rgba(76, 141, 202, 0.15)' :
                                   'rgba(200, 101, 93, 0.15)',
                        color: doc.review_status === 'Pending' ? '#8b6914' :
                               doc.review_status === 'Reviewed' ? '#3d6b40' :
                               doc.review_status === 'Key' ? '#2c5f8d' :
                               '#8b3a35',
                        border: doc.review_status === 'Pending' ? '1px solid rgba(217, 164, 65, 0.3)' :
                                doc.review_status === 'Reviewed' ? '1px solid rgba(110, 160, 114, 0.3)' :
                                doc.review_status === 'Key' ? '1px solid rgba(76, 141, 202, 0.3)' :
                                '1px solid rgba(200, 101, 93, 0.3)'
                      }}>
                        {doc.review_status}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDocumentId(doc.id);
                          }}
                          className="font-semibold transition text-sm"
                          style={{ color: '#E3A008' }}
                          onMouseOver={(e) => e.currentTarget.style.color = '#D99307'}
                          onMouseOut={(e) => e.currentTarget.style.color = '#E3A008'}
                        >
                          View
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDocumentForAnnotation(doc);
                            setShowAnnotationViewer(true);
                          }}
                          className="font-semibold transition text-sm flex items-center gap-1"
                          style={{ color: '#76aecf' }}
                          onMouseOver={(e) => e.currentTarget.style.color = '#5d8eb0'}
                          onMouseOut={(e) => e.currentTarget.style.color = '#76aecf'}
                          title="Annotate & Review"
                        >
                          <FileEdit className="h-3.5 w-3.5" />
                          Review
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* PART 2: SUBPOENA TRACKING */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Non-Party Subpoena & Compel Tracking</h3>
          <button
            onClick={handleExportSubpoenaList}
            className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
            style={{
              background: '#F7F3E8',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
          >
            <Download className="h-5 w-5" />
            Export Subpoena List
          </button>
        </div>

        {/* Subpoena Filters */}
        <div className="p-4 rounded-lg grid grid-cols-2 gap-4 mb-4" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
        }}>
          <select
            value={subpFilters.status}
            onChange={(e) => setSubpFilters(prev => ({ ...prev, status: e.target.value }))}
            className="px-3 py-2 rounded focus:outline-none transition"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)',
              fontSize: '0.9375rem'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          >
            <option value="">All Statuses</option>
            <option value="Not Yet Served">Not Yet Served</option>
            <option value="Served">Served</option>
            <option value="Compliance Pending">Compliance Pending</option>
            <option value="Complied">Complied</option>
            <option value="Objected">Objected</option>
            <option value="Compel Pending">Compel Pending</option>
            <option value="Compelled">Compelled</option>
            <option value="Other">Other</option>
          </select>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={subpFilters.followUpNeeded}
              onChange={(e) => setSubpFilters(prev => ({ ...prev, followUpNeeded: e.target.checked }))}
              className="w-4 h-4 text-sunflower-gold bg-background border-border rounded focus:ring-[#FFD700]"
            />
            <span style={{ color: 'var(--text-brown)' }}>Follow-up Needed Only</span>
          </label>
        </div>

        {/* Subpoena Table */}
        <div className="table-warm">
          {filteredSubpoenaTargets.length === 0 ? (
            <div className="p-8 text-center" style={{ color: '#7A6E63' }}>
              {subpoenaTargets.length === 0 
                ? 'No subpoena targets yet. Click "Add Subpoena Target" to get started.'
                : 'No subpoena targets match your filters.'}
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th>Non-Party Name</th>
                  <th>Entity Type</th>
                  <th>Subpoena Status</th>
                  <th>Date Served</th>
                  <th>Compliance Deadline</th>
                  <th>Response Received?</th>
                  <th>Follow-up Needed?</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubpoenaTargets.map((subp) => {
                  const followUpNeeded = typeof subp.follow_up_needed === 'boolean'
                    ? subp.follow_up_needed
                    : subp.follow_up_needed === 1;
                  const responseReceived = typeof subp.response_received === 'boolean'
                    ? subp.response_received
                    : subp.response_received === 1;

                  return (
                    <tr 
                      key={subp.id} 
                      onClick={() => setSelectedSubpoenaId(subp.id)}
                    >
                      <td className="font-semibold">{subp.non_party_name}</td>
                      <td>{subp.entity_type}</td>
                      <td>
                        <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
                          background: subp.subpoena_status === 'Not Yet Served' ? 'rgba(200, 101, 93, 0.15)' :
                                     subp.subpoena_status === 'Served' ? 'rgba(217, 164, 65, 0.15)' :
                                     subp.subpoena_status === 'Compliance Pending' ? 'rgba(217, 120, 65, 0.15)' :
                                     subp.subpoena_status === 'Complied' ? 'rgba(110, 160, 114, 0.15)' :
                                     subp.subpoena_status === 'Objected' ? 'rgba(200, 101, 93, 0.15)' :
                                     subp.subpoena_status === 'Compel Pending' ? 'rgba(156, 115, 200, 0.15)' :
                                     subp.subpoena_status === 'Compelled' ? 'rgba(110, 160, 114, 0.15)' :
                                     'rgba(76, 141, 202, 0.15)',
                          color: subp.subpoena_status === 'Not Yet Served' ? '#8b3a35' :
                                 subp.subpoena_status === 'Served' ? '#8b6914' :
                                 subp.subpoena_status === 'Compliance Pending' ? '#8b4914' :
                                 subp.subpoena_status === 'Complied' ? '#3d6b40' :
                                 subp.subpoena_status === 'Objected' ? '#8b3a35' :
                                 subp.subpoena_status === 'Compel Pending' ? '#5d3d8b' :
                                 subp.subpoena_status === 'Compelled' ? '#3d6b40' :
                                 '#2c5f8d',
                          border: subp.subpoena_status === 'Not Yet Served' ? '1px solid rgba(200, 101, 93, 0.3)' :
                                  subp.subpoena_status === 'Served' ? '1px solid rgba(217, 164, 65, 0.3)' :
                                  subp.subpoena_status === 'Compliance Pending' ? '1px solid rgba(217, 120, 65, 0.3)' :
                                  subp.subpoena_status === 'Complied' ? '1px solid rgba(110, 160, 114, 0.3)' :
                                  subp.subpoena_status === 'Objected' ? '1px solid rgba(200, 101, 93, 0.3)' :
                                  subp.subpoena_status === 'Compel Pending' ? '1px solid rgba(156, 115, 200, 0.3)' :
                                  subp.subpoena_status === 'Compelled' ? '1px solid rgba(110, 160, 114, 0.3)' :
                                  '1px solid rgba(76, 141, 202, 0.3)'
                        }}>
                          {subp.subpoena_status}
                        </span>
                      </td>
                      <td>{subp.date_served || '-'}</td>
                      <td>{subp.compliance_deadline || '-'}</td>
                      <td>{responseReceived ? 'Yes' : 'No'}</td>
                      <td>
                        {followUpNeeded ? (
                          <span className="flex items-center gap-1" style={{ color: '#C8655D' }}>
                            🚩 Yes
                          </span>
                        ) : (
                          <span style={{ color: '#7A6E63' }}>No</span>
                        )}
                      </td>
                      <td>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSubpoenaId(subp.id);
                          }}
                          className="font-semibold transition"
                          style={{ color: '#E3A008' }}
                          onMouseOver={(e) => e.currentTarget.style.color = '#D99307'}
                          onMouseOut={(e) => e.currentTarget.style.color = '#E3A008'}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modals */}
      {showDocumentUploadModal && (
        <DocumentUploadModal
          isOpen={showDocumentUploadModal}
          onClose={() => setShowDocumentUploadModal(false)}
          onUpload={async (documentData, filePath) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.discoveryDocuments.upload(caseId, documentData, filePath);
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

      {selectedDocumentId && (
        <DocumentDetailModal
          docId={selectedDocumentId}
          isOpen={!!selectedDocumentId}
          onClose={() => {
            setSelectedDocumentId(null);
            loadData();
          }}
          onUpdate={() => loadData()}
          onEdit={() => {
            setShowDocumentEditModal(true);
          }}
        />
      )}

      {showAddSubpoenaModal && (
        <AddSubpoenaTargetModal
          isOpen={showAddSubpoenaModal}
          onClose={() => setShowAddSubpoenaModal(false)}
          onSave={async (subpoenaData) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.subpoenaTargets.create(caseId, subpoenaData);
              await loadData();
              return result;
            }
            throw new Error('Electron API not available');
          }}
          caseId={caseId}
          documents={documents}
        />
      )}

      {selectedSubpoenaId && (
        <SubpoenaTargetDetailModal
          subpId={selectedSubpoenaId}
          isOpen={!!selectedSubpoenaId}
          onClose={() => {
            setSelectedSubpoenaId(null);
            loadData();
          }}
          onUpdate={() => loadData()}
          caseId={caseId}
        />
      )}

      {showAnnotationViewer && documentForAnnotation && (
        <DocumentAnnotationViewer
          document={documentForAnnotation}
          isOpen={showAnnotationViewer}
          onClose={() => {
            setShowAnnotationViewer(false);
            setDocumentForAnnotation(null);
            loadData();
          }}
          onSave={() => loadData()}
        />
      )}
    </div>
  );
}

