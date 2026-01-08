/*
 * lottery-representation.js — Lottery representation creator
 *
 * Usage:
 *   const lottery = new Lottery({ el: 'target-id', x1: 10, x2: 0, p1Percent: 50 });
 *
 * Helper:
 *   const scale = Lottery.computeRatios([{ x1, x2 }, ...]);
 *   const ratios = scale.ratioFor(x1, x2); // { x1_ratio, x2_ratio }
 *
 * Options (constructor `opts`):
 *  - el, x1, x2, p1Percent, representation,
 *    formatFn, showDescription, description,
 *    x1_ratio, x2_ratio, width, maxWidth, className
 *
 */
"use strict";

// Inject minimal CSS needed for the visualisation
const STYLE_ID = 'lottery-representation-js-styles';
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
    const css = `
/* lottery-representation.js minimal embedded styles */
.lottery {
    width: var(--ljs-lottery-width, 100%);
    max-width: var(--ljs-lottery-max-width, 1100px);
    margin: 0;
}

.ljs-top, .ljs-bottom {
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ljs-wrapper .ljs-visible-borders {
    border-width: 1px;
}

.ljs-bar {
    width: 60px;
    border-color: black;
    border-style: solid;
    border-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
}

.ljs-bottom {
    border-color: black;
}

.ljs-joint {
    border-bottom: none;
}

.ljs-left {
    border-top-style: solid;
    position: relative;
}

.ljs-left::after {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    height: 25%;
    width: 100%;
    border-left: 1px solid;
    border-right: 1px solid;
}

.ljs-right {
    border-top-style: solid;
    position: relative;
}

.ljs-right::after {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    height: 25%;
    width: 100%;
    border-right: 1px solid;
}

.ljs-description {
    margin-bottom: 0.25rem;
    text-align: center;
    font-size: 0.95rem;
}
.ljs-wrapper {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    position: sticky;
    top: 0;
    padding: 0;
    margin: 0;
}

.ljs-mx-2 { margin-left: 0.5rem; margin-right: 0.5rem; }

.ljs-bar-text { display: block; }
`;

    const styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.appendChild(document.createTextNode(css));
    document.head && document.head.appendChild(styleEl);
}

/**
 * Safe formatter wrapper.
 * @param {*} value - value to format
 * @param {Function|null} formatFn - optional formatter function
 * @returns {string}
 */
const _format = (value, formatFn) => {
    if (!formatFn) return String(value);
    try { return formatFn(value); } catch (e) { console.warn('lottery-representation.js: formatFn threw', e); return String(value); }
};

/**
 * Create a single state element according to representation.
 * @param {number|string} value - payoff or label value
 * @param {string} rangeText - textual probability range (e.g. "1–50")
 * @param {'probabilities'|'payoffs'|'joint'} kind - representation type
 * @param {boolean} isFirst - whether this is the first (left) state
 * @param {number} p1Percent - probability percentage for first state
 * @param {Function|null} formatFn - optional formatter for payoff values
 * @returns {HTMLElement}
 */
const makeState = (value, rangeText, kind, isFirst, p1Percent, formatFn) => {
    const state = document.createElement('div');
    state.className = isFirst ? 'ljs-state1' : 'ljs-state2';

    if (kind === 'probabilities') {
        // transient percent width is unnecessary because sizing runs on RAF

        const top = document.createElement('div'); top.className = 'ljs-top';
        const topText = document.createElement('div'); topText.className = 'ljs-bar-text';
        topText.textContent = _format(value, formatFn);
        top.appendChild(topText);

        const bottom = document.createElement('div');
        bottom.className = isFirst ? ('ljs-bottom ljs-left ljs-visible-borders') : ('ljs-bottom ljs-right ljs-visible-borders');
        bottom.textContent = rangeText;

        state.appendChild(top);
        state.appendChild(bottom);

    } else if (kind === 'payoffs') {
        // Use the outer `state` element directly for payoffs to avoid
        // redundant nested `ljs-state1`/`ljs-state2` wrappers. Apply the
        // horizontal margin class to the outer state when needed.
        if (isFirst) state.className = 'ljs-state1 ljs-mx-2';
        else state.className = 'ljs-state2 ljs-mx-2';

        const bar = document.createElement('div'); bar.className = 'ljs-visible-borders ljs-bar';
        const barText = document.createElement('div'); barText.className = 'ljs-bar-text';
        barText.textContent = _format(value, formatFn);
        bar.appendChild(barText);
        state.appendChild(bar);

        const bottom = document.createElement('div'); bottom.className = 'ljs-bottom';
        bottom.textContent = rangeText;
        state.appendChild(bottom);

    } else if (kind === 'joint') {
        const top = document.createElement('div'); top.className = 'ljs-bar ljs-joint ljs-visible-borders';
        const topText = document.createElement('div'); topText.className = 'ljs-bar-text';
        topText.textContent = _format(value, formatFn);
        top.appendChild(topText);
        const bottom = document.createElement('div');
        bottom.className = isFirst ? ('ljs-bottom ljs-left ljs-visible-borders') : ('ljs-bottom ljs-right ljs-visible-borders');
        bottom.textContent = rangeText;

        state.appendChild(top);
        state.appendChild(bottom);
    } else {
        throw new Error('Invalid representation: ' + kind + ". Expected 'probabilities', 'payoffs', or 'joint'.");
    }

    return state;
}

/**
 * Private helper: if a bar height is very small, shift the payoff text
 * upward so it's readable.
 * @private
 * @param {number} height - computed bar height in pixels
 * @param {string} selector - selector for payoff text inside the wrapper
 * @param {HTMLElement} root - root element to scope the selector (required)
 */
const shiftIfZero = (height, selector, root) => {
    if (!root || height > 20) return;
    const els = root.querySelectorAll(selector);
    els.forEach(el => {
        el.style.position = 'relative';
        el.style.top = '-15px';
    });
};

/**
 * Apply computed widths and heights to elements inside `wrapper`.
 * This function mutates element inline styles so sizing is immediate.
 * @private
 * @param {HTMLElement|string} wrapper - element or selector
 * @param {'probabilities'|'payoffs'|'joint'} type
 * @param {number} p1 - fraction (0..1) for state1 width
 * @param {number} p2 - fraction (0..1) for state2 width
 * @param {number} x1_ratio - vertical scale ratio for x1
 * @param {number} x2_ratio - vertical scale ratio for x2
 */
const setWidthHeight = (wrapper, type, p1, p2, x1_ratio, x2_ratio) => {
    // accept selector or element
    if (typeof wrapper === 'string') wrapper = document.querySelector(wrapper);
    if (!wrapper) return;
    const width_wrapper = wrapper.clientWidth;
    const p1_width = width_wrapper * p1;
    const p2_width = width_wrapper * p2;
    const x1_height = width_wrapper * x1_ratio;
    const x2_height = width_wrapper * x2_ratio;

    // probabilities: set widths on state1/state2
    if (type === 'probabilities' || type === 'joint') {
        const states1 = wrapper.querySelectorAll('.ljs-state1');
        states1.forEach(el => { el.style.width = p1_width + 'px'; });
        const states2 = wrapper.querySelectorAll('.ljs-state2');
        states2.forEach(el => { el.style.width = p2_width + 'px'; });
    }

    // payoffs: set heights on bars
    if (type === 'payoffs' || type === 'joint') {
        const bars1 = wrapper.querySelectorAll('.ljs-state1 .ljs-bar');
        bars1.forEach(el => { el.style.height = x1_height + 'px'; });
        const bars2 = wrapper.querySelectorAll('.ljs-state2 .ljs-bar');
        bars2.forEach(el => { el.style.height = x2_height + 'px'; });

        shiftIfZero(x1_height, '.ljs-state1 .ljs-bar .ljs-bar-text', wrapper);
        shiftIfZero(x2_height, '.ljs-state2 .ljs-bar .ljs-bar-text', wrapper);
    }

    // for joint we still need toset the width of the payoff bars
    if (type === 'joint') {
        const bar1s = wrapper.querySelectorAll('.ljs-state1 .ljs-bar');
        bar1s.forEach(el => { el.style.width = p1_width + 'px'; });
        const bar2s = wrapper.querySelectorAll('.ljs-state2 .ljs-bar');
        bar2s.forEach(el => { el.style.width = p2_width + 'px'; });

    }

    if (x1_ratio === 0 && type === 'payoffs') {
        wrapper.querySelectorAll('.ljs-state1 .ljs-bar').forEach(el => { el.style.borderWidth = '1px 0px 0px 0px'; });
    }
    if (x1_ratio === 0 && type === 'joint') {
        wrapper.querySelectorAll('.ljs-state1 .ljs-bar').forEach(el => { el.style.borderWidth = '0px'; });
    }

    if (x2_ratio === 0 && type === 'payoffs') {
        wrapper.querySelectorAll('.ljs-state2 .ljs-bar').forEach(el => { el.style.borderWidth = '1px 0px 0px 0px'; });
    }
    if (x2_ratio === 0 && type === 'joint') {
        wrapper.querySelectorAll('.ljs-state2 .ljs-bar').forEach(el => { el.style.borderWidth = '0px'; });
    }

};

/**
 * Compute a shared height scale for a set of lotteries.
 * @param {Array.<{x1:number,x2:number}|number>} lotteries
 * @returns {{maxAbs:number, ratioFor:function}}
 */
const computeRatios = (lotteries = []) => {
    const absVals = [];
    for (const item of lotteries) {
        if (item == null) continue;
        if (typeof item === 'number') {
            if (Number.isFinite(item)) absVals.push(Math.abs(item));
        } else {
            const n1 = Number(item.x1);
            const n2 = Number(item.x2);
            if (Number.isFinite(n1)) absVals.push(Math.abs(n1));
            if (Number.isFinite(n2)) absVals.push(Math.abs(n2));
        }
    }

    const maxAbs = absVals.length ? Math.max(...absVals) : 0;
    return {
        maxAbs,
        ratioFor(x1 = 0, x2 = 0) {
            const ax1 = Math.abs(Number(x1)) || 0;
            const ax2 = Math.abs(Number(x2)) || 0;
            if (maxAbs === 0) return { x1_ratio: 0, x2_ratio: 0 };
            return { x1_ratio: ax1 / maxAbs, x2_ratio: ax2 / maxAbs };
        }
    };
};

/**
 * Lottery constructor.
 *
 * Public options (in `opts`):
 *  - `el` (Element | id | selector) — required. Container to render into.
 *  - `x1`, `x2`: numeric payoff values (required)
 *  - `p1Percent`: integer 0..100 (probability for the first state) (required)
 *  - `representation`: 'probabilities' | 'payoffs' | 'joint' | 'alphanumeric' (required)
 *  - `formatFn`: optional formatter function(value) -> string
 *  - `showDescription`: boolean (default true)
 *  - `description`: optional override text for the description
 *  - `x1_ratio`, `x2_ratio`: numeric height-scale ratios (required for 'payoffs' or 'joint')
 *  - `width`, `maxWidth`: optional strings applied to CSS variables `--ljs-lottery-width` and `--ljs-lottery-max-width`
 *  - `className`: optional string, additional class added to the top-level `.lottery` element
 *
 * The constructor renders immediately into `opts.el` (id, selector, or Element)
 * and stores the created container at `instance.container`.
 * @param {Object} opts
 */
function Lottery(opts) {
    if (!opts) return;

    // Coerce and validate inputs
    const x1 = Number(opts.x1);
    const x2 = Number(opts.x2);
    if (!Number.isFinite(x1) || !Number.isFinite(x2)) {
        throw new Error('Invalid payoff values: x1 and x2 must be finite numbers');
    }
    const p1Percent = Number(opts.p1Percent);
    if (!Number.isFinite(p1Percent) || p1Percent < 0 || p1Percent > 100) {
        throw new Error('Invalid p1Percent: expected number in [0,100]');
    }
    if (typeof opts.representation === 'undefined') {
        throw new Error('opts.representation is required. Expected "probabilities", "payoffs", "joint", or "alphanumeric".');
    }
    const representation = opts.representation;
    if (['probabilities', 'payoffs', 'joint', 'alphanumeric'].indexOf(representation) === -1) {
        throw new Error('Invalid representation: ' + representation + ". Expected 'probabilities', 'payoffs', 'joint', or 'alphanumeric'.");
    }
    const formatFn = opts.formatFn || null;

    // Require that caller supply an `el` (id, selector or Element) to render into.
    let targetEl = null;
    if (opts.el) {
        if (typeof opts.el === 'string') {
            targetEl = document.getElementById(opts.el) || document.querySelector(opts.el);
        } else if (opts.el instanceof Element) {
            targetEl = opts.el;
        }
    }
    if (!targetEl) {
        throw new Error('opts.el (id, selector or Element) is required. Provide a wrapper element to render the lottery into.');
    }

    const host = targetEl;

    // create an inner container with the `.lottery` class where we render
    const inner = document.createElement('div');
    inner.className = 'lottery';

    // precompute probability fractions used in dataset writes and sizing
    const p1 = p1Percent / 100;
    const p2 = 1 - p1;

    // Allow per-instance sizing overrides via opts.width / opts.maxWidth
    if (opts.width) inner.style.setProperty('--ljs-lottery-width', String(opts.width));
    if (opts.maxWidth) inner.style.setProperty('--ljs-lottery-max-width', String(opts.maxWidth));
    if (opts.className) inner.classList.add(opts.className);

    // Optional textual description placed above the visualisation. For the
    // 'alphanumeric' representation we render only this description and skip
    // the visual bars entirely.
    const showDescription = (typeof opts.showDescription === 'undefined') ? true : Boolean(opts.showDescription);
    if (showDescription) {
        const descText = (typeof opts.description === 'string')
            ? opts.description
            : ('A win of ' + _format(x1, formatFn) + ' for numbers between 1 and ' + p1Percent + ', and a win of ' + _format(x2, formatFn) + ' for numbers between ' + (p1Percent + 1) + ' and 100.');
        const descDiv = document.createElement('div');
        descDiv.className = 'ljs-description';
        descDiv.textContent = descText;
        inner.appendChild(descDiv);
    }

    // If representation is 'alphanumeric' we only show the textual
    // description (above) and skip rendering the graphical wrapper/ bars.
    if (representation === 'alphanumeric') {
        // keep dataset writes consistent and return early before any
        // sizing is scheduled.
        inner.dataset.p1 = String(p1);
        inner.dataset.p2 = String(p2);
        inner.dataset.repr = representation;
        host.appendChild(inner);
        this.container = inner;
        return;
    }

    const wrapper = document.createElement('div'); wrapper.className = 'ljs-wrapper';

    const s1 = makeState(x1, '1–' + p1Percent, representation, true, p1Percent, formatFn);
    const s2 = makeState(x2, (p1Percent + 1) + '–100', representation, false, p1Percent, formatFn);

    wrapper.appendChild(s1);
    wrapper.appendChild(s2);

    inner.appendChild(wrapper);
    host.appendChild(inner);

    // automatically compute ratios and apply sizing
    const x1_ratio = (typeof opts.x1_ratio !== 'undefined') ? Number(opts.x1_ratio) : undefined;
    const x2_ratio = (typeof opts.x2_ratio !== 'undefined') ? Number(opts.x2_ratio) : undefined;

    if ((representation === 'payoffs' || representation === 'joint') && (!Number.isFinite(x1_ratio) || !Number.isFinite(x2_ratio))) {
        throw new Error('x1_ratio and x2_ratio must be provided for representation "' + representation + '"');
    }

    // Keep dataset writes in case a global updater is reintroduced; currently
    // unused when sizing is performed once at construction.
    inner.dataset.p1 = String(p1);
    inner.dataset.p2 = String(p2);
    inner.dataset.repr = representation;
    if (typeof x1_ratio !== 'undefined') inner.dataset.x1Ratio = String(x1_ratio);
    if (typeof x2_ratio !== 'undefined') inner.dataset.x2Ratio = String(x2_ratio);

    // Perform an initial sizing on the next animation frame. If layout isn't
    // ready yet this will run after browser has laid out the DOM.
    window.requestAnimationFrame(() => setWidthHeight(wrapper, representation, p1, p2, x1_ratio || 0, x2_ratio || 0));

    // store created element on the instance for caller convenience
    this.container = inner;
}

// Expose `computeRatios` as a static helper
Lottery.computeRatios = computeRatios;