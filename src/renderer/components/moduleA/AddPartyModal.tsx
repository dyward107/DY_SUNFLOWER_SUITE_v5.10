import React, { useState } from 'react';
import { CaseParty } from '../../types/ModuleA';

interface AddPartyModalProps {
  onAdd: (party: CaseParty) => void;
  onClose: () => void;
}

export function AddPartyModal({ onAdd, onClose }: AddPartyModalProps) {
  const [formData, setFormData] = useState({
    party_type: 'defendant' as 'plaintiff' | 'defendant',
    party_name: '',
    is_corporate: false,
    is_insured: false,
    is_presuit: false,
    monitor_for_service: false,
    service_date: '',
    answer_filed_date: '',
    notes: ''
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.party_name.trim()) {
      alert('Party name is required');
      return;
    }

    onAdd({
      id: `party-${Date.now()}`,
      case_id: '',
      party_type: formData.party_type,
      party_name: formData.party_name,
      is_corporate: formData.is_corporate ? 1 : 0,
      is_insured: formData.is_insured ? 1 : 0,
      is_presuit: formData.is_presuit ? 1 : 0,
      monitor_for_service: formData.monitor_for_service ? 1 : 0,
      service_date: formData.service_date || undefined,
      answer_filed_date: formData.answer_filed_date || undefined,
      notes: formData.notes || undefined,
      created_at: new Date().toISOString()
    });
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="rounded-lg p-8 max-w-md w-full" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--text-brown)' }}>Add Party</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Party Type</label>
            <select
              value={formData.party_type}
              onChange={(e) => setFormData(prev => ({ ...prev, party_type: e.target.value as 'plaintiff' | 'defendant' }))}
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
              <option value="plaintiff">Plaintiff</option>
              <option value="defendant">Defendant</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Party Name *</label>
            <input
              type="text"
              value={formData.party_name}
              onChange={(e) => setFormData(prev => ({ ...prev, party_name: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{ 
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              required
            />
          </div>

          <label className="flex items-center cursor-pointer hover:opacity-80 transition">
            <input
              type="checkbox"
              checked={formData.is_corporate}
              onChange={(e) => setFormData(prev => ({ ...prev, is_corporate: e.target.checked }))}
              className="mr-3 w-4 h-4"
              style={{ accentColor: '#E3A008' }}
            />
            <span style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>Corporate Entity</span>
          </label>

          <label className="flex items-center cursor-pointer hover:opacity-80 transition">
            <input
              type="checkbox"
              checked={formData.is_insured}
              onChange={(e) => setFormData(prev => ({ ...prev, is_insured: e.target.checked }))}
              className="mr-3 w-4 h-4"
              style={{ accentColor: '#E3A008' }}
            />
            <span style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>Insured</span>
          </label>

          {formData.party_type === 'defendant' && (
            <>
              <label className="flex items-center cursor-pointer hover:opacity-80 transition">
                <input
                  type="checkbox"
                  checked={formData.monitor_for_service}
                  onChange={(e) => setFormData(prev => ({ ...prev, monitor_for_service: e.target.checked }))}
                  className="mr-3 w-4 h-4"
                  style={{ accentColor: '#E3A008' }}
                />
                <span style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>Monitor for Service</span>
              </label>

              {formData.monitor_for_service === false && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Service Date</label>
                    <input
                      type="date"
                      value={formData.service_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, service_date: e.target.value }))}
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

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Answer Filed Date</label>
                    <input
                      type="date"
                      value={formData.answer_filed_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, answer_filed_date: e.target.value }))}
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
                </div>
              )}
            </>
          )}

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{ 
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              rows={3}
            />
          </div>

          <div className="flex gap-3 justify-end mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded font-medium transition"
              style={{
                background: '#F7F3E8',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
              onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded font-medium transition"
              style={{
                background: '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
              onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
            >
              Add Party
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

