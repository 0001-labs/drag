/// <reference types="vite/client" />

declare module 'virtual:example-code' {
  const code: Record<string, import('@0001-labs/docs-kit').Component>;
  export const sources: Record<string, string>;
  export default code;
}
