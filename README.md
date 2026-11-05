# jacksondoesntunderstandvoting

Interactive case studies of voting methods. A static React + TypeScript + Vite site with no backend. It uses hash routing (`#/yee`, `#/star-pr`), so the `dist/` build works on Netlify, GitHub Pages or any static host.

## Case studies

1. **When Round Robin and IRV disagree** (`#/yee`): a live Yee diagram. Drag three candidates around a 2-D opinion space, see where pairwise (Round Robin) and IRV winners differ, and tap any point to see that electorate's full tabulation.
2. **Who is happy with three STAR-PR winners?** (`#/star-pr`): voters and ten candidates are sampled from a mixture of Gaussians in a 2-D opinion space. Voters score candidates by distance, STAR-PR (Allocated Score) fills three seats, and each voter is shaded by harmonic happiness with the result.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Node >= 22.18, runs .ts directly)
npm run build      # static site in dist/
```
