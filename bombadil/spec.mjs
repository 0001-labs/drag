import { dragSpec } from './drag.mjs';

export { noUncaughtExceptions, noConsoleErrors } from './drag.mjs';

export const {
  items_survive_a_drag,
  focus_returns_after_keyboard_drag,
  drop_moves_once,
  drop_lands_where_reported,
  announcement_matches_drop,
  a_drag_always_ends,
  live_region_ready_before_it_speaks,
  key_repeat_is_ignored,
  every_key_is_answered,
  escape_stays_with_the_drag,
  context_menu_opens,
  release_click_is_swallowed,
  every_capture_ends,
  dragging_is_marked,
  modified_keys_pass_through,
  api_explains_itself,
  destroy_leaves_no_trace,
  keys_do_not_click,
  drop_is_offered_only_over_targets,
  sticky_targets_stay,
  drag_leaves_no_trace,
  live_regions_are_heard,
  handles_are_named_and_described,
  preview_matches_item,
  preview_is_on_top,
  no_sideways_page_scroll,
  no_unhandled_rejections,
  explore, carry,
} = dragSpec();
