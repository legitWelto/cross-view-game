# Kreuzblick

Kreuzblick is a small visual memory game. Compare two nearly identical dot fields, find the single unmatched dot, lock the pattern, then recall its ring and numbered slice.

## Play

Open `index.html` in a browser. No build step, package install, or external library is needed.

- **Practice:** 140 dots
- **Classic:** 360 dots
- **Dense:** 760 dots
- Ring **A** is inner, **B** is middle, and **C** is outer.
- Slice **12** is at the top; slice numbers increase clockwise.
- You get three guesses. A correct answer builds your streak; using all guesses reveals the answer.

## Publish with GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the contents of the repository to GitHub Pages after each push to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. The first deployment creates the site; later commits to `main` publish automatically.

For a repository named `kreuzblick` under `OWNER`, the site URL is `https://OWNER.github.io/kreuzblick/`.
