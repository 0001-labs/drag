import type { BehaviourKey } from './behaviours';

export type Engine = 'sortable' | 'grid' | 'tiles' | 'element' | 'elements';

export type Example = {
  slug: string;
  title: string;
  line: string;
  wide?: boolean;
  uses: readonly Engine[];
  does: readonly BehaviourKey[];
  how: readonly (readonly [string, string])[];
};

export type Group = { id: string; title: string; line: string; examples: readonly Example[] };

const lift = ['Space, arrows, Space', 'Lifts, moves and drops with the keyboard. Escape puts it back.'] as const;

export const groups: readonly Group[] = [
  {
    id: 'page', title: 'A whole page', line: 'Most of what follows, working together.',
    examples: [
      { slug: 'editor', title: 'Page editor', line: 'Order, columns, spacing, sizes and selection on one page.', wide: true, uses: ['sortable', 'grid'], does: ['room', 'beside', 'column', 'along', 'together', 'copy', 'marquee', 'spacer', 'linked', 'edge', 'shape', 'divide'], how: [['Drag a block', 'Up, down or into another column. Near the side of a block, the row splits.'], ['Drag across the empty page', 'Selects what the box touches. Drag one of them and they all come.'], ['Drag a gap', 'Between blocks, between columns or at the edge of a section.'], ['Drag the edge or corner of a picture', 'The size shows as you pull.'], ['Drag a name under Layers', 'The whole section moves.'], ['Drag from Add', 'A new block lands where you let go.'], ['Double-click a text', 'Write in place.'], ['Command and Z, or Undo', 'One step back. Hold Shift to go forward.'], lift] },
    ],
  },
  {
    id: 'space', title: 'Space', line: 'Gaps and padding are handles too.',
    examples: [
      { slug: 'page-spacing', title: 'Page spacing', line: 'Pull the space between headline, picture and text.', wide: true, uses: ['grid'], does: ['spacer'], how: [['Drag a gap', 'The space follows the pointer and lands on whole twenties.'], ['Drag the edge of the page', 'Top and bottom change together, and so do the sides.'], ['Arrows, Shift and arrows', '20 or 40 at a time. Home closes the gap.'], ['Double-click', 'Back to where it started.']] },
      { slug: 'card-spacing', title: 'Cards and columns', line: 'One pull respaces every card in the row.', uses: ['grid'], does: ['linked'], how: [['Drag between two cards', 'The column gap opens evenly on both sides.'], ['Drag inside a card', 'Label, title and footer move apart in all three.'], ['Double-click', 'Back to where it started.']] },
      { slug: 'stat-spacing', title: 'Figures', line: 'Set the air around a number.', uses: ['grid'], does: ['linked'], how: [['Drag above or below a figure', 'Every figure in the row keeps the same distance.'], ['Drag between figures', 'The columns move apart.'], ['Escape while dragging', 'The old value returns.']] },
    ],
  },
  {
    id: 'size', title: 'Size', line: 'Edges and corners, with the number in view.',
    examples: [
      { slug: 'image-resize', title: 'Picture in a text', line: 'The text makes way as the picture grows.', wide: true, uses: ['grid'], does: ['edge', 'shape'], how: [['Drag the corner', 'Keeps the shape. Hold Shift to change both sides freely.'], ['Drag an edge', 'Changes only the width or only the height.'], ['Arrows on an edge', '20 at a time, 100 with Shift.'], ['Double-click', 'Back to its first size.']] },
      { slug: 'crop', title: 'Crop a print', line: 'Frame it on the left, see the print on the right.', wide: true, uses: ['grid'], does: ['crop'], how: [['Drag a side or a corner', 'The part outside goes dark.'], ['Drag the middle', 'Moves the frame without changing its size.'], ['Choose a shape', 'Corners keep it from then on.'], ['Arrows', 'Move the frame or a side by one percent.']] },
      { slug: 'panes', title: 'Split panes', line: 'Folders, messages and a log that share one window.', uses: ['grid'], does: ['divide'], how: [['Drag a divider', 'Both sides share the room, down to a least width.'], ['Push the folders almost shut', 'They fold away.'], ['Enter on a divider', 'Folds and unfolds.'], ['Double-click', 'Back to the first width.']] },
      { slug: 'columns', title: 'Table columns', line: 'Widen a column at its edge, move it by its name.', uses: ['sortable', 'grid'], does: ['edge', 'along'], how: [['Drag the edge of a heading', 'Only that column changes.'], ['Drag a heading', 'The whole column moves.'], lift] },
    ],
  },
  {
    id: 'order', title: 'Order', line: 'Lists, boards and pages that sort themselves out.',
    examples: [
      { slug: 'board', title: 'Board', line: 'Cards between columns, and columns by their name.', wide: true, uses: ['sortable'], does: ['room', 'along'], how: [['Drag a card', 'The others move once, straight to their new place.'], ['Drag a column by its name', 'The whole column moves.'], lift] },
      { slug: 'sortable', title: 'Set list', line: 'Move a song and every start time follows.', uses: ['sortable'], does: ['room'], how: [['Drag a song', 'Between the set and the encore.'], ['On a phone, hold a song', 'It lifts, and a quick swipe still scrolls.'], lift] },
      { slug: 'home', title: 'Lists and folders', line: 'Drop one list on another to make a folder.', uses: ['sortable'], does: ['room', 'folder', 'together'], how: [['Drop a list on a list', 'They become a folder.'], ['Click to select, then drag', 'The whole selection moves together.'], ['Drag the last list out', 'The folder is gone.'], lift] },
      { slug: 'outline', title: 'Table of contents', line: 'A chapter carries its sections. Drop on one to go inside.', uses: ['sortable'], does: ['room', 'nest', 'along'], how: [['Drag a chapter', 'Its sections come along, and the numbers follow.'], ['Drop on the middle of a chapter', 'It goes inside.'], ['Alt and left or right', 'Moves a chapter out or in.'], lift] },
      { slug: 'toolbar', title: 'Your own toolbar', line: 'Drag in what you use, drag out what you do not.', uses: ['sortable'], does: ['room'], how: [['Drag from the tray', 'The toolbar makes room.'], ['Drag back to the tray', 'The tray stays still and keeps its order.'], ['Click something in the tray', 'It goes at the end of the toolbar.']] },
      { slug: 'slides', title: 'Storyboard', line: 'A strip that only moves sideways.', wide: true, uses: ['sortable'], does: ['rail'], how: [['Drag a frame', 'It stays in the strip, and the strip scrolls at its ends.'], lift] },
      { slug: 'live-demo', title: 'HTML list', line: 'Three tags and no setup.', uses: ['elements'], does: ['line'], how: [['Drag a line by its handle', 'The browser’s own drag and drop.'], ['Arrows on a handle', 'Move the line at once. Home and End go to the ends.']] },
      { slug: 'keyboard-reorder', title: 'Without a pointer', line: 'Buttons and keys, and the words a screen reader hears.', uses: ['elements'], does: ['keys'], how: [['Press Up or Down', 'The choice moves one place.'], ['Arrows on a handle', 'The same, from the keyboard.'], ['Read the last line', 'It is what a screen reader says.']] },
    ],
  },
  {
    id: 'place', title: 'Place', line: 'Anywhere on a surface, square by square or free.',
    examples: [
      { slug: 'wall', title: 'Picture wall', line: 'A picture lands on squares and pushes the rest down.', wide: true, uses: ['grid'], does: ['push'], how: [['Drag a picture', 'An outline shows where it will land.'], ['Drop it on another', 'The other one moves down.'], ['Enter, arrows, Enter', 'The same with the keyboard.']] },
      { slug: 'poster', title: 'Poster', line: 'Move, size and turn, with guides that hold on.', wide: true, uses: ['grid'], does: ['guide', 'shape', 'turn'], how: [['Drag a layer', 'It holds on to edges and centres. Alt lets go.'], ['Drag the corner', 'Sizes it from its centre.'], ['Drag the round handle', 'Turns it. Shift turns in steps of 15.'], ['Arrows', 'Nudge by one, or by ten with Shift.']] },
      { slug: 'grid', title: 'Floor plan', line: 'Furnish a room square by square.', uses: ['grid'], does: ['copy', 'square', 'remove'], how: [['Drag from the shelf', 'A new piece lands in the room.'], ['Drag it out of the room', 'It is gone.'], ['Double-click or R', 'Turns it a quarter.'], ['Enter, arrows, Enter', 'Moves it with the keyboard.']] },
      { slug: 'diagram', title: 'Diagram', line: 'Boxes on squares, joined by arrows.', wide: true, uses: ['grid'], does: ['square', 'connect'], how: [['Drag a box', 'Its arrows follow.'], ['Drag from the dot to another box', 'Joins them. Do it again to part them.'], ['Drag the corner', 'Sizes the box.'], ['Enter, arrows, Enter', 'Moves it with the keyboard.']] },
      { slug: 'tiles', title: 'Tiles', line: 'Push the others aside, or swap two.', uses: ['tiles'], does: ['push', 'swap'], how: [['Drag a tile', 'The others make way.'], ['Hold Shift, or choose Swap', 'Two tiles trade places.'], ['Arrows on a tile', 'Move it one place.']] },
    ],
  },
  {
    id: 'time', title: 'Time and value', line: 'Clips, hours, knobs and sheets.',
    examples: [
      { slug: 'timeline', title: 'Film timeline', line: 'Move and trim clips under the playhead.', wide: true, uses: ['grid'], does: ['fit', 'trim', 'value'], how: [['Drag a clip', 'In time and between tracks. It lands against its neighbour.'], ['Drag the end of a clip', 'Trims it.'], ['Drag along the ruler', 'The picture follows the playhead.'], ['Arrows on the playhead', 'One frame at a time, ten with Shift.']] },
      { slug: 'week', title: 'Week', line: 'Plans that move and stretch by the quarter.', wide: true, uses: ['grid'], does: ['square', 'edge', 'draw'], how: [['Drag a plan', 'To another hour or another day.'], ['Drag its lower edge', 'It lasts longer.'], ['Drag on an empty hour', 'A new plan.'], ['Enter, arrows, Enter', 'Moves it with the keyboard.']] },
      { slug: 'mixer', title: 'Knobs and faders', line: 'The same hand, turned into values.', uses: ['grid'], does: ['value'], how: [['Drag a knob up or down', 'Shift makes it five times finer.'], ['Drag the tempo', 'One beat for every pixel.'], ['Double-click', 'Back to the middle.']] },
      { slug: 'swipe', title: 'Swipes and sheets', line: 'Rows that slide away and a sheet that knows three heights.', uses: ['grid'], does: ['swipe', 'stop'], how: [['Swipe right or left', 'Done, or put away. Let go early and it slides back.'], ['Drag the sheet', 'It settles at the nearest height, or where a flick sends it.'], ['Arrows on the sheet’s handle', 'Go to the next height.']] },
    ],
  },
  {
    id: 'choose', title: 'Choose and drop', line: 'Many at once, and things from outside the page.',
    examples: [
      { slug: 'marquee', title: 'Contact sheet', line: 'Draw around the good ones, then carry them off.', wide: true, uses: ['grid'], does: ['marquee', 'together'], how: [['Drag across the sheet', 'Everything the box touches is chosen.'], ['Hold Shift', 'Adds to what is chosen.'], ['Drag a chosen frame', 'They all go to the tray.'], ['Space, then Enter', 'Chooses with the keyboard, then sends to the tray.']] },
      { slug: 'files', title: 'Files into a letter', line: 'Drop files from your desk, or from the shelf.', wide: true, uses: ['element'], does: ['line'], how: [['Drag from the shelf', 'A line shows where it will go.'], ['Drop your own files', 'They stay in this tab. Nothing is sent.'], ['Enter on a file', 'Adds it at the end.']] },
    ],
  },
];

export const helpers = ['hand', 'linked', 'marquee', 'dom', 'grid', 'order'] as const;

export const examples: readonly Example[] = groups.flatMap((group) => group.examples);
