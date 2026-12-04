/** @jsxImportSource @0001-labs/docs-kit */
import SourceLink from '@0001-labs/docs-kit/layout/SourceLink';

export default function MyHeader() {
  return <><a slot="brand" class="ds-button" href="/">Drag</a>{" "}<SourceLink slot="actions" href="https://github.com/0001-labs/Drag" />{" "}</>;
}
