# Heightfield

Give it a number and get a mountain range. Draw seed `17`, try `18`, then come back to `17`. Every tree will be where you left it.

[Draw a landscape in your browser](https://nickheight.com/labs/#landscape) · [Download version 1.0.0](https://github.com/NickHeight/heightfield/releases/download/v1.0.0/heightfield-1.0.0.zip)

![Seed 17. A flock of birds crosses the orange sun above eight layers of green mountains.](seed-17.png)

## Draw your first landscape

Download and unzip the project. Open **[index.html](index.html)** in your browser, enter a seed and press **Draw**. Choose **Save SVG** to keep the displayed landscape. Everything runs locally, with no server, packages or network requests.

Prefer a terminal? With Node.js 22 or newer, run this in the extracted folder.

```sh
node render.js 17 range.svg
```

You should see `Created range.svg`. Open the file in your browser to see the scene above. The command requires a new `.svg` filename in an existing directory. Running the same command again leaves the first file untouched and exits with code 1.

## Make it yours

Open [terrain.js](terrain.js) and look for `suns`. Change the first color to `#3666af`, save, then reload seed 17. The sun turns blue. The ridges and the birds stay put.

Each ridge starts as a line through a handful of points. Five layers of noise roughen the line at different scales. The slope determines where to draw light on the rock. The nearest ridges get trees. All eight layers are drawn from back to front, so one path can hide the edge of the last.

A small pseudorandom generator starts over for every drawing. A seed repeats a scene within the same version. Changing the order of random draws can change the landscape, so keep the SVG if a particular view matters.

## Use the generator

In Node.js, require the single source file.

```js
const landscape = require('./terrain.js')
const svg = landscape(17)
console.log(svg.startsWith('<svg')) // true
```

In a browser, load the same file as a classic script.

```html
<div id="print"></div>
<script src="terrain.js"></script>
<script>
  document.getElementById('print').innerHTML = landscape(17)
</script>
```

- `landscape()` draws seed 1. `landscape(seed)` accepts an integer from 1 to 2147483647. Strings are rejected. The command line expects decimal digits with no leading zeros.
- The result is a self-contained SVG string with a `1440 × 760` view box. Keep that ratio when sizing it so the sun stays round.
- The command prints usage with `node render.js --help`. It exits with code 0 on success and 1 on invalid input or a write failure.

## Test

```sh
node --test terrain.test.js
```

The tests check the original drawings against fixed fingerprints, replay seeds, load the browser script and exercise the command line, including its refusal to overwrite a file.

## License

[MIT](LICENSE) · Copyright © 2026 [Nick Height](https://nickheight.com/).
