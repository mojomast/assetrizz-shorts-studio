# TV Producer UX notes

- [W3C slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/): keep seeking on a native range input for arrow/Home/End navigation and announce elapsed and total time. Line timestamps and shot buttons provide direct access without dragging.
- [WCAG 2.2: Dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html): both screenplay and playlist ordering use named up/down buttons, operable by touch or keyboard. Speaker names supplement the timeline colors.
- Preview uses the selected station's branding even when the episode isn't scheduled. Duplicating or starting from a recipe creates an independent draft; use **Stations & playlists** to schedule it. A new station starts with the selected episode. **Save changes** publishes edited episodes and stations together, using the loaded revision. Conflicts leave local edits available to copy before reloading.
