# Workstation visual review

Visually inspected all 32 JPEGs in `cache/workstation-review/` (16 views at 390×844 and 1366×768). Findings reflect the captured states; interactions were not tested.

## Fix first

1. **Conflicting save signals (1366, Graphics and Stage).** Graphics says “All changes saved” above “Preview only · changes are not yet saved.” Stage says “Draft changes” above “Rev 0 · Saved.” Users cannot tell whether it is safe to leave. Distinguish the saved episode from the pending preview in both places, e.g. “Episode saved · Cue not published,” with the relevant action beside it.
2. **Unreadable current programs (390, Guide).** The first five channels show middle fragments of titles where short blocks meet the channel column. The red time line crosses the text, and the footer suggests arrow keys. Use a stacked Now/Next list on phones with wrapping titles and tap instructions. Verify that viewers can identify each current show without opening it.
3. **Header collision (1366, Choreography, Motion and Coverage).** The episode selector prints over Settings, especially with long amber status messages. Reserve separate space for each control; move detailed status into the editor toolbar and collapse navigation before labels touch. Retest with “Preview only · Save to apply this recipe.”

## Improve editing next

- **Timeline, both sizes:** Desktop shows the ruler and marker row but no dialogue clips; mobile reaches the inspector before any tracks. Put tracks immediately below playback on phones and offer a compact desktop preview so a clip and its playhead are visible together.
- **Choreography, 390:** The entire recipe appears before even one actor is visible. Keep a compact preview above the beat and intensity sliders so users can judge movement while adjusting it.

**Capture gap:** Mobile Shorts Studio and Settings still show loading states; desktop Shorts Studio has its welcome dialog open. Recapture after loading and dismiss the dialog before assessing the editor or diagnosing a loading failure.
