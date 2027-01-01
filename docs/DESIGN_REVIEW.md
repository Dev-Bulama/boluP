# Design review

Every page, state and admin screen was captured at 390, 768 and 1440 pixels and looked at, mostly as side-by-side contact sheets. Open [screenshots/index.html](screenshots/index.html) to see them.

## Found and fixed
| Found | Fixed |
|---|---|
| Both brand typefaces silently fell back to system fonts | The ₦ glyph now has its own font families |
| Blacks in the 3D scenes looked grey | Exposure, reflections and materials deepened |
| The 3D piano was blank after resizing to tablet width | It redraws in the same frame |
| Keys too narrow on phones in the Playroom | One octave, with buttons to move |
| "Earlier month" arrow pointed the wrong way | New icon |
| Breadcrumbs looked like a numbered list | Numbers removed |
| Rates table columns jumped between groups | Fixed columns |
| Long footer on phones | Two columns |
| Low contrast on chips and some labels | Darker text |
| Contact form had no heading | Heading and introduction added |
| Admin boards and the page editor scrolled sideways | Contained; tables become labelled cards on phones |
| 404, offline, file upload and project screens overflowed at 320 and 360 pixels | Fixed, and checked again at eight more sizes |
| Coupons list crashed, and admin error pages had no template | Fixed, with a test that opens every list and form |
| Pages without a visible main heading, the admin logo link without a name, empty table headings | Fixed for screen readers |
| After paying, people landed on the invoice | They land on their downloads or their confirmed booking |
| Pressing play before the code had loaded did nothing | The press is remembered |
| Online payment was listed after bank transfer | It comes first |

## Worth knowing
- Captures use software graphics, so reflections can look slightly different on a real device.
- Pictures are at 1x to keep the repository small.
