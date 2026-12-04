/** TSV を行と列に分ける。空行と、`#` で始まる行は読み飛ばす。 */
export function parseTsv(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '' && !line.startsWith('#'))
    .map((line) => line.split('\t'));
}

/** 行と列から TSV を作る。セルにタブや改行があるとエラーにする。 */
export function serializeTsv(rows: readonly (readonly string[])[]): string {
  const lines = rows.map((cells) => {
    for (const cell of cells) {
      if (/[\t\r\n]/.test(cell)) throw new Error(`セルにタブか改行があります: ${cell}`);
    }
    return cells.join('\t');
  });
  return `${lines.join('\n')}\n`;
}
