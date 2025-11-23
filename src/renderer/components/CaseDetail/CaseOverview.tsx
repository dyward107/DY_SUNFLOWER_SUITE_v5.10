import React, { useState, useEffect } from 'react';
import { Edit, Save, X } from 'lucide-react';

interface CaseOverviewProps {
  caseData: any;
  onUpdate: () => void;
}

const CaseOverview: React.FC<CaseOverviewProps> = ({ caseData, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(caseData);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormData(caseData);
  }, [caseData]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (window.electronAPI) {
        await window.electronAPI.cases.update(caseData.id, formData);
        setIsEditing(false);
        onUpdate();
      }
    } catch (error) {
      console.error('Failed to update case:', error);
      alert('Failed to update case. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(caseData);
    setIsEditing(false);
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const jurisdictions = [
    'Superior Court GA',
    'State Court GA',
    'Federal Court',
    'Magistrate',
    'Other',
  ];
  const phases = ['Intake', 'Discovery', 'Litigation', 'Settlement', 'Trial', 'Appeal', 'Closed'];
  const statuses = ['Open', 'Closed', 'Pending'];

  // Load task stats
  const [taskStats, setTaskStats] = useState({
    total: 0,
    dueToday: 0,
    overdue: 0,
    completed: 0,
  });

  useEffect(() => {
    loadTaskStats();
  }, [caseData.id]);

  const loadTaskStats = async () => {
    try {
      if (window.electronAPI) {
        const today = new Date().toISOString().split('T')[0];
        const total = await window.electronAPI.db.query(
          'SELECT COUNT(*) as count FROM tasks WHERE case_id = ?',
          [caseData.id]
        );
        const dueToday = await window.electronAPI.db.query(
          "SELECT COUNT(*) as count FROM tasks WHERE case_id = ? AND due_date = ? AND status != 'Complete'",
          [caseData.id, today]
        );
        const overdue = await window.electronAPI.db.query(
          "SELECT COUNT(*) as count FROM tasks WHERE case_id = ? AND due_date < ? AND status != 'Complete'",
          [caseData.id, today]
        );
        const completed = await window.electronAPI.db.query(
          "SELECT COUNT(*) as count FROM tasks WHERE case_id = ? AND status = 'Complete'",
          [caseData.id]
        );

        setTaskStats({
          total: Number(total[0]?.count || 0),
          dueToday: Number(dueToday[0]?.count || 0),
          overdue: Number(overdue[0]?.count || 0),
          completed: Number(completed[0]?.count || 0),
        });
      }
    } catch (error) {
      console.error('Failed to load task stats:', error);
    }
  };

  const renderField = (
    label: string,
    field: string,
    value: any,
    type: 'text' | 'textarea' | 'select' | 'date' = 'text',
    options?: string[]
  ) => {
    if (isEditing) {
      if (type === 'textarea') {
        return (
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>{label}</label>
            <textarea
              value={value || ''}
              onChange={(e) => handleChange(field, e.target.value)}
              rows={4}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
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
        );
      } else if (type === 'select' && options) {
        return (
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>{label}</label>
            <select
              value={value || ''}
              onChange={(e) => handleChange(field, e.target.value)}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            >
              <option value="">Select {label}</option>
              {options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      } else if (type === 'date') {
        return (
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>{label}</label>
            <input
              type="date"
              value={value ? new Date(value).toISOString().split('T')[0] : ''}
              onChange={(e) => handleChange(field, e.target.value)}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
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
        );
      } else {
        return (
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>{label}</label>
            <input
              type="text"
              value={value || ''}
              onChange={(e) => handleChange(field, e.target.value)}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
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
        );
      }
    } else {
      return (
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: '#7A6E63' }}>{label}</label>
          <p style={{ color: 'var(--text-brown)' }}>{value || '-'}</p>
        </div>
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Metadata Section */}
      <div className="rounded-lg p-6" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Case Information</h2>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-2 px-4 py-2 rounded font-medium transition"
              style={{
                background: '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
              onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
            >
              <Edit className="h-4 w-4" />
              <span>Edit Case</span>
            </button>
          ) : (
            <div className="flex space-x-2">
              <button
                onClick={handleCancel}
                className="flex items-center space-x-2 px-4 py-2 rounded font-medium transition"
                style={{
                  background: '#F7F3E8',
                  color: 'var(--text-brown)',
                  border: '1px solid #E1DACF'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
                onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center space-x-2 px-4 py-2 rounded font-medium transition"
                style={{
                  background: saving ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                  color: 'var(--text-brown)',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  border: saving ? '1px solid rgba(181, 127, 0, 0.3)' : '1px solid #B57F00',
                  opacity: saving ? 0.5 : 1
                }}
                onMouseOver={(e) => !saving && (e.currentTarget.style.background = '#D99307')}
                onMouseOut={(e) => !saving && (e.currentTarget.style.background = '#E3A008')}
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {renderField('Case Name', 'case_name', formData.case_name)}
          {renderField('Case Number', 'case_number', formData.case_number)}
          {renderField('Jurisdiction', 'jurisdiction', formData.jurisdiction, 'select', jurisdictions)}
          {renderField('Phase', 'phase', formData.phase, 'select', phases)}
          {renderField('Status', 'status', formData.status, 'select', statuses)}
          {renderField('Date Opened', 'date_opened', formData.date_opened, 'date')}
          {renderField('Date Closed', 'date_closed', formData.date_closed, 'date')}
          {renderField('Lead Attorney', 'lead_attorney', formData.lead_attorney)}
          {renderField('Description', 'description', formData.description, 'textarea')}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="rounded-lg p-6" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
        fontFamily: 'var(--font-primary)'
      }}>
        <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Quick Stats</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-lg p-4" style={{ background: '#F7F3E8', border: '1px solid #E1DACF' }}>
            <p className="text-sm mb-1" style={{ color: '#7A6E63' }}>Total Tasks</p>
            <p className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>{taskStats.total}</p>
          </div>
          <div className="rounded-lg p-4" style={{ background: '#F7F3E8', border: '1px solid #E1DACF' }}>
            <p className="text-sm mb-1" style={{ color: '#7A6E63' }}>Due Today</p>
            <p className="text-2xl font-bold" style={{ color: '#D9A441' }}>{taskStats.dueToday}</p>
          </div>
          <div className="rounded-lg p-4" style={{ background: '#F7F3E8', border: '1px solid #E1DACF' }}>
            <p className="text-sm mb-1" style={{ color: '#7A6E63' }}>Overdue</p>
            <p className="text-2xl font-bold" style={{ color: '#C8655D' }}>{taskStats.overdue}</p>
          </div>
          <div className="rounded-lg p-4" style={{ background: '#F7F3E8', border: '1px solid #E1DACF' }}>
            <p className="text-sm mb-1" style={{ color: '#7A6E63' }}>Completed</p>
            <p className="text-2xl font-bold" style={{ color: '#6EA072' }}>{taskStats.completed}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaseOverview;

