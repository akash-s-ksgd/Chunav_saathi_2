/* ──────────────────────────────────────────────────────────────
 * Seed Demo Data Script
 * Writes ~150 synthetic complaints and ~60 booths to Firestore.
 * 
 * GUARDS:
 * 1. CLI only (executed directly via tsx)
 * 2. ALLOW_SEED=true
 * 3. NODE_ENV !== 'production'
 * 4. All records have isSample: true
 * 5. No hardcoded credentials
 * ────────────────────────────────────────────────────────────── */

import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getAdminFirestore } from '../src/lib/firebase-admin';
import type { Complaint, Booth, ComplaintCategory, ComplaintStatus } from '../src/types';

// Load .env.local if present
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

// ── Strict Guards ─────────────────────────────────────────────
if (process.env.ALLOW_SEED !== 'true') {
  console.error('Error: Seeding aborted. ALLOW_SEED environment variable must be set to "true".');
  process.exit(1);
}

if (process.env.NODE_ENV === 'production') {
  console.error('Error: Seeding aborted. Seeding is strictly forbidden in production (NODE_ENV=production).');
  process.exit(1);
}

// ── Synthetic Complaints Generator ────────────────────────────
const STATES = ['KA', 'MH', 'UP', 'BR', 'WB', 'TN', 'DL', 'GJ', 'RJ', 'KL', 'TS', 'AS'];
const DISTRICTS: Record<string, string[]> = {
  KA: ['Bengaluru Urban', 'Mysuru', 'Dharwad', 'Belagavi', 'Dakshina Kannada'],
  MH: ['Mumbai City', 'Pune', 'Nagpur', 'Thane', 'Nashik'],
  UP: ['Lucknow', 'Varanasi', 'Kanpur Nagar', 'Agra', 'Prayagraj'],
  BR: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Purnia'],
  WB: ['Kolkata', 'North 24 Parganas', 'Howrah', 'Darjeeling'],
  TN: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'],
  DL: ['New Delhi', 'South Delhi', 'North Delhi', 'East Delhi'],
  GJ: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  RJ: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota'],
  KL: ['Thiruvananthapuram', 'Ernakulam', 'Kozhikode'],
  TS: ['Hyderabad', 'Rangareddy', 'Warangal'],
  AS: ['Kamrup Metropolitan', 'Dibrugarh', 'Silchar'],
};

const CATEGORIES: ComplaintCategory[] = [
  'booth-issue',
  'voter-id',
  'intimidation',
  'misinformation',
  'accessibility',
  'other',
];


const COMPLAINT_TEMPLATES: Record<ComplaintCategory, string[]> = {
  'booth-issue': [
    'Long queue without proper drinking water facility at polling center.',
    'EVM machine experienced technical glitch causing 45-minute delay.',
    'Inadequate lighting inside voting room number 4.',
    'Ramps at school entrance blocked by parked campaign vehicles.',
    'Polling staff arrived late by 30 minutes at booth 112.',
  ],
  'voter-id': [
    'Name missing from updated electoral roll despite having valid EPIC card.',
    'Spelling mistake in father\'s name on voter slip printed at verification desk.',
    'Voter information slip not delivered prior to polling day.',
    'EPIC card number mismatch between physical card and online portal search.',
  ],
  'intimidation': [
    'Unauthorized party volunteers distributing party pamphlets within 100 meters of booth.',
    'Group of individuals preventing voters from entering community hall booth.',
    'Loud speaker sloganeering continuing past statutory silence period.',
  ],
  'misinformation': [
    'False WhatsApp message circulating claiming tomorrow is a voting holiday for constituency.',
    'Fake notice claiming certain voter ID cards are expired and invalid for voting.',
    'Misleading posters depicting incorrect voting booth locations.',
  ],
  'accessibility': [
    'Wheelchair ramp too steep and lacked safety handrails at entry.',
    'Braille signage on ballot unit was worn out and difficult to read.',
    'No designated helper or priority queue provided for senior citizens.',
    'Ground floor booth was moved to first floor without elevator access.',
  ],
  'other': [
    'Restroom facility not functional for queued electors.',
    'Inaccurate queue wait time displayed on portal.',
    'Network connectivity issue at webcasting monitor booth.',
  ],
};

function generateComplaints(): Complaint[] {
  const complaints: Complaint[] = [];
  const baseTime = Date.now();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  for (let i = 1; i <= 150; i++) {
    const stateId = STATES[i % STATES.length];
    const distList = DISTRICTS[stateId] || ['Headquarters'];
    const district = distList[i % distList.length];
    const category = CATEGORIES[i % CATEGORIES.length];
    const templates = COMPLAINT_TEMPLATES[category];
    const description = templates[i % templates.length] + ` (Ref #${1000 + i})`;

    // Status distribution: 30% pending, 25% in-review, 35% resolved, 10% rejected
    let status: ComplaintStatus = 'pending';
    const statusRoll = (i * 17) % 100;
    if (statusRoll < 30) status = 'pending';
    else if (statusRoll < 55) status = 'in-review';
    else if (statusRoll < 90) status = 'resolved';
    else status = 'rejected';

    // Spread across past 90 days
    const daysAgo = (i * 3) % 90;
    const createdAt = new Date(baseTime - daysAgo * ONE_DAY_MS).toISOString();
    const updatedAt = new Date(baseTime - Math.floor(daysAgo / 2) * ONE_DAY_MS).toISOString();

    complaints.push({
      id: `complaint-sample-${i.toString().padStart(3, '0')}`,
      userId: `user-sample-${(i % 15) + 1}`,
      category,
      stateId,
      district,
      description,
      status,
      createdAt,
      updatedAt,
      isSample: true,
      idempotencyKey: uuidv4(),
    });
  }

  return complaints;
}

// ── Synthetic Booths Generator ────────────────────────────────
function generateBooths(): Booth[] {
  const booths: Booth[] = [];
  let boothCount = 0;

  const BOOTH_DATA: Array<{ stateId: string; district: string; names: string[]; coords: [number, number] }> = [
    {
      stateId: 'KA',
      district: 'Bengaluru Urban',
      names: [
        'Government Model Primary School, Jayanagar',
        'St. Joseph Higher Secondary School, Ashok Nagar',
        'BMS College of Engineering, Basavanagudi',
        'BBMP Community Hall, Malleshwaram',
        'Government PU College, Rajajinagar',
        'National Public School, Indiranagar',
      ],
      coords: [12.9716, 77.5946],
    },
    {
      stateId: 'KA',
      district: 'Mysuru',
      names: [
        'Maharaja PU College, Jhansi Lakshmi Bai Road',
        'Government Girls High School, Saraswathipuram',
        'City Central Library Hall, Chamarajapuram',
        'St. Philomena High School, Bannimantap',
      ],
      coords: [12.2958, 76.6394],
    },
    {
      stateId: 'MH',
      district: 'Mumbai City',
      names: [
        'Elphinstone Technical High School, Dhobi Talao',
        'St. Xavier College Room 12, Fort',
        'Municipal School, Colaba Causeway',
        'Government Colony Primary School, Bandra East',
        'Dadar Parsee Youths Assembly High School',
      ],
      coords: [18.9220, 72.8347],
    },
    {
      stateId: 'UP',
      district: 'Lucknow',
      names: [
        'Colvin Taluqdars College, University Road',
        'Government Jubilee Inter College, City Station Road',
        'St. Francis College Hall, Hazratganj',
        'Karamat Husain Girls PG College, Nishatganj',
        'Central Academy, Indira Nagar',
      ],
      coords: [26.8467, 80.9462],
    },
    {
      stateId: 'BR',
      district: 'Patna',
      names: [
        'Patna Collegiate School, Dariyapur',
        'Miller Higher Secondary School, Beer Chand Patel Marg',
        'Government Girls High School, Gardanibagh',
        'B.N. College Campus, Ashok Rajpath',
      ],
      coords: [25.5941, 85.1376],
    },
    {
      stateId: 'WB',
      district: 'Kolkata',
      names: [
        'Hare School, College Street',
        'Hindu School, Bankim Chatterjee Street',
        'Bethune Collegiate School, Bidhan Sarani',
        'South Point High School, Ballygunge Place',
        'Ballygunge Government High School',
      ],
      coords: [22.5726, 88.3639],
    },
    {
      stateId: 'TN',
      district: 'Chennai',
      names: [
        'Presidency Girls Higher Secondary School, Egmore',
        'Madras Christian College Higher Secondary School, Chetpet',
        'Corporation Model School, T. Nagar',
        'St. Bede Anglo Indian Higher Secondary School, Santhome',
        'Lady Andal School, Harrington Road',
      ],
      coords: [13.0827, 80.2707],
    },
    {
      stateId: 'DL',
      district: 'New Delhi',
      names: [
        'Atal Adarsh Bengali Balika Vidyalaya, Gole Market',
        'Sarvodaya Kanya Vidyalaya, Pandara Road',
        'NDMC Community Centre, Babar Road',
        'Govt. Boys Senior Secondary School, Connaught Place',
      ],
      coords: [28.6139, 77.2090],
    },
    {
      stateId: 'GJ',
      district: 'Ahmedabad',
      names: [
        'Diwan Ballubhai High School, Kankaria',
        'C.N. Vidyalaya Campus, Ambawadi',
        'St. Xavier High School, Mirzapur',
        'Government Polytechnic, Panjrapole',
      ],
      coords: [23.0225, 72.5714],
    },
    {
      stateId: 'KL',
      district: 'Thiruvananthapuram',
      names: [
        'SMV Model Higher Secondary School, Overbridge',
        'Government Model Boys Higher Secondary School, Thycaud',
        'Cotton Hill Girls Higher Secondary School, Vazhuthacaud',
        'Holy Angels Convent High School, Vanchiyoor',
      ],
      coords: [8.5241, 76.9366],
    },
    {
      stateId: 'TS',
      district: 'Hyderabad',
      names: [
        'All Saints High School, Gunfoundry',
        'Government City College, High Court Road',
        'St. George Grammar School, Abids',
        'Aliya High School, Nizam College Road',
      ],
      coords: [17.3850, 78.4867],
    },
    {
      stateId: 'RJ',
      district: 'Jaipur',
      names: [
        'Maharaja Sawai Man Singh Vidyalaya, Rambagh',
        'Government Higher Secondary School, Johari Bazar',
        'St. Xavier Senior Secondary School, Bhagwan Das Road',
        'Kanoria PG Mahila Mahavidyalaya, JLN Marg',
      ],
      coords: [26.9124, 75.7873],
    },
    {
      stateId: 'AS',
      district: 'Kamrup Metropolitan',
      names: [
        'Cotton Collegiate Government Higher Secondary School, Panbazar',
        'Don Bosco High School, Panbazar',
        'Guwahati High School, Latasil',
        'TC Government Girls Higher Secondary School, Uzanbazar',
      ],
      coords: [26.1445, 91.7362],
    },
  ];

  for (const group of BOOTH_DATA) {
    for (let i = 0; i < group.names.length; i++) {
      boothCount++;
      const isAccessible = boothCount % 5 !== 0; // 80% accessible
      const latOffset = ((boothCount * 17) % 50 - 25) / 1000;
      const lngOffset = ((boothCount * 23) % 50 - 25) / 1000;

      booths.push({
        id: `booth-sample-${boothCount.toString().padStart(3, '0')}`,
        name: group.names[i],
        stateId: group.stateId,
        district: group.district,
        address: `${group.names[i]}, Ward ${10 + (boothCount % 40)}, ${group.district}`,
        isAccessible,
        latitude: +(group.coords[0] + latOffset).toFixed(4),
        longitude: +(group.coords[1] + lngOffset).toFixed(4),
        isSample: true,
      });
    }
  }

  return booths;
}

// ── Main Seed Execution ───────────────────────────────────────
async function main() {
  console.log('--- ChunavSaathi Demo Data Seeder ---');
  console.log('Generating synthetic records...');

  const complaints = generateComplaints();
  const booths = generateBooths();

  console.log(`Generated ${complaints.length} synthetic complaints across ${STATES.length} states.`);
  console.log(`Generated ${booths.length} synthetic booths across ${STATES.length} states.`);

  const db = getAdminFirestore();

  console.log('Writing complaints to Firestore "complaints" collection...');
  let batch = db.batch();
  let count = 0;

  for (const c of complaints) {
    const docRef = db.collection('complaints').doc(c.id);
    batch.set(docRef, c);
    count++;
    if (count % 400 === 0) {
      await batch.commit();
      batch = db.batch();
      console.log(`Committed batch of complaints (progress: ${count}/${complaints.length})`);
    }
  }
  if (count % 400 !== 0) {
    await batch.commit();
  }
  console.log(`Successfully committed all ${complaints.length} complaints.`);

  console.log('Writing booths to Firestore "booths" collection...');
  batch = db.batch();
  count = 0;

  for (const b of booths) {
    const docRef = db.collection('booths').doc(b.id);
    batch.set(docRef, b);
    count++;
    if (count % 400 === 0) {
      await batch.commit();
      batch = db.batch();
      console.log(`Committed batch of booths (progress: ${count}/${booths.length})`);
    }
  }
  if (count % 400 !== 0) {
    await batch.commit();
  }
  console.log(`Successfully committed all ${booths.length} booths.`);

  console.log('Demo seed completed successfully! All records tagged with isSample: true.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Seeding encountered an error:', err);
  process.exit(1);
});
