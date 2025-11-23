import { referenceData } from '../../../data/reference/loadReferenceData';

interface VenueRulesModalProps {
  onClose: () => void;
}

export function VenueRulesModal({ onClose }: VenueRulesModalProps) {
  const rules = referenceData.getVenueRules();

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="rounded-lg p-8 max-w-2xl w-full max-h-96 overflow-y-auto" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Georgia Venue Rules (Summary)</h2>
          <button
            onClick={onClose}
            className="text-xl transition"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
            onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
          >
            ✕
          </button>
        </div>

        <div className="space-y-6">
          {rules.map((rule) => (
            <div key={rule.id} className="pl-4" style={{ borderLeft: '4px solid #E3A008' }}>
              <h3 className="font-bold mb-2" style={{ color: '#E3A008', fontSize: '0.9375rem' }}>
                {rule.case_type.toUpperCase().replace(/_/g, ' ')}
              </h3>
              <p className="mb-2" style={{ color: '#574C43', fontSize: '0.9375rem' }}>{rule.logic_summary}</p>
              <div className="text-sm" style={{ color: '#7A6E63' }}>
                <strong>Authority:</strong>
                <ul className="ml-4 mt-1">
                  {rule.authority.map((auth, idx) => (
                    <li key={idx}>• {auth}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-6" style={{ borderTop: '1px solid #E1DACF' }}>
          <p className="text-sm italic" style={{ color: '#7A6E63' }}>
            ⚠️ <strong>Important:</strong> Verify your venue selection complies with applicable Georgia statutes. Improper venue can affect case jurisdiction and standing.
          </p>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full px-4 py-2.5 rounded font-medium transition"
          style={{
            background: '#E3A008',
            color: 'var(--text-brown)',
            border: '1px solid #B57F00'
          }}
          onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
          onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
        >
          Close
        </button>
      </div>
    </div>
  );
}

