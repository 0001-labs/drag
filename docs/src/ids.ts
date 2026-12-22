import { readFileSync } from 'node:fs';
import { readDirectory } from '@0001-labs/id-1';

const directory = readDirectory(readFileSync(new URL('../../.id', import.meta.url), 'utf8'));
const codes = new Map((directory.allocations ?? []).filter((entry) => entry.namespace === 'DR').map((entry) => [entry.key, entry.code]));

export const exampleId = (slug: string): string | undefined => codes.get(`example-${slug}`);
