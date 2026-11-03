import { states } from '@/lib/data';
import type { ComplaintCategory } from '@/types';

export const complaintCategories: ComplaintCategory[] = [
  'booth-issue',
  'voter-id',
  'intimidation',
  'misinformation',
  'accessibility',
  'other',
];

export interface ComplaintInput {
  category: ComplaintCategory;
  stateId: string;
  district: string;
  description: string;
}

export function parseComplaintInput(value: unknown): { data: ComplaintInput; error: null } | { data: null; error: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { data: null, error: 'Please provide valid complaint details.' };
  }
  const body = value as Record<string, unknown>;
  const keys = Object.keys(body);
  if (keys.some((key) => !['category', 'stateId', 'district', 'description'].includes(key))) {
    return { data: null, error: 'The complaint includes unsupported fields.' };
  }
  if (typeof body.category !== 'string' || !complaintCategories.includes(body.category as ComplaintCategory)) {
    return { data: null, error: 'Please choose a valid complaint category.' };
  }
  if (typeof body.stateId !== 'string' || !states.some((state) => state.id === body.stateId)) {
    return { data: null, error: 'Please choose a valid state or union territory.' };
  }
  if (typeof body.district !== 'string' || !body.district.trim() || body.district.trim().length > 100) {
    return { data: null, error: 'Enter a district name under 100 characters.' };
  }
  if (typeof body.description !== 'string' || body.description.trim().length < 10 || body.description.trim().length > 5000) {
    return { data: null, error: 'Describe the issue in 10 to 5,000 characters.' };
  }
  return {
    data: {
      category: body.category as ComplaintCategory,
      stateId: body.stateId,
      district: body.district.trim(),
      description: body.description.trim(),
    },
    error: null,
  };
}
