# Style guide

One design, shared by the website, the iPhone app and the Android app. Every value here is a variable at the top of the styles in `index.html`. Platform differences hang off `<html data-os="ios">` and `<html data-os="android">`. Add `?os=ios` or `?os=android` to the web address to preview either one.

## The same everywhere

**Never changes:** Pip, the icon, the wording, the lessons and the order of content within each tab.

| Colour | Light | Dark | Used for |
| --- | --- | --- | --- |
| Mango / night | `#ffc22e` | `#2b1a50` | Top bar, Learn header |
| Blue / yellow | `#1d4bb5` | `#ffd23f` | Main buttons, current tab, progress. The current level is cream in dark mode, so it differs from solved ones |
| Red | `#f0433a` | `#f0433a` | Run, and nothing else that can be pressed |
| Violet | `#6d3fa0` | `#6d3fa0` | Daily challenge and Smart review |
| Ink | `#1d1233` | `#fbf3e2` | Text |
| Quiet ink | `#5c4f73` | `#c9bbe3` | Secondary text |
| Soft | `#fff1c9` | `#2f1f54` | Panels, rows, insert buttons |
| Edge | `#857650` | `#927fc4` | Outlines of buttons and boxes (at least 3:1) |

The Practice tiles use red, mango, blue, pink and ink, with deeper versions in dark mode.

**Type.** Sizes scale with the phone's text setting, so they're set in `rem`, never `px`.

| Style | Size | Font |
| --- | --- | --- |
| Screen title | 2 | Rubik 800 |
| Section or level title | 1.5 | Rubik 800 |
| Card title | 1.25 | Rubik 800 |
| Text and buttons | 1 | System font |
| Secondary text | 0.875 | System font |
| Code | 1 | JetBrains Mono 500 |

**Spacing:** 4, 8, 12, 16 and 24. **Corners:** 6 for small items, 12 for controls and panels, 16 for pictures and tiles.

**One main action per screen.** On a level it's Run. Once the level is solved, Run becomes an outline and Next takes over. Less common actions live in the menu at the top right.

**States**

| State | Looks like |
| --- | --- |
| Disabled | Grey fill, muted text, no outline |
| Loading | A disabled button or a line of text that says what's loading |
| Error | Red bold lead, what happened, then what to do. Never colour alone |
| Success | Blue panel with a yellow Next button |
| Empty | A sentence saying what will appear there |
| Keyboard focus | Dark ring with a white ring either side, visible on every colour |

With reduced motion on, nothing slides, ripples or fades, and Pip jumps between squares.

## Where the platforms differ

| | iPhone and iPad | Android |
| --- | --- | --- |
| Text font | San Francisco, following Dynamic Type | Roboto, following the system font size |
| Base text size | 17 | 16 |
| Smallest touch target | 44 x 44 | 48 x 48 |
| Top bar | 44 high, centred title, chevron | 64 high, title on the left, arrow |
| Tabs | Icon and label, current one tinted | Icon in a filled pill. Down the side on tablets |
| Menu | Action sheet from the bottom, with Cancel | Dropdown from the top right |
| Short messages | Rounded capsule | Snackbar |
| Buttons | 14 corner | Fully rounded |
| Pressed | Dims | Ripple |
| Going back | Swipe from the left edge | System Back and the predictive back gesture |
| New screen | Slides in from the right | Rises and fades in |

Bars, menus and messages are drawn by the app to match each system. They aren't Apple's or Google's own components.
