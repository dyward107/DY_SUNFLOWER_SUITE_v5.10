import attorneyData from './attorneys.json';
import superiorCourtsData from './ga-superior-courts.json';
import stateCourtsData from './ga-state-courts.json';
import venueRulesData from './venue-rules.json';

export interface Attorney {
  displayName: string;
  title: string;
  email: string;
  phone: string;
}

export interface SuperiorCourt {
  district: string;
  circuits: Array<{
    name: string;
    counties: string[];
  }>;
}

export interface StateCourt {
  county: string;
  court_name: string;
}

export interface VenueRule {
  id: string;
  case_type: string;
  logic_summary: string;
  authority: string[];
}

export class ReferenceDataStore {
  private static instance: ReferenceDataStore;
  
  attorneys: Attorney[] = [];
  superiorCourts: SuperiorCourt[] = [];
  stateCourts: StateCourt[] = [];
  venueRules: VenueRule[] = [];
  
  private constructor() {}
  
  static getInstance(): ReferenceDataStore {
    if (!ReferenceDataStore.instance) {
      ReferenceDataStore.instance = new ReferenceDataStore();
    }
    return ReferenceDataStore.instance;
  }
  
  loadData() {
    try {
      this.attorneys = (attorneyData as any).contacts || [];
      this.superiorCourts = (superiorCourtsData as any).districts || [];
      this.stateCourts = (stateCourtsData as any).entries || [];
      this.venueRules = (venueRulesData as any).rules || [];
    } catch (error) {
      console.error('Error loading reference data:', error);
      // Initialize with empty arrays if loading fails
      this.attorneys = [];
      this.superiorCourts = [];
      this.stateCourts = [];
      this.venueRules = [];
    }
  }
  
  getAttorneyList(): string[] {
    return this.attorneys
      .map(a => a.displayName)
      .filter(name => name && name !== 'nan');
  }
  
  getVenueCourtOptions(): { label: string; value: string }[] {
    const options: { label: string; value: string }[] = [];
    const seenValues = new Set<string>();
    
    // Add Superior Courts
    this.superiorCourts.forEach(district => {
      district.circuits.forEach(circuit => {
        circuit.counties.forEach(county => {
          const value = `${county} County Superior Court`;
          const label = `${county} County Superior Court (${circuit.name} Circuit)`;
          
          // Only add if we haven't seen this exact value-label combination
          // Use a composite key to handle duplicates
          const uniqueKey = `${value}|${label}`;
          if (!seenValues.has(uniqueKey)) {
            options.push({ label, value });
            seenValues.add(uniqueKey);
          }
        });
      });
    });
    
    // Add State Courts
    this.stateCourts.forEach(court => {
      const value = `State Court of ${court.county} County`;
      const label = value;
      
      if (!seenValues.has(value)) {
        options.push({ label, value });
        seenValues.add(value);
      }
    });
    
    return options.sort((a, b) => a.label.localeCompare(b.label));
  }
  
  getVenueRules(): VenueRule[] {
    return this.venueRules;
  }
  
  getVenueRulesByType(caseType: string): VenueRule[] {
    return this.venueRules.filter(rule => 
      rule.case_type === caseType || rule.case_type === 'general'
    );
  }
}

export const referenceData = ReferenceDataStore.getInstance();

