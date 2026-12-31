# KeyProof

See which keyboard layouts affect a web shortcut. For `Ctrl+/` the simulated character check with a strict Shift requirement matches 8 of 24 Windows layouts. German, French, Spanish and many others use Shift to type `/`. The provided matcher accepts all 24 simulated cases.

[Open KeyProof](https://founderbyai.github.io/keyproof/)

![Ctrl+/ pressed on a German keyboard: Shift and 7 are lit](preview.jpg)

## Check a shortcut

Type it, click the keys on the picture or select **Press it** and use your own keyboard. The page shows which keys people press on each layout, what the browser reports and which code would react. You can compare three ways to match keys: `event.key`, `event.code` and the function below.

## Fix it

Copy [match.mjs](match.mjs) into your project. It has no dependencies.

```js
import {matches} from './match.mjs';

addEventListener('keydown', event => {
  if (matches(event, 'Mod+/')) {
    event.preventDefault();
    toggleComment();
  }
});
```

`Mod` is Ctrl on Windows and Linux, Cmd on a Mac. Letters and symbols are matched by character, digits by position. On Cyrillic, Greek, Hebrew and Arabic layouts the position decides.

Some shortcuts cannot be fixed in code. German has no plain `[` key, so `Ctrl+[` needs AltGr. On Polish, `Ctrl+Alt+L` types `ł`. Choose another key there.

## Check in a terminal

Needs Node.js 22 or newer. The exit code is 1 when a shortcut breaks somewhere, so it fits a CI job.

```sh
npx github:FounderByAI/keyproof "Ctrl+/" "Ctrl+K"
npx github:FounderByAI/keyproof "Ctrl+/" --os mac --match smart
```

## Data and limits

The layouts are 24 for Windows and 23 for macOS from [Unicode CLDR 43](https://github.com/unicode-org/cldr/tree/release-43/keyboards), rebuilt with `tools/build-layouts.py`. Results are simulated from this data and were not measured on physical keyboards. Browsers can differ, most of all for dead keys. The list has one common layout per language and says nothing about how many people use it. Hebrew types `/` and `'` on the Q and W keys and Greek types `;` on Q, so these keys clash with symbols there. Linux, Control shortcuts on a Mac and shortcuts with two steps are not covered.

The simulation runs locally. The selected shortcut appears in the page URL, so reloading or sharing that URL also includes the shortcut. The recorder stops on Escape, when the window loses focus or when you focus the shortcut input.

To reproduce the included layout table, run `python3 tools/build-layouts.py /path/to/cldr/keyboards` with the CLDR release-43 source tree. The script selects the same 47 layouts from the full directory. The Windows ID `pl` maps to the Programmers layout in `pl-t-k0-windows-extended.xml`.

## Local development

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder and open [localhost](http://127.0.0.1:8000). Tests: `node --test test/*.test.mjs`. No build step.

[MIT](LICENSE). Layout data: [Unicode license](data/UNICODE-LICENSE.txt). Fonts: [SIL Open Font License](fonts/OFL.txt).

Built by [Evgeny](https://github.com/FounderByAI) · [X](https://x.com/FounderByAI) · [Telegram](https://t.me/FounderByAI)
