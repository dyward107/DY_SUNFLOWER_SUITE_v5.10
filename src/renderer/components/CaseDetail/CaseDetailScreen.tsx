import React, { useState, useEffect } from 'react';
import { Sun, ArrowLeft } from 'lucide-react';
import CaseOverview from './CaseOverview';
import PartiesContacts from './PartiesContacts';
import { CaseTasksTab } from '../moduleB/CaseTasksTab';
import { ProceduralTimelineTab } from '../moduleC/ProceduralTimelineTab';
import { DiscoveryTab } from '../moduleD/DiscoveryTab';
import { ChronologyTab } from '../moduleE/ChronologyTab';
import { MedicalTimelineTab } from '../moduleE/MedicalTimelineTab';
import { ResearchHubTab } from '../moduleG/ResearchHubTab';
import { DepositionPrepTab } from '../moduleH/DepositionPrepTab';

interface CaseDetailScreenProps {
  caseId: string;
  onBack: () => void;
}

const tabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'parties', label: 'Parties & Contacts' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'procedural', label: 'Procedural Timeline' },
  { id: 'discovery', label: 'Discovery' },
  { id: 'chronology', label: 'Chronology' },
  { id: 'medical', label: 'Medical' },
  { id: 'issues', label: 'Issues' },
  { id: 'deposition', label: 'Deposition Prep' },
];

const CaseDetailScreen: React.FC<CaseDetailScreenProps> = ({ caseId, onBack }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [caseData, setCaseData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCase();
  }, [caseId]);

  const loadCase = async () => {
    try {
      if (window.electronAPI) {
        const data = await window.electronAPI.cases.getById(caseId);
        setCaseData(data);
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to load case:', error);
      setLoading(false);
    }
  };

  const getPhaseBadgeStyle = (phase: string) => {
    const styles: Record<string, {bg: string, color: string, border: string}> = {
      Intake: { bg: 'rgba(76, 141, 202, 0.15)', color: '#2c5f8d', border: 'rgba(76, 141, 202, 0.3)' },
      Discovery: { bg: 'rgba(217, 164, 65, 0.15)', color: '#8b6914', border: 'rgba(217, 164, 65, 0.3)' },
      Litigation: { bg: 'rgba(217, 120, 65, 0.15)', color: '#8b4914', border: 'rgba(217, 120, 65, 0.3)' },
      Settlement: { bg: 'rgba(110, 160, 114, 0.15)', color: '#3d6b40', border: 'rgba(110, 160, 114, 0.3)' },
      Trial: { bg: 'rgba(200, 101, 93, 0.15)', color: '#8b3a35', border: 'rgba(200, 101, 93, 0.3)' },
      Appeal: { bg: 'rgba(156, 115, 200, 0.15)', color: '#5d3d8b', border: 'rgba(156, 115, 200, 0.3)' },
      Closed: { bg: '#F7F3E8', color: 'var(--text-brown)', border: '#E1DACF' },
    };
    return styles[phase] || { bg: '#F7F3E8', color: 'var(--text-brown)', border: '#E1DACF' };
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center" style={{ background: '#F7F3E8' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: '#E3A008' }}></div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="min-h-screen p-6" style={{ background: '#F7F3E8', fontFamily: 'var(--font-primary)' }}>
        <div className="max-w-7xl mx-auto">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 mb-6 transition-colors"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
            onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Back to Cases</span>
          </button>
          <div className="text-center py-12">
            <p style={{ color: '#7A6E63' }}>Case not found</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#F7F3E8', fontFamily: 'var(--font-primary)' }}>
      {/* Header */}
      <div style={{ background: '#FFFDF7', borderBottom: '1px solid #E1DACF' }}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={onBack}
              className="flex items-center space-x-2 transition-colors"
              style={{ color: '#7A6E63' }}
              onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
              onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back to Cases</span>
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <Sun className="h-10 w-10" style={{ color: '#E3A008' }} fill="#E3A008" />
            <div className="flex-1">
              <h1 className="text-3xl font-bold" style={{ color: 'var(--text-brown)' }}>{caseData.case_name}</h1>
              {caseData.case_number && (
                <p className="mt-1" style={{ color: '#7A6E63' }}>Case Number: {caseData.case_number}</p>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <span
                className="px-4 py-2 rounded-full text-sm font-semibold"
                style={{
                  background: getPhaseBadgeStyle(caseData.phase).bg,
                  color: getPhaseBadgeStyle(caseData.phase).color,
                  border: `1px solid ${getPhaseBadgeStyle(caseData.phase).border}`
                }}
              >
                {caseData.phase}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: '#FFFDF7', borderBottom: '1px solid #E1DACF' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap"
                style={{
                  color: activeTab === tab.id ? '#E3A008' : '#7A6E63',
                  borderBottom: activeTab === tab.id ? '2px solid #E3A008' : 'none'
                }}
                onMouseOver={(e) => activeTab !== tab.id && (e.currentTarget.style.color = 'var(--text-brown)')}
                onMouseOut={(e) => activeTab !== tab.id && (e.currentTarget.style.color = '#7A6E63')}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {activeTab === 'overview' && (
          <CaseOverview caseData={caseData} onUpdate={loadCase} />
        )}
        {activeTab === 'parties' && (
          <PartiesContacts caseId={caseId} />
        )}
        {activeTab === 'tasks' && (
          <CaseTasksTab caseId={caseId} caseName={caseData.case_name} />
        )}
        {activeTab === 'calendar' && (
          <div className="rounded-lg p-6" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
          }}>
            <p style={{ color: '#7A6E63' }}>Calendar tab - Use global calendar view or Procedural Timeline tab</p>
          </div>
        )}
        {activeTab === 'procedural' && (
          <ProceduralTimelineTab caseId={caseId} caseData={caseData} />
        )}
        {activeTab === 'discovery' && (
          <DiscoveryTab caseId={caseId} caseName={caseData.case_name} />
        )}
        {activeTab === 'chronology' && (
          <ChronologyTab caseId={caseId} caseName={caseData.case_name} />
        )}
        {activeTab === 'medical' && (
          <MedicalTimelineTab caseId={caseId} caseName={caseData.case_name} />
        )}
        {activeTab === 'issues' && (
          <ResearchHubTab caseId={caseId} caseName={caseData.case_name} />
        )}
        {activeTab === 'deposition' && (
          <DepositionPrepTab caseId={caseId} caseName={caseData.case_name} />
        )}
      </div>
    </div>
  );
};

export default CaseDetailScreen;

