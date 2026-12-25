# Episode timeline

Open `/timeline.html` or `/timeline.html?episodeId=pilot` with a saved episode ID. Choose an episode and a preview station. The station supplies branding. **Save episode** publishes the edit everywhere that episode is used.

## Review and edit

- Play or pause with **Play** or Space outside form controls. Drag the ruler or use the keyboard-accessible scrub slider. The canvas uses `drawFrame` and playback uses `syncAudio` with the same episode clock. **WAV** toggles playback of attached recordings. Waveforms are decoded locally; silence after a short clip and cuts to a long clip follow the dialogue duration. Use the sound editor to attach recordings.
- Select a clip on a track or in the inspector list. **Go to start** seeks to the selection. Zoom changes pixels per second; **Fit** shows the full edit. Snap pulls a dragged edge or ruler position to a cut, graphic boundary or marker within eight pixels. Hold Alt to bypass snapping. Numeric fields bypass it too.
- **Dialogue:** drag a line onto another slot or change its one-based position. Drag its right edge or enter a duration (1–30 seconds). Lines are contiguous, so subsequent lines always shift on duration changes, insertions and deletions. Recordings, shot, acting and camera data travel with each line. Duplicate inserts after the selection. Keep 1–500 lines; duplicate recordings count toward the server's audio budget.
- **Graphics:** press **+ Graphic** at the playhead to add a lower third, or **Browse graphics** to choose from every type. Edit its copy in the inspector. The panel below the preview loops the graphic and sets its style, small label, icon and rows; **Change graphic** swaps the type and keeps your copy. **Opening sequence** inserts a three-card bumper, tonight card and title lower-third (five, four and four seconds). Move a cue or trim either edge. Use Start and Duration for precise timing. Overlaps stack visually; array order still determines which graphics air. Duplicate starts at the original end. Graphics and markers can remain beyond the episode end; playback stops at the final line.
- **Schedule shortcut:** **Schedule** opens Control room → Station programming with the current episode preselected. On an empty schedule it adds one reviewed draft weekly slot (Monday 18:00, 30 minutes) for that episode; nothing is saved until you press **Save programming**.
- **Markers:** press **+ Marker** or M outside inputs at the playhead, then type a label. Change the time by dragging or entering Start. Labels are production notes and do not appear on air.
- **Ripple graphics & markers** shifts unlocked entries starting at or after the edited line's old end by the change in duration on trim, duplicate or delete. Turning it off keeps absolute timing. Reordering lines leaves overlays at their absolute times. Locking a track blocks direct changes, ripple to that track and history steps that would change it. Dialogue and WAV are linked.

## Save and recover

Undo and redo are local (80 edits, Ctrl/⌘ Z and Ctrl/⌘ Shift Z outside fields). Save with Ctrl/⌘ S outside fields or **Save episode**. Switching episodes or reloading resets history. On validation errors or revision conflicts, the draft stays on screen. Note your changes before reloading and reconciling a newer revision.

`GET /api/tv` supplies the network. `POST /api/tv` with `{revision, operations: [{type: 'episode.save', episode}]}` sends the complete episode. Preserve the optional `episode.markers` array across other edits. Example: `[{"time":2.75,"label":"Check score"}]`. Each of up to 200 entries needs a finite time in seconds (0–15000) and a nonblank label of up to 80 characters. Whitespace is normalized. Send `[]` to clear. Track locks, preview station, zoom and history are local controls.
