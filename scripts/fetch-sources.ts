import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { DictEntry } from '../src/shared/dictionary';
import { dedupeByName, mergeSnapshots } from './lib/candidates';
import { formatListFile } from './lib/build';
import {
  extractAugments,
  extractChampionData,
  extractItems,
  extractRunes,
  extractSummonerSpells,
  type AugmentSource,
  type ChampionFullSource,
  type ItemSource,
  type RunesSource,
  type SummonerSource,
} from './lib/extract';
import { DATA_DRAGON_VERSION, PATHS, sourceUrls } from './config';

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`取得できません (${response.status}): ${url}`);
  return response.text();
}

async function readPrevious(): Promise<DictEntry[]> {
  try {
    const text = await readFile(PATHS.candidates, 'utf8');
    return (JSON.parse(text) as { entries: DictEntry[] }).entries;
  } catch {
    return [];
  }
}

const version = process.argv[2] ?? DATA_DRAGON_VERSION;
await mkdir(PATHS.raw, { recursive: true });

const raw: Record<string, string> = {};
for (const [file, url] of Object.entries(sourceUrls(version))) {
  console.log(`取得: ${url}`);
  raw[file] = await download(url);
  await writeFile(`${PATHS.raw}/${file}`, raw[file]);
}

const parse = <T>(file: string): T => JSON.parse(raw[file] ?? '') as T;
const fresh = [
  ...extractChampionData(parse<ChampionFullSource>('championFull.json'), version),
  ...extractItems(parse<ItemSource>('item.json'), version),
  ...extractRunes(parse<RunesSource>('runesReforged.json')),
  ...extractSummonerSpells(parse<SummonerSource>('summoner.json'), version),
  ...extractAugments(parse<AugmentSource>('arena.json')),
];

const merged = dedupeByName(mergeSnapshots(await readPrevious(), fresh));
await writeFile(PATHS.candidates, formatListFile('entries', version, merged));
console.log(`候補: ${merged.length} 件 (今回取り込み ${fresh.length} 件) → ${PATHS.candidates}`);
