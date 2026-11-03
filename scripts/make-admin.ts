/* ──────────────────────────────────────────────────────────────
 * Make Admin CLI Script
 * Assigns admin role via Firebase Auth custom claims: { role: 'admin' }
 * Usage: npm run make-admin -- <email>
 * ────────────────────────────────────────────────────────────── */

import * as fs from 'fs';
import * as path from 'path';
import { getAdminAuth, getAdminFirestore } from '../src/lib/firebase-admin';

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

async function main() {
  const args = process.argv.slice(2);
  const email = args[0]?.trim();

  if (!email || !email.includes('@')) {
    console.error('Usage: npm run make-admin -- <email>');
    console.error('Example: npm run make-admin -- admin@example.com');
    process.exit(1);
  }

  console.log(`Setting admin role custom claims for user: ${email}...`);

  const auth = getAdminAuth();
  const db = getAdminFirestore();

  try {
    const user = await auth.getUserByEmail(email);
    await auth.setCustomUserClaims(user.uid, { role: 'admin' });
    console.log(`Successfully set custom claims { role: 'admin' } on user uid: ${user.uid}`);

    // Update user profile document in Firestore as well
    const userRef = db.collection('users').doc(user.uid);
    await userRef.set(
      {
        role: 'admin',
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    console.log(`Updated Firestore document /users/${user.uid} with role: admin`);
    console.log('Admin provisioning complete.');
    process.exit(0);
  } catch (err: unknown) {
    console.error('Failed to set admin role:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

main();
