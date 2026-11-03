import { states } from '@/lib/data';
import type { UserProfile } from '@/types';

type ProfileLanguage = UserProfile['language'];

export interface ProfileUpdateInput {
  displayName?: string | null;
  stateId?: string | null;
  constituency?: string | null;
  language?: ProfileLanguage;
  epicNumber?: string | null;
}

const allowedFields = ['displayName', 'stateId', 'constituency', 'language', 'epicNumber'];

export function parseProfileUpdate(value: unknown): { data: ProfileUpdateInput; error: null } | { data: null; error: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { data: null, error: 'Please provide valid profile details.' };
  }
  const body = value as Record<string, unknown>;
  const keys = Object.keys(body);
  if (!keys.length || keys.some((key) => !allowedFields.includes(key))) {
    return { data: null, error: 'The profile update includes unsupported fields.' };
  }

  const data: ProfileUpdateInput = {};
  if ('displayName' in body) {
    if (body.displayName !== null && (typeof body.displayName !== 'string' || body.displayName.trim().length > 100)) {
      return { data: null, error: 'Name must be 100 characters or fewer.' };
    }
    data.displayName = typeof body.displayName === 'string' ? body.displayName.trim() || null : null;
  }
  if ('stateId' in body) {
    if (body.stateId !== null && (typeof body.stateId !== 'string' || !states.some((state) => state.id === body.stateId))) {
      return { data: null, error: 'Please choose a valid state or union territory.' };
    }
    data.stateId = typeof body.stateId === 'string' ? body.stateId : null;
  }
  if ('constituency' in body) {
    if (body.constituency !== null && (typeof body.constituency !== 'string' || body.constituency.trim().length > 120)) {
      return { data: null, error: 'Constituency must be 120 characters or fewer.' };
    }
    data.constituency = typeof body.constituency === 'string' ? body.constituency.trim() || null : null;
  }
  if ('language' in body) {
    if (body.language !== 'en' && body.language !== 'hi' && body.language !== 'kn') {
      return { data: null, error: 'Please choose a supported language.' };
    }
    data.language = body.language;
  }
  if ('epicNumber' in body) {
    if (body.epicNumber !== null && (typeof body.epicNumber !== 'string' || !/^[A-Z]{3}[0-9]{7}$/.test(body.epicNumber))) {
      return { data: null, error: 'EPIC must use the 3-letter and 7-digit format.' };
    }
    data.epicNumber = typeof body.epicNumber === 'string' ? body.epicNumber : null;
  }
  return { data, error: null };
}
