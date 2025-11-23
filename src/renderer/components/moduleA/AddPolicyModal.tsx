import React, { useState } from 'react';
import { CasePolicy } from '../../types/ModuleA';

interface AddPolicyModalProps {
  onAdd: (policy: CasePolicy) => void;
  onClose: () => void;
}

export function AddPolicyModal({ onAdd, onClose }: AddPolicyModalProps) {
  const [formData, setFormData] = useState({
    policy_type: 'Primary' as 'Primary' | 'UM/UIM' | 'Excess',
    carrier_name: '',
    policy_number: '',
    policy_limits: '',
    we_are_retained_by: false,
    umuim_type: '' as '' | 'Add-on' | 'Set-off',
    notes: ''
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.carrier_name.trim()) {
      alert('Carrier name is required');
      return;
    }

    onAdd({
      id: `policy-${Date.now()}`,
      case_id: '',
      policy_type: formData.policy_type,
      carrier_name: formData.carrier_name,
      policy_number: formData.policy_number || undefined,
      policy_limits: formData.policy_limits || undefined,
      we_are_retained_by: formData.we_are_retained_by ? 1 : 0,
      umuim_type: formData.umuim_type || undefined,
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
        <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--text-brown)' }}>Add Insurance Policy</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Policy Type *</label>
            <select
              value={formData.policy_type}
              onChange={(e) => setFormData(prev => ({ ...prev, policy_type: e.target.value as 'Primary' | 'UM/UIM' | 'Excess' }))}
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
            >
              <option value="Primary">Primary</option>
              <option value="UM/UIM">UM/UIM</option>
              <option value="Excess">Excess</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Carrier Name *</label>
            <input
              type="text"
              value={formData.carrier_name}
              onChange={(e) => setFormData(prev => ({ ...prev, carrier_name: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{ 
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="e.g., State Farm"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Policy Number</label>
            <input
              type="text"
              value={formData.policy_number}
              onChange={(e) => setFormData(prev => ({ ...prev, policy_number: e.target.value }))}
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
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Policy Limits</label>
            <input
              type="text"
              value={formData.policy_limits}
              onChange={(e) => setFormData(prev => ({ ...prev, policy_limits: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{ 
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="e.g., $100,000/$300,000"
            />
          </div>

          <label className="flex items-center cursor-pointer hover:opacity-80 transition">
            <input
              type="checkbox"
              checked={formData.we_are_retained_by}
              onChange={(e) => setFormData(prev => ({ ...prev, we_are_retained_by: e.target.checked }))}
              className="mr-3 w-4 h-4"
              style={{ accentColor: '#E3A008' }}
            />
            <span style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>We Are Retained By This Carrier</span>
          </label>

          {formData.policy_type === 'UM/UIM' && (
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>UM/UIM Type</label>
              <select
                value={formData.umuim_type}
                onChange={(e) => setFormData(prev => ({ ...prev, umuim_type: e.target.value as '' | 'Add-on' | 'Set-off' }))}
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
                <option value="">Select Type</option>
                <option value="Add-on">Add-on</option>
                <option value="Set-off">Set-off</option>
              </select>
            </div>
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
              Add Policy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

