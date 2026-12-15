// Common traffic-offence penalties under the Motor Vehicles (Amendment) Act,
// 2019. Amounts are the central-Act figures; some states notify their own
// (usually equal or higher) amounts. Kept as a single source of truth for the
// /traffic-fines page and its structured data.

export interface TrafficFine {
  offence: string;
  section: string;
  fine: string;
  notes?: string;
}

export const TRAFFIC_FINES: TrafficFine[] = [
  { offence: 'Driving without a licence', section: 'Sec. 181', fine: '₹5,000', notes: 'Driving an uninsured/unlicensed vehicle' },
  { offence: 'Driving without insurance', section: 'Sec. 196', fine: '₹2,000 + up to 3 months imprisonment', notes: '₹4,000 for repeat offence' },
  { offence: 'Not wearing a helmet', section: 'Sec. 194D', fine: '₹1,000', notes: 'Plus 3-month licence disqualification' },
  { offence: 'Not wearing a seat belt', section: 'Sec. 194B', fine: '₹1,000' },
  { offence: 'Over-speeding', section: 'Sec. 183', fine: '₹1,000–₹2,000', notes: '₹1,000 for LMV, ₹2,000 for medium/heavy vehicles' },
  { offence: 'Dangerous / rash driving', section: 'Sec. 184', fine: '₹1,000–₹5,000', notes: 'Imprisonment possible for repeat offences' },
  { offence: 'Jumping a red light', section: 'Sec. 177 / 184', fine: '₹1,000–₹5,000' },
  { offence: 'Using a mobile phone while driving', section: 'Sec. 184', fine: '₹1,000–₹5,000' },
  { offence: 'Drunk driving', section: 'Sec. 185', fine: '₹10,000 + up to 6 months imprisonment', notes: '₹15,000 and/or 2 years for repeat offence' },
  { offence: 'Driving without a valid PUC (pollution) certificate', section: 'Sec. 190(2)', fine: '₹10,000' },
  { offence: 'Riding triple on a two-wheeler', section: 'Sec. 194C', fine: '₹1,000', notes: 'Plus 3-month licence disqualification' },
  { offence: 'Driving without a valid registration (RC)', section: 'Sec. 192', fine: '₹2,000–₹5,000' },
  { offence: 'Not giving way to emergency vehicles', section: 'Sec. 194E', fine: '₹10,000' },
  { offence: 'Overloading a two-wheeler', section: 'Sec. 194C', fine: '₹2,000' },
  { offence: 'Driving against the authorised flow (wrong side)', section: 'Sec. 184', fine: '₹1,000–₹5,000' },
  { offence: 'Juvenile driving offence', section: 'Sec. 199A', fine: '₹25,000 + 3 years imprisonment (guardian/owner)', notes: 'Vehicle registration cancelled for 12 months' },
  { offence: 'Blocking / obstructing by parking', section: 'Sec. 177', fine: '₹500–₹1,000' },
  { offence: 'Driving an unauthorised / modified vehicle', section: 'Sec. 182A', fine: '₹5,000' },
];
