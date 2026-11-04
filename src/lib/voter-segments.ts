import segmentData from '../../data/voter-segments.json';

export const AGE_BANDS = ['18-19', '20-29', '30-39', '40-49', '50-59', '60+'] as const;
export const INCOME_BANDS = ['low', 'lower-middle', 'middle', 'upper'] as const;
export const AREA_TYPES = ['urban', 'rural'] as const;
export const SEGMENT_METRICS = ['count', 'share'] as const;

export type AgeBand = (typeof AGE_BANDS)[number];
export type IncomeBand = (typeof INCOME_BANDS)[number];
export type AreaType = (typeof AREA_TYPES)[number];
export type SegmentMetric = (typeof SEGMENT_METRICS)[number];
export type SegmentDimension = 'ageBand' | 'incomeBand' | 'languageGroup' | 'areaType';
export type SegmentFilterKey = SegmentDimension | 'metric';

export interface VoterSegmentFilters {
  ageBand: AgeBand | '';
  incomeBand: IncomeBand | '';
  languageGroup: string;
  areaType: AreaType | '';
  metric: SegmentMetric;
}

export interface VoterSegmentCell {
  synthetic: boolean;
  ageBand: AgeBand;
  gender: 'female' | 'male';
  incomeBand: IncomeBand;
  languageGroup: string;
  areaType: AreaType;
  count: number;
}

export interface StateVoterSegments {
  synthetic: boolean;
  stateId: string;
  totalCount: number;
  records: VoterSegmentCell[];
}

interface VoterSegmentData {
  schemaVersion: number;
  synthetic: boolean;
  description: string;
  dimensions: {
    ageBand: AgeBand[];
    gender: Array<'female' | 'male'>;
    incomeBand: IncomeBand[];
    areaType: AreaType[];
  };
  states: Array<{
    stateId: string;
    synthetic: boolean;
    totalCount: number;
    languageGroups: string[];
    records: number[][];
  }>;
}

export const DEFAULT_SEGMENT_FILTERS: VoterSegmentFilters = {
  ageBand: '',
  incomeBand: '',
  languageGroup: '',
  areaType: '',
  metric: 'count',
};

export const SYNTHETIC_DATA_NOTICE = 'Illustrative synthetic data, not real voter statistics.';
export const SEGMENT_COLORS = ['#dbeafe', '#93c5fd', '#60a5fa', '#2563eb', '#1e3a8a'];

const data = segmentData as VoterSegmentData;

function dimensionValue<T extends string>(values: T[], index: number, dimension: string): T {
  const value = values[index];
  if (!value) throw new Error(`Synthetic segment data contains an invalid ${dimension} index.`);
  return value;
}

export const voterSegmentStates: StateVoterSegments[] = data.states.map((state) => ({
  stateId: state.stateId,
  synthetic: state.synthetic,
  totalCount: state.totalCount,
  records: state.records.map((record) => ({
    ageBand: dimensionValue(data.dimensions.ageBand, record[0], 'age band'),
    gender: dimensionValue(data.dimensions.gender, record[1], 'gender'),
    incomeBand: dimensionValue(data.dimensions.incomeBand, record[2], 'income band'),
    languageGroup: dimensionValue(state.languageGroups, record[3], 'language group'),
    areaType: dimensionValue(data.dimensions.areaType, record[4], 'area type'),
    count: record[5],
    synthetic: record[6] === 1,
  })),
}));
export const languageGroups = [...new Set(
  voterSegmentStates.flatMap((state) => state.records.map((record) => record.languageGroup))
)].sort((left, right) => left.localeCompare(right));

export type SegmentFilterAction =
  | { type: 'set'; key: SegmentFilterKey; value: string }
  | { type: 'reset' };

export function voterSegmentFilterReducer(
  filters: VoterSegmentFilters,
  action: SegmentFilterAction
): VoterSegmentFilters {
  if (action.type === 'reset') return DEFAULT_SEGMENT_FILTERS;
  if (action.key === 'ageBand') {
    return { ...filters, ageBand: AGE_BANDS.includes(action.value as AgeBand) ? action.value as AgeBand : '' };
  }
  if (action.key === 'incomeBand') {
    return { ...filters, incomeBand: INCOME_BANDS.includes(action.value as IncomeBand) ? action.value as IncomeBand : '' };
  }
  if (action.key === 'areaType') {
    return { ...filters, areaType: AREA_TYPES.includes(action.value as AreaType) ? action.value as AreaType : '' };
  }
  if (action.key === 'languageGroup') {
    return { ...filters, languageGroup: languageGroups.includes(action.value) ? action.value : '' };
  }
  return { ...filters, metric: SEGMENT_METRICS.includes(action.value as SegmentMetric) ? action.value as SegmentMetric : 'count' };
}

export function parseVoterSegmentFilters(params: Pick<URLSearchParams, 'get'>): VoterSegmentFilters {
  let filters = DEFAULT_SEGMENT_FILTERS;
  for (const [key, param] of [
    ['ageBand', 'age'],
    ['incomeBand', 'income'],
    ['languageGroup', 'language'],
    ['areaType', 'area'],
    ['metric', 'metric'],
  ] as const) {
    filters = voterSegmentFilterReducer(filters, {
      type: 'set',
      key,
      value: params.get(param) ?? '',
    });
  }
  return filters;
}

export function matchesSegmentFilters(
  record: VoterSegmentCell,
  filters: VoterSegmentFilters
): boolean {
  return (!filters.ageBand || record.ageBand === filters.ageBand)
    && (!filters.incomeBand || record.incomeBand === filters.incomeBand)
    && (!filters.languageGroup || record.languageGroup === filters.languageGroup)
    && (!filters.areaType || record.areaType === filters.areaType);
}

export function getStateSegmentMetrics(filters: VoterSegmentFilters) {
  return voterSegmentStates.map((state) => {
    const count = state.records.reduce(
      (total, record) => total + (matchesSegmentFilters(record, filters) ? record.count : 0),
      0
    );
    return {
      stateId: state.stateId,
      count,
      totalCount: state.totalCount,
      share: state.totalCount ? count / state.totalCount : 0,
      value: filters.metric === 'share' && state.totalCount ? count / state.totalCount : count,
    };
  });
}

export function getSegmentBreakdown(
  dimension: SegmentDimension,
  filters: VoterSegmentFilters,
  stateId?: string
): Array<{ key: string; count: number }> {
  const states = stateId ? voterSegmentStates.filter((state) => state.stateId === stateId) : voterSegmentStates;
  const counts = new Map<string, number>();
  for (const state of states) {
    for (const record of state.records) {
      if (!matchesSegmentFilters(record, filters)) continue;
      const key = record[dimension];
      counts.set(key, (counts.get(key) ?? 0) + record.count);
    }
  }
  return [...counts].map(([key, count]) => ({ key, count })).sort((left, right) => left.key.localeCompare(right.key));
}

export function getSegmentQuantileClasses(filters: VoterSegmentFilters): Map<string, number> {
  const ranked = getStateSegmentMetrics(filters)
    .sort((left, right) => left.value - right.value || left.stateId.localeCompare(right.stateId));
  const classes = new Map<string, number>();
  ranked.forEach((state, index) => {
    classes.set(state.stateId, Math.min(SEGMENT_COLORS.length - 1, Math.floor(index * SEGMENT_COLORS.length / ranked.length)));
  });
  return classes;
}

export function formatSegmentMetric(count: number, share: number, metric: SegmentMetric): string {
  return metric === 'share'
    ? new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 1 }).format(share)
    : new Intl.NumberFormat('en-IN').format(count);
}

export function validateVoterSegmentData(): string[] {
  const errors: string[] = [];
  if (data.schemaVersion !== 1 || data.synthetic !== true) errors.push('Dataset must be marked synthetic at schema version 1.');
  if (voterSegmentStates.length !== 36) errors.push(`Expected 36 states, found ${voterSegmentStates.length}.`);
  for (const state of voterSegmentStates) {
    const total = state.records.reduce((sum, record) => sum + record.count, 0);
    if (state.synthetic !== true || total !== state.totalCount) {
      errors.push(`${state.stateId} must be marked synthetic and its total must match cell counts.`);
    }
    if (state.records.some((record) => !Number.isInteger(record.count) || record.count < 0)) {
      errors.push(`${state.stateId} contains an invalid count.`);
    }
    if (state.records.some((record) => record.synthetic !== true)) {
      errors.push(`${state.stateId} contains a cell that is not marked synthetic.`);
    }
  }
  return errors;
}
