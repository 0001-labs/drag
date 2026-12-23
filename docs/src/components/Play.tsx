/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import { assets } from '@0001-labs/design-system-1/docs-kit';

const files = assets(import.meta.url, { styles: ["../../../play/style.css"], scripts: ["./Play.client.ts"] });

export default function Play(ctx: Ctx) {
  ctx.use(files);
  return <><div class="play-host" data-play data-ds-not-prose></div>{" "}</>;
}
