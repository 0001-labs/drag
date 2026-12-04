/** @jsxImportSource @0001-labs/docs-kit */
import { type Ctx } from '@0001-labs/docs-kit/jsx-runtime';
import { assets } from '@0001-labs/docs-kit';
import DocPage from '@0001-labs/docs-kit/layout/DocPage';
import MarkdownContent from './components/MarkdownContent';
import MyHead from './components/MyHead';
import MyHeader from './components/MyHeader';
import MySidebar from './components/MySidebar';
import PageFrame from './components/PageFrame';
import TwoColumnContent from './components/TwoColumnContent';

const files = assets(import.meta.url, { styles: ['./styles/custom.css'] });

export default function DragDocPage(ctx: Ctx) {
  ctx.use(files);
  return <DocPage components={{ Head: MyHead, Header: MyHeader, Sidebar: MySidebar, PageFrame, TwoColumnContent, MarkdownContent }}>{ctx.props.children}</DocPage>;
}
