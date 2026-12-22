# Visual review

Chromium headless via Playwright, CSS pixels, default scale. Loaded the running editor at `127.0.0.1:17895/produce.html`, its `control.html` output tab, and the viewer at `127.0.0.1:17896/`. Inspected viewport captures before and after styling. The control room test loaded `public/control.css` with Playwright after the inline styles, pending the HTML link.

| Viewport | Producer | Viewer | Control room |
| --- | --- | --- | --- |
| 1366 × 768 | Less empty space above preview; all six shot buttons visible | Six complete listings instead of a cut-off fifth; Up next now visible | Station and program controls share a row |
| 1920 × 1080 | Screenplay and preview side by side | Eight complete listings in the scrolling guide | Output actions fit on one line |
| 390 × 844 | Preview above script; scrolled down to verify two rows of controls per line | Fullscreen button clear of captions; chat submission separated from empty state; all ten guide rows in page flow | Header links grouped; two-column tabs; refresh separated from Take and Render |

The document scroll width matched the viewport in all nine checks. At both desktop sizes the last fully visible guide row ended 4 CSS pixels above the scroll container edge. The fullscreen control previously covered the right end of the caption band. Producer’s fullwidth plus signs rendered as missing glyphs on this host; use ASCII `+` in the HTML labels.

## 1366 × 768 captures

![Producer screenplay, preview and shot plan](producer.jpg)

![Live player, captions and channel guide](viewer.jpg)
