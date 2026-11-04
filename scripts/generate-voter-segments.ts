import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

type State = { id: string };
type LanguageMap = Record<string, string[]>;
type DimensionCell = {
  ageBand: string;
  gender: string;
  incomeBand: string;
  languageGroup: string;
  areaType: string;
  count: number;
};

const ageBands = ['18-19', '20-29', '30-39', '40-49', '50-59', '60+'];
const genders = ['female', 'male'];
const incomeBands = ['low', 'lower-middle', 'middle', 'upper'];
const areaTypes = ['urban', 'rural'];

function createRandom(seedText: string) {
  let seed = 2166136261;
  for (const character of seedText) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  }
  return () => {
    seed += 0x6d2b79f5;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function distribute(total: number, weights: number[]): number[] {
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) => (total * weight) / weightTotal);
  const allocated = exact.map(Math.floor);
  const remainder = total - allocated.reduce((sum, count) => sum + count, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - allocated[index] }))
    .sort((left, right) => right.fraction - left.fraction || left.index - right.index);
  for (let index = 0; index < remainder; index++) allocated[order[index].index] += 1;
  return allocated;
}

async function main() {
  const root = process.cwd();
  const states = JSON.parse(await readFile(resolve(root, 'demo-data/states.json'), 'utf8')) as State[];
  const languages = JSON.parse(
    await readFile(resolve(root, 'data/state-languages.json'), 'utf8')
  ) as LanguageMap;
  const stateIds = new Set(states.map((state) => state.id));

  if (states.some((state) => !Array.isArray(languages[state.id]) || languages[state.id].length === 0)) {
    throw new Error('Every reference state must have at least one curated language group.');
  }
  if (Object.keys(languages).some((stateId) => !stateIds.has(stateId))) {
    throw new Error('The language map contains a state ID that is not in the reference states.');
  }

  const stateRecords = states.map((state) => {
    const random = createRandom(`chunavsaathi-voter-segments-v1:${state.id}`);
    const languageGroups = languages[state.id];
    const totalCount = 50000 + Math.floor(random() * 70001);
    const cells: Array<Omit<DimensionCell, 'count'> & { weight: number }> = [];
    for (const ageBand of ageBands) {
      for (const gender of genders) {
        for (const incomeBand of incomeBands) {
          for (const languageGroup of languageGroups) {
            for (const areaType of areaTypes) {
              cells.push({
                ageBand,
                gender,
                incomeBand,
                languageGroup,
                areaType,
                weight: 0.25 + random(),
              });
            }
          }
        }
      }
    }

    const counts = distribute(totalCount, cells.map((cell) => cell.weight));
    return {
      stateId: state.id,
      synthetic: true,
      totalCount,
      languageGroups,
      records: cells.map((cell, index) => [
        ageBands.indexOf(cell.ageBand),
        genders.indexOf(cell.gender),
        incomeBands.indexOf(cell.incomeBand),
        languageGroups.indexOf(cell.languageGroup),
        areaTypes.indexOf(cell.areaType),
        counts[index],
        1,
      ]),
    };
  });

  const output = {
    schemaVersion: 1,
    synthetic: true,
    generatedBy: 'scripts/generate-voter-segments.ts',
    generatedAt: 'deterministic',
    description: 'Illustrative synthetic aggregates; not real voter statistics.',
    dimensions: {
      ageBand: ageBands,
      gender: genders,
      incomeBand: incomeBands,
      areaType: areaTypes,
    },
    states: stateRecords,
  };

  const outputDirectory = resolve(root, 'data');
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(
    resolve(outputDirectory, 'voter-segments.json'),
    `${JSON.stringify(output)}\n`,
    'utf8'
  );
  console.log(`Generated deterministic synthetic segments for ${stateRecords.length} states.`);
}

main().catch((error: unknown) => {
  console.error('Could not generate synthetic voter segments:', error);
  process.exitCode = 1;
});
