import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { DictEntry } from '../src/shared/dictionary';
import { dedupeByName } from './lib/candidates';
import {
  needsReview,
  parseReadings,
  serializeReadings,
  updateReadings,
  type ReadingRow,
  type Tokenize,
} from './lib/readings';
import { PATHS } from './config';

// kuromoji は CommonJS で、ESM からは default にまとめて見える。型は名前つきの書き方なので、require で読む。
const kuromoji = createRequire(import.meta.url)(
  '@sglkc/kuromoji',
) as typeof import('@sglkc/kuromoji');

function createTokenize(): Promise<Tokenize> {
  return new Promise((resolve, reject) => {
    kuromoji.builder({ dicPath: 'node_modules/@sglkc/kuromoji/dict' }).build((error, tokenizer) => {
      if (error) {
        reject(error);
        return;
      }
      resolve((text) =>
        tokenizer
          .tokenize(text)
          .map((token) => ({ surface: token.surface_form, reading: token.reading || null })),
      );
    });
  });
}

async function readExisting(): Promise<ReadingRow[]> {
  try {
    return parseReadings(await readFile(PATHS.readings, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

const candidates = dedupeByName(
  (JSON.parse(await readFile(PATHS.candidates, 'utf8')) as { entries: DictEntry[] }).entries,
);
const rows = updateReadings(await readExisting(), candidates, await createTokenize());
await writeFile(PATHS.readings, serializeReadings(rows));

const drafts = rows.filter((row) => row.status === 'draft').length;
const targets = candidates.filter((entry) => needsReview(entry.name)).length;
console.log(`確認が必要な名称: ${targets} 件 / 読みの行: ${rows.length} 行 (未確認 ${drafts} 行)`);
console.log(`${PATHS.readings} の読みを直し、確認できた行の status を ok にする。`);
