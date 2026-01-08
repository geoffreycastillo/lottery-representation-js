# `lottery-representation.js`

A simple JavaScript library to visually represent two-outcome lotteries in experiments.

`lottery-representation.js` supports four types of visual representations:

- `alphanumeric`: alphanumeric description only (no graphical bars)

![alphanumeric](demo/alphanumeric.png)

- `probabilities`: widths represent probabilities

![probabilities](demo/probabilities.png)

- `payoffs`: heights represent payoff magnitudes

![payoffs](demo/payoffs.png)

- `joint`: both widths and heights are shown together

![joint](demo/joint.png)

The alphanumeric representation can be added above any of the graphical representations as a description.


## Paper

We used our representation in the following paper: [Castillo and Starmer (2023) How does the way we represent lotteries affect risk preferences? ](https://geoffreycastillo.com/pdf/Castillo,Starmer-How-does-the-way-we-represent-lotteries-affect-risk-preferences.pdf).

If you use `lottery-representation.js`, please cite it!

## Demo

https://geoffreycastillo.com/lottery-representation-js-demo/

See also `demo/lottery-demo.html` for a representation of all the lotteries used in the paper.

## Installation


Download `lottery-representation.js` from the [releases](https://github.com/geoffreycastillo/lottery-representation-js/releases) and include it:

```html
<script src="/path/to/lottery-representation.js"></script>
```

or use a CDN such as [jsDelivr](https://www.jsdelivr.com/):

```html
<script src="https://cdn.jsdelivr.net/gh/geoffreycastillo/lottery-representation-js/lottery-representation.min.js"></script>
```

When you use `lottery-representation.js` in a real experiment and rely on jsDelivr, you should specify a version number by replacing `lottery-representation-js` with `lottery-representation-js@x.x.x` in the link, where `x.x.x` corresponds to one of the version numbers in the [releases](https://github.com/geoffreycastillo/lottery-representation-js/releases). 
For example, to use `0.0.0`:

```html
<script src="https://cdn.jsdelivr.net/gh/geoffreycastillo/lottery-representation-js@0.0.0/lottery-representation.min.js"></script>
```

Otherwise, you will use the latest version and run the risk that I push a new version while your experiment is running, which could break something.

## Quick start

```html
<div id="lottery"></div>
```

```js
<script>
  const instance = new Lottery({
    el: 'lottery',                 
    x1: 20,                        
    x2: 0,                         
    p1Percent: 50,                 
    representation: 'probabilities'
  });
</script>
```

## Configuration

You can pass the following options to the `Lottery` constructor. The example below shows typical names and types; many are optional depending on the `representation` you choose.

```js
{
  el,               // Element | id | selector (required) - where to render the lottery
  x1, x2,           // Number (required) - payoff values for the two outcomes
  p1Percent,        // Number 0..100 (required) - probability percentage for the first outcome
  representation,   // 'probabilities' | 'payoffs' | 'joint' (required)
  formatFn,         // Function(value) -> string (optional) - how to format payoff text
  showDescription,  // Boolean (optional, default true) - whether to render description text
  description,      // String (optional) - override description text
  x1_ratio, x2_ratio,// Number (required for 'payoffs'/'joint') - vertical scale ratios
  width, maxWidth,  // String (optional) - sets CSS variables --ljs-lottery-width / --ljs-lottery-max-width
  className         // String (optional) - extra class added to the top-level `.lottery` element
}
```

| Option | Type | Required | Default | Description |
|---|---:|:---:|---|---|
| `el` | Element or  id or  selector | Yes | — | Container where the library will render the lottery (Element, id string, or selector). |
| `x1`, `x2` | Number | Yes | — | Payoff values for the first and second outcomes. Must be finite numbers. |
| `p1Percent` | Number (0..100) | Yes | — | Probability percentage for the first outcome; second is 100 - `p1Percent`. |
| `representation` | String | Yes | — | One of `'alphanumeric'`, `'probabilities'`, `'payoffs'`, or `'joint'`. Controls whether only the textual description, widths, heights, or both are shown. |
| `formatFn` | Function | No | `String(value)` fallback | Optional formatter used to render payoff text. |
| `showDescription` | Boolean | No | `true` | Whether to render the small description text above the visualisation. |
| `description` | String | No | auto-generated | Use to override the default description text. |
| `x1_ratio`, `x2_ratio` | Number | Conditionally | — | Required when `representation` is `'payoffs'` or `'joint'`. Use `Lottery.computeRatios()` to compute shared ratios across multiple lotteries. |
| `width`, `maxWidth` | String | No | CSS defaults | Overrides for sizing; set CSS variables `--ljs-lottery-width` and `--ljs-lottery-max-width`. |
| `className` | String | No | — | Additional class name added to the created `.lottery` element for custom styling. |

Notes:

- `x1_ratio` and `x2_ratio` are the relative sizes of the payoffs, with a ratio of 1 taking the same space as the maximum width.
Therefore, 1 is the maximum payoff in the experiment, and the ratios are computed as `x1 / max_payoff` and `x2 / max_payoff`.
We offer a helper to compute these ratios:

    ```js
    // create a shared scale from multiple lotteries
    const scale = Lottery.computeRatios([
        { x1: 20, x2: 0 },
        { x1: 10, x2: 5 }, // list all lotteries outcomes
    ]);

    // get normalized height ratios for a specific lottery
    const { x1_ratio, x2_ratio } = scale.ratioFor(20, 0);
    // use x1_ratio and x2_ratio when constructing a 'payoffs' or 'joint' Lottery
    ``` 

- `formatFn` can be used to format the payoff text. For example, to add a currency symbol:

    ```js
    const formatCurrency = (value) => '$' + value.toFixed(2);
    const instance = new Lottery({
        el: 'lottery',
        x1: 20,
        x2: 0,
        p1Percent: 50,
        representation: 'probabilities',
        formatFn: formatCurrency
    });
    ```

- The library performs an initial sizing during construction (`requestAnimationFrame`). If your page layout changes after load (responsive containers, dynamic DOM), re-create the `Lottery` instance or implement your own resize handler that calls `setWidthHeight`-style sizing (the library does not include a global resize handler by default).

## Bugs? Suggestions?

[Open an issue](https://github.com/geoffreycastillo/lottery-representation-js/issues) or a [pull request](https://github.com/geoffreycastillo/lottery-representation-js/pulls), or email me
at [`geoffrey.castillo@ntu.ac.uk`](mailto:geoffrey.castillo@ntu.ac.uk).

