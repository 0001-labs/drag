/** @jsxImportSource @0001-labs/docs-kit */
import { type Ctx } from '@0001-labs/docs-kit/jsx-runtime';
import { assets } from '@0001-labs/docs-kit';
import { Head as Default } from '@0001-labs/docs-kit/layout/DocPage';

import { execFileSync } from 'node:child_process';

const fontsOrigin = 'https://designsystem1.com';
const licensedFonts = `${fontsOrigin}/ds1/licensed/v1/fonts.css`;
const files = assets(import.meta.url, { scripts: ["./MyHead.client.ts"] });

export default function MyHead(ctx: Ctx) {
  ctx.use(files);
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: new URL('../../../', import.meta.url), encoding: 'utf8' }).trim();
  return <><Default><ctx.Slot /></Default>{" "}<meta name="drag-revision" content={revision} />{" "}<link rel="stylesheet" href="/one.css" />{" "}<link rel="stylesheet" href="/prose.css" />{" "}<link rel="stylesheet" href="/controls.css" />{" "}<link rel="preconnect" href={fontsOrigin} crossorigin="" />{" "}<link rel="stylesheet" href={licensedFonts} media="print" onload="this.media='all'" />{" "}</>;
}
