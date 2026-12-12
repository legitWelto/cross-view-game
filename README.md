# Kreuzblick

Kreuzblick is a visual search and spatial recall game. Compare two nearly identical dot fields, find the one dot with no twin, then remember where it was well enough to circle it.

## Play

Open `index.html` in a browser. No build step, package install, or external library is needed.

- **Practice:** 140 dots and a wide capture circle
- **Classic:** 360 dots and a medium capture circle
- **Dense:** 760 dots and a small capture circle
- A moving mask sweeps over both fields while you search.
- Tap either circle to start the round. Tap the location where you saw the unmatched dot to submit your guess immediately.
- A miss brings the dots back for another try; you get three attempts per round. Tap either circle after a round to play again.
- Correct answers build a streak. The capture circle shrinks with each success, down to a minimum size.
- On phones, rotate to landscape. The circles scale to the browser’s visible area, including its bars; the controls hide during the search.

## Project files

- `index.html` contains the page structure and game controls.
- `styles.css` contains the layout, responsive sizing, and visual styles.
- `game.js` contains round state, drawing, and input handling.

## Publish with GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the contents of the repository to GitHub Pages after each push to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The first deployment creates the site; later commits to `main` publish automatically.

Live game: <https://legitwelto.github.io/cross-view-game/>.
