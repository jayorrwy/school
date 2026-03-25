# Subway Dashboard Photo & Print Fixes

## What & Why
The teacher dashboard has two issues to fix and one new feature to add:
1. The reference photo gallery only shows 6 images and ignores the many real Glasgow Subway JPG photos already in the `/subway/` folder. All available images should be shown.
2. There is a "Show students" style button or label in the Pupils tab header area that is confusing or non-functional — it should be removed or replaced with something clearer.
3. Teachers need a print-ready "class portfolio" view showing each student's completed project in a beautiful, structured layout for evidence and display.

## Done looks like
- The reference photo gallery on the Guide tab shows ALL available images from `/subway/` (including `.jpg` files like `interior-new.jpg`, `west-street.jpg`, `mint-station.jpg`, `train-arriving.jpg`, etc.), displayed in a scrollable grid with labels.
- Any confusing "show students" button or label is removed or replaced with a clear "👥 View Pupils" label.
- A "🖨️ Print All" button appears in the Pupils tab header. Clicking it opens a full-screen print-preview panel showing every student's project on a clean white A4-style card layout: their name, chosen station, wall and platform colour swatches, their design sketch (if saved), their reflection write-up (Session 3 sentences), and their star rating.
- The print panel has a real browser `window.print()` call so teachers can send it to the printer or save as PDF.
- Students with no data are shown as a minimal card with just their name and "Not started yet".

## Out of scope
- Uploading new photos to the server
- Any changes to the student-facing subway kiosk pages
- Changing the PIN or authentication

## Tasks
1. **Expand reference gallery** — Update the `SUBWAY_IMAGES` array to include all images in the public `/subway/` folder (both `.png` and `.jpg` files), with appropriate labels. Make the gallery scrollable if there are many images.
2. **Fix "show students" label** — Find and clean up any confusing "show students" text or non-functional UI element near the Pupils tab.
3. **Build print view** — Add a "🖨️ Print All" button to the Pupils tab. When clicked, show a full-screen overlay with a print-optimised layout: one card per student showing their name, station, colour swatches, design sketch image, Session 3 reflections, and star rating. Include a `window.print()` call and CSS `@media print` styles to hide the close button and overlay chrome when printing.

## Relevant files
- `client/src/pages/subway-dashboard.tsx`
- `client/public/subway/`
