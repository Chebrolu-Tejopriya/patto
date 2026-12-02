# Source fidelity checks

Run `npm run test:quality` with Chrome installed. Set `QUALITY_BROWSER=msedge`
to use Edge. The script starts and closes its own local Vite server and browser.
No manual dev server or additional browser download is required.

The suite checks:

- A pale interior matching the background stays inside the subject mask.
- Transparent backgrounds and interior holes survive source preparation.
- Pixel Garden keeps source colours and the same grid at preview/export sizes.
- Square Rain retains pale faces and dark eyes; feature and thin controls work.
- All built-in presets compile and render without GPU errors.
- Original uploads remain available above the live preview's 2048px limit.
- Upload cancellation/replacement handles slow image decoding correctly.
- Suggested settings, source dimensions, PNG downloads and MP4 encoding work.

`artifacts/quality/` contains the results and visual contact sheets for the eight
targeted presets, each with its original beside the outputs. Inspect these sheets
when changing source preparation, palettes or shaders: a valid GPU render alone
does not establish visual quality. Generated artifacts are ignored by Git.

The fixtures include a generated pale illustration, a transparent variant and
the repository's flower photograph. They do not include personal local uploads.

Background separation uses border connectivity and colour similarity, not
semantic segmentation. Busy backgrounds and pale objects connected to a similar
background may need Subject only disabled or tolerance adjusted. Small originals
still have limited detail. PNG/MP4 output is composited onto the chosen background;
source-alpha checks do not imply transparent exported files.
