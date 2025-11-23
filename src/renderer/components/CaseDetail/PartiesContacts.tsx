import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, X } from 'lucide-react';

interface PartiesContactsProps {
  caseId: string;
}

interface Party {
  id: string;
  role: string;
  name: string;
  type: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  notes: string | null;
}

const roleCategories = {
  PARTIES: [
    'Plaintiff',
    'Defendant',
    'Counter-Plaintiff',
    'Counter-Defendant',
    'Third-Party Defendant',
    'Appellant',
    'Appellee',
  ],
  REPRESENTATIVE: [
    "Plaintiff's Attorney",
    "Defendant's Attorney",
    'Court-Appointed Counsel',
    'In-House Counsel',
    'Insurance Counsel',
    'Third-Party Attorney',
    'Claims Adjuster',
  ],
  WITNESSES: [
    'Eyewitness',
    'Expert Witness',
    'Treating Physician',
    'Fact Witness',
    'Character Witness',
    'Lay Witness',
  ],
  THIRD_PARTIES: [
    'Medical Provider',
    'Law Enforcement',
    'Insurance Adjuster',
    'Claims Handler',
  ],
  COURT: [
    'Judge',
    'Court Clerk',
    'Court Reporter',
    'Bailiff',
    'Mediator',
    'Arbitrator',
  ],
  ORGANIZATION: [
    'Corporate Representative',
    'Custodian of Records',
    'Business Entity',
    'Government Agency',
  ],
  OTHER: ['Investigator', 'Consultant', 'Client', 'Opposing Party Contact', 'Other'],
};

const allRoles = Object.values(roleCategories).flat();

const PartiesContacts: React.FC<PartiesContactsProps> = ({ caseId }) => {
  const [parties, setParties] = useState<Party[]>([]);
  const [filteredParties, setFilteredParties] = useState<Party[]>([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    contact_id: '',
    name: '',
    type: 'Individual',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    notes: '',
    role: '',
  });

  useEffect(() => {
    loadParties();
  }, [caseId]);

  useEffect(() => {
    filterParties();
  }, [parties, roleFilter, typeFilter, searchTerm]);

  const loadParties = async () => {
    try {
      if (window.electronAPI) {
        const data = await window.electronAPI.parties.getByCase(caseId);
        setParties(data);
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to load parties:', error);
      setLoading(false);
    }
  };

  const filterParties = () => {
    let filtered = [...parties];

    if (roleFilter !== 'all') {
      filtered = filtered.filter((p) => p.role === roleFilter);
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter((p) => p.type === typeFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (p.email && p.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (p.phone && p.phone.includes(searchTerm))
      );
    }

    setFilteredParties(filtered);
  };

  const handleAdd = () => {
    setEditingParty(null);
    setFormData({
      contact_id: '',
      name: '',
      type: 'Individual',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      zip: '',
      notes: '',
      role: '',
    });
    setShowModal(true);
  };

  const handleEdit = (party: Party) => {
    setEditingParty(party);
    setFormData({
      contact_id: '',
      name: party.name,
      type: party.type,
      email: party.email || '',
      phone: party.phone || '',
      address: party.address || '',
      city: party.city || '',
      state: party.state || '',
      zip: party.zip || '',
      notes: party.notes || '',
      role: party.role,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.role) {
      alert('Name and Role are required');
      return;
    }

    try {
      if (window.electronAPI) {
        if (editingParty) {
          // For editing, we'd need an update method - for now, remove and add new
          await window.electronAPI.parties.remove(editingParty.id);
        }
        await window.electronAPI.parties.add(caseId, formData);
        setShowModal(false);
        loadParties();
      }
    } catch (error) {
      console.error('Failed to save party:', error);
      alert('Failed to save party. Please try again.');
    }
  };

  const handleDelete = async (partyId: string) => {
    if (window.confirm('Are you sure you want to remove this party/contact?')) {
      try {
        if (window.electronAPI) {
          await window.electronAPI.parties.remove(partyId);
          loadParties();
        }
      } catch (error) {
        console.error('Failed to remove party:', error);
        alert('Failed to remove party. Please try again.');
      }
    }
  };

  if (loading) {
    return (
      <div className="bg-background rounded-lg p-6 border border-border flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FFD700]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-foreground">Parties & Contacts</h2>
        <button
          onClick={handleAdd}
          className="flex items-center space-x-2 bg-[#FFD700] text-[#1a1a1a] px-4 py-2 rounded-md font-medium hover:bg-yellow-400 transition-colors"
        >
          <Plus className="h-5 w-5" />
          <span>Add Party/Contact</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-background rounded-lg p-4 border border-border">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search parties..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-background text-foreground rounded-md border border-border focus:outline-none focus:border-sunflower-gold"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-4 py-2 bg-background text-foreground rounded-md border border-border focus:outline-none focus:border-sunflower-gold"
          >
            <option value="all">All Roles</option>
            {allRoles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 bg-background text-foreground rounded-md border border-border focus:outline-none focus:border-sunflower-gold"
          >
            <option value="all">All Types</option>
            <option value="Individual">Individual</option>
            <option value="Organization">Organization</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-warm">
        <table className="w-full">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Entity Type</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Address</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredParties.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center" style={{ color: '#7A6E63' }}>
                  No parties/contacts found. Add your first party to get started.
                </td>
              </tr>
            ) : (
              filteredParties.map((party) => (
                <tr key={party.id}>
                  <td className="font-medium">{party.name}</td>
                  <td>{party.role}</td>
                  <td>{party.type}</td>
                  <td>{party.email || '-'}</td>
                  <td>{party.phone || '-'}</td>
                  <td>
                    {party.address
                      ? `${party.address}${party.city ? `, ${party.city}` : ''}${party.state ? `, ${party.state}` : ''} ${party.zip || ''}`
                      : '-'}
                  </td>
                  <td className="text-right">
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => handleEdit(party)}
                        className="transition"
                        style={{ color: '#2c5f8d' }}
                        onMouseOver={(e) => e.currentTarget.style.color = '#4C8DCA'}
                        onMouseOut={(e) => e.currentTarget.style.color = '#2c5f8d'}
                        title="Edit"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(party.id)}
                        className="transition"
                        style={{ color: '#8b3a35' }}
                        onMouseOver={(e) => e.currentTarget.style.color = '#C8655D'}
                        onMouseOut={(e) => e.currentTarget.style.color = '#8b3a35'}
                        title="Remove"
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

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
          <div className="rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ 
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
            fontFamily: 'var(--font-primary)'
          }}>
            <div className="flex justify-between items-center p-6" style={{ 
              background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
              borderBottom: '1px solid #E1DACF',
              borderTopLeftRadius: '0.5rem',
              borderTopRightRadius: '0.5rem'
            }}>
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>
                {editingParty ? 'Edit Party/Contact' : 'Add Party/Contact'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="transition"
                style={{ color: '#7A6E63' }}
                onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
                onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                  Name <span style={{ color: '#C8655D' }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                    Entity Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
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
                    <option value="Individual">Individual</option>
                    <option value="Organization">Organization</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
                    Role <span style={{ color: '#C8655D' }}>*</span>
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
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
                    <option value="">Select Role</option>
                    {Object.entries(roleCategories).map(([category, roles]) => (
                      <optgroup key={category} label={category}>
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
                  <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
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

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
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

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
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
                  <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>State</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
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
                  <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Zip</label>
                  <input
                    type="text"
                    value={formData.zip}
                    onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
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

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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

              <div className="flex justify-end space-x-3 pt-4" style={{ borderTop: '1px solid #E1DACF' }}>
                <button
                  onClick={() => setShowModal(false)}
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
                  onClick={handleSave}
                  className="px-5 py-2 rounded font-medium transition"
                  style={{
                    background: '#E3A008',
                    color: 'var(--text-brown)',
                    border: '1px solid #B57F00'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
                  onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PartiesContacts;

