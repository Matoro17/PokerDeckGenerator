# Poker Deck Generator

A static web app for creating customized poker decks (souvenirs/gifts) directly in the browser.

## Features

- Full 52-card deck generation (A–K, ♠ ♥ ♣ ♦)
- Customizable face cards (Jack, Queen, King)
  - Custom label/name
  - Built-in art styles (Classic, Portrait frame, Minimal, Banner)
  - Optional photo upload (same image for all suits or per-suit)
- Number/suit styling options (font style, suit style, colors)
- Custom card back (pattern, color, optional text)
- Live preview with filters and size control
- Export
  - Click any card to download a PNG
  - Use **Print deck** and “Save as PDF” for a printable deck

## Use locally

Open `index.html` in a browser. No build step or server required.

## GitHub Pages

This project is static and ready for GitHub Pages. Once published, the site will be available at:

`https://matoro17.github.io/PokerDeckGenerator/`

### Publish steps (from this folder)

```powershell
git init
git add .
git commit -m "Initial commit: poker deck generator"
git branch -M main
git remote add origin https://github.com/Matoro17/PokerDeckGenerator.git
git push -u origin main
```

Then in GitHub:
1. Open the repository settings.
2. Go to **Pages**.
3. Set **Source** to “Deploy from a branch”.
4. Select branch `main` and folder `/ (root)`.
5. Save.

## Notes

- Uploaded images stay in the browser (no backend).
- Works offline once loaded (Google Fonts require internet on first load unless cached).
