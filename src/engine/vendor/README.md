# Portfolio garden runtime

`pixel-play.js` adapts the portfolio's licensed Pixel Play runtime by FeralUI.
It retains the original artwork, branch rig, pointer interaction, leaf physics,
and automatic regrowth. The license is in `public/licenses/pixel-play.txt`.

Regenerate from the sibling portfolio checkout with:

```sh
node scripts/vendor-portfolio-garden.mjs
```

An alternate source bundle path can be passed as the first argument. The
generated module is checked in; building Patto does not require the portfolio.
Keep the license with the application. Do not distribute the original asset
pack or add exports of the underlying sprite/rig files.

Patto owns the animation clock. Exports simulate deterministic breeze from the
resting tree; they do not record live mouse gestures or promise a seamless loop.
Live playback follows the portfolio's adaptive frame cadence and 1/30-second
step cap. Offline playback uses 60Hz poses; the original rig handles its own
spring substeps. Flipped falling leaves retain their foliage palette instead of
using the original fixed cream underside tint.
The tree scene uses its own artwork. With the default automatic source, an
uploaded photo switches Pixel Garden to `garden-image.ts`, which applies pixel
illustration to that image. Users can explicitly select Portfolio trees to keep
the rigged scene while a photo is loaded. Image shimmer is a periodic highlight
effect; it does not reuse the tree rig or displace the image.
