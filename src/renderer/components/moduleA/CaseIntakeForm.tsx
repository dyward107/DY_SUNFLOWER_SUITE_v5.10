import React, { useState, useEffect } from 'react';
import { referenceData } from '../../../data/reference/loadReferenceData';
import { CaseFormData, FormError, CasePhase, CaseStatus, CaseParty, CasePolicy } from '../../types/ModuleA';
import { AddPartyModal } from './AddPartyModal';
import { AddPolicyModal } from './AddPolicyModal';
import { VenueRulesModal } from './VenueRulesModal';

const CASE_PHASES: { value: CasePhase; label: string }[] = [
  { value: 'monitor-for-service', label: 'Monitor for Service' },
  { value: 'pre-suit', label: 'Pre-Suit' },
  { value: 'pending-mediation', label: 'Pending Mediation' },
  { value: 'pending-lawsuit', label: 'Pending Lawsuit' },
  { value: 'discovery', label: 'Discovery' },
  { value: 'pre-trial', label: 'Pre-Trial' },
  { value: 'trial-prep', label: 'Trial Prep' },
  { value: 'settled', label: 'Settled' },
  { value: 'dismissed', label: 'Dismissed' },
  { value: 'closed-file', label: 'Closed File' }
];

const CASE_STATUSES: { value: CaseStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'pending-service', label: 'Pending Service' },
  { value: 'pending-lawsuit', label: 'Pending Lawsuit' },
  { value: 'active', label: 'Active' },
  { value: 'on-hold', label: 'On Hold' },
  { value: 'settled', label: 'Settled' },
  { value: 'dismissed', label: 'Dismissed' },
  { value: 'closed', label: 'Closed' },
  { value: 'conflict-clearance', label: 'Conflict Clearance' }
];

const CASE_TYPES = [
  'Motor Vehicle Accident',
  'Premises Liability',
  'Medical Malpractice',
  'Commercial Litigation',
  'Employment',
  'Products Liability',
  'Wrongful Death',
  'Other'
];

interface CaseIntakeFormProps {
  onSave: (caseData: any) => Promise<{ success: boolean; id: string }>;
  onCancel: () => void;
  onSuccess: (caseId: string) => void;
}

export function CaseIntakeForm({ onSave, onCancel, onSuccess }: CaseIntakeFormProps) {
  const [formData, setFormData] = useState<CaseFormData>({
    cm_number: '',
    lead_attorney: '',
    primary_plaintiff_name: '',
    primary_defendant_name: '',
    phase: 'monitor-for-service',
    status: 'pending',
    date_opened: new Date().toISOString().split('T')[0],
    is_wrongful_death: false,
    is_survival_action: false,
    has_deceased_defendants: false,
    discovery_deadline_extended: false,
    additional_parties: [],
    policies: []
  });

  const [errors, setErrors] = useState<FormError[]>([]);
  const [showAddPartyModal, setShowAddPartyModal] = useState(false);
  const [showAddPolicyModal, setShowAddPolicyModal] = useState(false);
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Ensure reference data is loaded
    referenceData.loadData();
  }, []);

  const attorneys = referenceData.getAttorneyList();
  const venueOptions = referenceData.getVenueCourtOptions();

  function validateForm(): boolean {
    const newErrors: FormError[] = [];

    if (!formData.cm_number.trim()) {
      newErrors.push({ field: 'cm_number', message: 'C/M Number is required' });
    }
    if (!formData.lead_attorney) {
      newErrors.push({ field: 'lead_attorney', message: 'Lead Attorney is required' });
    }
    if (!formData.primary_plaintiff_name.trim()) {
      newErrors.push({ field: 'primary_plaintiff_name', message: 'Primary Plaintiff name is required' });
    }
    if (!formData.primary_defendant_name.trim()) {
      newErrors.push({ field: 'primary_defendant_name', message: 'Primary Defendant name is required' });
    }
    if (!formData.date_opened) {
      newErrors.push({ field: 'date_opened', message: 'Date Opened is required' });
    }
    // Validate date not in future
    if (new Date(formData.date_opened) > new Date()) {
      newErrors.push({ field: 'date_opened', message: 'Date Opened cannot be in the future' });
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      // Generate case name from parties
      const caseName = generateCaseName(formData);

      const caseData = {
        case_name: formData.case_name || caseName,
        cm_number: formData.cm_number,
        lead_attorney: formData.lead_attorney,
        primary_plaintiff_name: formData.primary_plaintiff_name,
        primary_defendant_name: formData.primary_defendant_name,
        case_type: formData.case_type,
        case_subtype: formData.case_subtype,
        date_opened: formData.date_opened,
        date_of_loss: formData.date_of_loss,
        venue_court: formData.venue_court,
        venue_judge: formData.venue_judge,
        venue_clerk: formData.venue_clerk,
        venue_staff_attorney: formData.venue_staff_attorney,
        phase: formData.phase,
        status: formData.status,
        is_wrongful_death: formData.is_wrongful_death,
        is_survival_action: formData.is_survival_action,
        has_deceased_defendants: formData.has_deceased_defendants,
        discovery_close_date: formData.discovery_close_date,
        discovery_deadline_extended: formData.discovery_deadline_extended,
        discovery_deadline_notes: formData.discovery_deadline_notes,
        notes: formData.notes
      };

      // Create case
      const result = await onSave(caseData);
      
      if (result && result.success && result.id) {
        const caseId = result.id;

        // Add primary plaintiff as case party
        if (window.electronAPI?.caseParties) {
          await window.electronAPI.caseParties.create({
            case_id: caseId,
            party_type: 'plaintiff',
            party_name: formData.primary_plaintiff_name,
            is_corporate: false,
            is_insured: false,
            is_presuit: false,
            monitor_for_service: false,
            notes: ''
          });

          // Add primary defendant as case party
          await window.electronAPI.caseParties.create({
            case_id: caseId,
            party_type: 'defendant',
            party_name: formData.primary_defendant_name,
            is_corporate: false,
            is_insured: false,
            is_presuit: false,
            monitor_for_service: false,
            notes: ''
          });

          // Add additional parties if any
          for (const party of formData.additional_parties) {
            await window.electronAPI.caseParties.create({
              ...party,
              case_id: caseId
            });
          }

          // Add policies if any
          for (const policy of formData.policies) {
            await window.electronAPI.casePolicies.create({
              ...policy,
              case_id: caseId
            });
          }
        }

        // Navigate to case detail
        onSuccess(caseId);
      }
    } catch (error) {
      console.error('Error creating case:', error);
      setErrors([{ field: 'submit', message: 'Error creating case. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  }

  function generateCaseName(data: CaseFormData): string {
    const hasMultipleDefs = (data.additional_parties?.filter(p => p.party_type === 'defendant').length || 0) > 0;
    return hasMultipleDefs
      ? `${data.primary_plaintiff_name} v. ${data.primary_defendant_name}, et al.`
      : `${data.primary_plaintiff_name} v. ${data.primary_defendant_name}`;
  }

  function handleAddParty(party: CaseParty) {
    setFormData(prev => ({
      ...prev,
      additional_parties: [...prev.additional_parties, party]
    }));
    setShowAddPartyModal(false);
  }

  function handleAddPolicy(policy: CasePolicy) {
    setFormData(prev => ({
      ...prev,
      policies: [...prev.policies, policy]
    }));
    setShowAddPolicyModal(false);
  }

  function handleRemoveParty(index: number) {
    setFormData(prev => ({
      ...prev,
      additional_parties: prev.additional_parties.filter((_, i) => i !== index)
    }));
  }

  function handleRemovePolicy(index: number) {
    setFormData(prev => ({
      ...prev,
      policies: prev.policies.filter((_, i) => i !== index)
    }));
  }

  const errorMap = errors.reduce((acc, err) => {
    acc[err.field] = err.message;
    return acc;
  }, {} as Record<string, string>);

  return (
    <div className="min-h-screen p-8" style={{ background: '#F7F3E8', fontFamily: 'var(--font-primary)' }}>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6" style={{ color: 'var(--text-brown)' }}>Create New Case</h1>

        {errorMap.submit && (
          <div className="px-4 py-3 rounded-lg mb-6" style={{ 
            background: 'rgba(200, 101, 93, 0.12)', 
            border: '1px solid rgba(200, 101, 93, 0.3)',
            color: '#8b3a35'
          }}>
            {errorMap.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* SECTION 1: CASE IDENTIFICATION */}
          <section className="p-6 rounded-lg" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(58, 49, 40, 0.08)'
          }}>
            <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Case Identification</h2>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                  C/M Number * <span style={{ color: '#C8655D' }}>(Required)</span>
                </label>
                <input
                  type="text"
                  value={formData.cm_number}
                  onChange={(e) => setFormData(prev => ({ ...prev, cm_number: e.target.value }))}
                  className="w-full px-3 py-2 rounded focus:outline-none transition"
                  style={{ 
                    background: 'white',
                    border: errorMap.cm_number ? '1px solid #C8655D' : '1px solid #E1DACF',
                    color: 'var(--text-brown)',
                    fontSize: '0.9375rem'
                  }}
                  onFocus={(e) => !errorMap.cm_number && (e.target.style.borderColor = '#E3A008')}
                  onBlur={(e) => !errorMap.cm_number && (e.target.style.borderColor = '#E1DACF')}
                  placeholder="e.g., 2024-1234"
                />
                {errorMap.cm_number && <p className="text-sm mt-1" style={{ color: '#C8655D' }}>{errorMap.cm_number}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                  Lead Attorney * <span style={{ color: '#C8655D' }}>(Required)</span>
                </label>
                <select
                  value={formData.lead_attorney}
                  onChange={(e) => setFormData(prev => ({ ...prev, lead_attorney: e.target.value }))}
                  className="w-full px-3 py-2 rounded focus:outline-none transition"
                  style={{ 
                    background: 'white',
                    border: errorMap.lead_attorney ? '1px solid #C8655D' : '1px solid #E1DACF',
                    color: 'var(--text-brown)',
                    fontSize: '0.9375rem'
                  }}
                  onFocus={(e) => !errorMap.lead_attorney && (e.target.style.borderColor = '#E3A008')}
                  onBlur={(e) => !errorMap.lead_attorney && (e.target.style.borderColor = '#E1DACF')}
                >
                  <option value="">Select Attorney</option>
                  {attorneys.map(att => (
                    <option key={att} value={att}>{att}</option>
                  ))}
                </select>
                {errorMap.lead_attorney && <p className="text-sm mt-1" style={{ color: '#C8655D' }}>{errorMap.lead_attorney}</p>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Phase</label>
                <select
                  value={formData.phase}
                  onChange={(e) => setFormData(prev => ({ ...prev, phase: e.target.value as CasePhase }))}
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
                  {CASE_PHASES.map(phase => (
                    <option key={phase.value} value={phase.value}>{phase.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as CaseStatus }))}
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
                  {CASE_STATUSES.map(status => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Case Type</label>
                <select
                  value={formData.case_type || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, case_type: e.target.value }))}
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
                  {CASE_TYPES.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                  Date Opened * <span style={{ color: '#C8655D' }}>(Required)</span>
                </label>
                <input
                  type="date"
                  value={formData.date_opened}
                  onChange={(e) => setFormData(prev => ({ ...prev, date_opened: e.target.value }))}
                  className="w-full px-3 py-2 rounded focus:outline-none transition"
                  style={{ 
                    background: 'white',
                    border: errorMap.date_opened ? '1px solid #C8655D' : '1px solid #E1DACF',
                    color: 'var(--text-brown)',
                    fontSize: '0.9375rem'
                  }}
                  onFocus={(e) => !errorMap.date_opened && (e.target.style.borderColor = '#E3A008')}
                  onBlur={(e) => !errorMap.date_opened && (e.target.style.borderColor = '#E1DACF')}
                />
                {errorMap.date_opened && <p className="text-sm mt-1" style={{ color: '#C8655D' }}>{errorMap.date_opened}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Date of Loss/Incident</label>
                <input
                  type="date"
                  value={formData.date_of_loss || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, date_of_loss: e.target.value }))}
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
          </section>

          {/* SECTION 2: VENUE INFORMATION */}
          <section className="p-6 rounded-lg" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(58, 49, 40, 0.08)'
          }}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-bold" style={{ color: 'var(--text-brown)' }}>Venue Information</h2>
              <button
                type="button"
                onClick={() => setShowVenueModal(true)}
                className="text-sm font-medium hover:underline transition"
                style={{ color: '#E3A008' }}
              >
                [ℹ️ View Georgia Venue Rules]
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Venue Court</label>
                <input
                  list="venue-courts"
                  value={formData.venue_court || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, venue_court: e.target.value }))}
                  className="w-full px-3 py-2 rounded focus:outline-none transition"
                  style={{ 
                    background: 'white',
                    border: '1px solid #E1DACF',
                    color: 'var(--text-brown)',
                    fontSize: '0.9375rem'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#E3A008'}
                  onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
                  placeholder="Type to search..."
                />
                <datalist id="venue-courts">
                  {venueOptions.map((opt, idx) => (
                    <option key={`${opt.value}-${idx}`} value={opt.value}>{opt.label}</option>
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Presiding Judge</label>
                <input
                  type="text"
                  value={formData.venue_judge || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, venue_judge: e.target.value }))}
                  className="w-full px-3 py-2 rounded focus:outline-none transition"
                  style={{ 
                    background: 'white',
                    border: '1px solid #E1DACF',
                    color: 'var(--text-brown)',
                    fontSize: '0.9375rem'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#E3A008'}
                  onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
                  placeholder="Hon. Jane Smith"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Clerk</label>
                <input
                  type="text"
                  value={formData.venue_clerk || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, venue_clerk: e.target.value }))}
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
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Staff Attorney (Optional)</label>
                <input
                  type="text"
                  value={formData.venue_staff_attorney || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, venue_staff_attorney: e.target.value }))}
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
          </section>

          {/* SECTION 3: SPECIAL FLAGS */}
          <section className="p-6 rounded-lg" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(58, 49, 40, 0.08)'
          }}>
            <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Special Flags</h2>
            <div className="space-y-2">
              <label className="flex items-center cursor-pointer hover:opacity-80 transition">
                <input
                  type="checkbox"
                  checked={formData.is_wrongful_death}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_wrongful_death: e.target.checked }))}
                  className="mr-3 w-4 h-4"
                  style={{ accentColor: '#E3A008' }}
                />
                <span style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>Wrongful Death Case</span>
              </label>
              <label className="flex items-center cursor-pointer hover:opacity-80 transition">
                <input
                  type="checkbox"
                  checked={formData.is_survival_action}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_survival_action: e.target.checked }))}
                  className="mr-3 w-4 h-4"
                  style={{ accentColor: '#E3A008' }}
                />
                <span style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>Survival Action</span>
              </label>
              <label className="flex items-center cursor-pointer hover:opacity-80 transition">
                <input
                  type="checkbox"
                  checked={formData.has_deceased_defendants}
                  onChange={(e) => setFormData(prev => ({ ...prev, has_deceased_defendants: e.target.checked }))}
                  className="mr-3 w-4 h-4"
                  style={{ accentColor: '#E3A008' }}
                />
                <span style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>Has Deceased Defendants</span>
              </label>
            </div>
          </section>

          {/* SECTION 4: PRIMARY PARTIES */}
          <section className="p-6 rounded-lg" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(58, 49, 40, 0.08)'
          }}>
            <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Primary Parties</h2>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                Primary Plaintiff * <span style={{ color: '#C8655D' }}>(Required)</span>
              </label>
              <input
                type="text"
                value={formData.primary_plaintiff_name}
                onChange={(e) => setFormData(prev => ({ ...prev, primary_plaintiff_name: e.target.value }))}
                className="w-full px-3 py-2 rounded focus:outline-none transition"
                style={{ 
                  background: 'white',
                  border: errorMap.primary_plaintiff_name ? '1px solid #C8655D' : '1px solid #E1DACF',
                  color: 'var(--text-brown)',
                  fontSize: '0.9375rem'
                }}
                onFocus={(e) => !errorMap.primary_plaintiff_name && (e.target.style.borderColor = '#E3A008')}
                onBlur={(e) => !errorMap.primary_plaintiff_name && (e.target.style.borderColor = '#E1DACF')}
              />
              {errorMap.primary_plaintiff_name && <p className="text-sm mt-1" style={{ color: '#C8655D' }}>{errorMap.primary_plaintiff_name}</p>}
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                Primary Defendant * <span style={{ color: '#C8655D' }}>(Required)</span>
              </label>
              <input
                type="text"
                value={formData.primary_defendant_name}
                onChange={(e) => setFormData(prev => ({ ...prev, primary_defendant_name: e.target.value }))}
                className="w-full px-3 py-2 rounded focus:outline-none transition"
                style={{ 
                  background: 'white',
                  border: errorMap.primary_defendant_name ? '1px solid #C8655D' : '1px solid #E1DACF',
                  color: 'var(--text-brown)',
                  fontSize: '0.9375rem'
                }}
                onFocus={(e) => !errorMap.primary_defendant_name && (e.target.style.borderColor = '#E3A008')}
                onBlur={(e) => !errorMap.primary_defendant_name && (e.target.style.borderColor = '#E1DACF')}
              />
              {errorMap.primary_defendant_name && <p className="text-sm mt-1" style={{ color: '#C8655D' }}>{errorMap.primary_defendant_name}</p>}
            </div>

            {formData.additional_parties.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium mb-3" style={{ color: '#574C43' }}>Additional Parties:</h3>
                <div className="space-y-2">
                  {formData.additional_parties.map((party, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 rounded" style={{
                      background: '#F7F3E8',
                      border: '1px solid #E1DACF'
                    }}>
                      <span style={{ color: 'var(--text-brown)', fontSize: '0.875rem' }}>
                        {party.party_name} ({party.party_type})
                        {party.is_corporate && ' [Corporate]'}
                        {party.is_insured && ' [Insured]'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveParty(idx)}
                        className="font-medium text-sm hover:opacity-70 transition"
                        style={{ color: '#C8655D' }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowAddPartyModal(true)}
              className="px-4 py-2 rounded font-medium transition"
              style={{
                background: '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
              onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
            >
              + Add Additional Party
            </button>
          </section>

          {/* SECTION 5: INSURANCE POLICIES */}
          <section className="p-6 rounded-lg" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(58, 49, 40, 0.08)'
          }}>
            <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Insurance Policies</h2>

            {formData.policies.length > 0 && (
              <div className="mb-6 space-y-2">
                {formData.policies.map((policy, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 rounded" style={{
                    background: '#F7F3E8',
                    border: '1px solid #E1DACF'
                  }}>
                    <span style={{ color: 'var(--text-brown)', fontSize: '0.875rem' }}>
                      {policy.policy_type} - {policy.carrier_name} ({policy.policy_limits || 'N/A'})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemovePolicy(idx)}
                      className="font-medium text-sm hover:opacity-70 transition"
                      style={{ color: '#C8655D' }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowAddPolicyModal(true)}
              className="px-4 py-2 rounded font-medium transition"
              style={{
                background: '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
              onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
            >
              + Add Policy
            </button>
          </section>

          {/* SECTION 6: DISCOVERY DEADLINES */}
          <section className="p-6 rounded-lg" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(58, 49, 40, 0.08)'
          }}>
            <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Discovery Deadline Tracking</h2>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Discovery Close Date</label>
              <input
                type="date"
                value={formData.discovery_close_date || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, discovery_close_date: e.target.value }))}
                className="w-full px-3 py-2 rounded mb-4 focus:outline-none transition"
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

            <label className="flex items-center mb-4 cursor-pointer hover:opacity-80 transition">
              <input
                type="checkbox"
                checked={formData.discovery_deadline_extended}
                onChange={(e) => setFormData(prev => ({ ...prev, discovery_deadline_extended: e.target.checked }))}
                className="mr-3 w-4 h-4"
                style={{ accentColor: '#E3A008' }}
              />
              <span className="font-medium" style={{ color: 'var(--text-brown)', fontSize: '0.9375rem' }}>Deadline Has Been Extended</span>
            </label>

            {formData.discovery_deadline_extended && (
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Reason for Extension</label>
                <textarea
                  value={formData.discovery_deadline_notes || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, discovery_deadline_notes: e.target.value }))}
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
                  placeholder="e.g., Consent motion granted 3/15/2025"
                />
              </div>
            )}
          </section>

          {/* SECTION 7: NOTES */}
          <section className="p-6 rounded-lg" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 1px 3px rgba(58, 49, 40, 0.08)'
          }}>
            <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-brown)' }}>Case Notes</h2>
            <textarea
              value={formData.notes || ''}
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
              rows={4}
              placeholder="General case notes, exposure notes, etc."
            />
          </section>

          {/* SUBMIT BUTTONS */}
          <div className="flex justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2.5 rounded font-medium transition"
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
              disabled={loading}
              className="px-6 py-2.5 rounded font-medium transition"
              style={{
                background: loading ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                color: 'var(--text-brown)',
                cursor: loading ? 'not-allowed' : 'pointer',
                border: loading ? '1px solid rgba(181, 127, 0, 0.3)' : '1px solid #B57F00'
              }}
              onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#D99307')}
              onMouseOut={(e) => !loading && (e.currentTarget.style.background = '#E3A008')}
            >
              {loading ? 'Saving...' : 'Save Case'}
            </button>
          </div>
        </form>

        {/* MODALS */}
        {showAddPartyModal && (
          <AddPartyModal
            onAdd={handleAddParty}
            onClose={() => setShowAddPartyModal(false)}
          />
        )}

        {showAddPolicyModal && (
          <AddPolicyModal
            onAdd={handleAddPolicy}
            onClose={() => setShowAddPolicyModal(false)}
          />
        )}

        {showVenueModal && (
          <VenueRulesModal
            onClose={() => setShowVenueModal(false)}
          />
        )}
      </div>
    </div>
  );
}

