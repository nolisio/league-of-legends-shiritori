import { readFile, writeFile } from 'node:fs/promises';
import type { DictEntry } from '../src/shared/dictionary';
import { buildRows, formatListFile, formatReport } from './lib/build';
import { parseCurated } from './lib/curated';
import { parseReadings } from './lib/readings';
import { PATHS } from './config';

const strict = process.argv.includes('--strict');

const source = JSON.parse(await readFile(PATHS.candidates, 'utf8')) as {
  ddragonVersion: string;
  entries: DictEntry[];
};
const result = buildRows({
  candidates: source.entries,
  readings: parseReadings(await readFile(PATHS.readings, 'utf8')),
  curated: parseCurated(await readFile(PATHS.curated, 'utf8')),
});

await writeFile(PATHS.dictionary, formatListFile('rows', source.ddragonVersion, result.rows));
console.log(formatReport(result.report));
console.log(`辞書: ${result.rows.length} 行 → ${PATHS.dictionary}`);

for (const error of result.errors) console.error(`エラー: ${error}`);
if (result.errors.length > 0) process.exit(1);
if (strict && result.unverified.length > 0) {
  console.error(`未確認の名称が ${result.unverified.length} 件あります。公開できません。`);
  process.exit(1);
}
