// NO WORD LEFT ON A LINE OF ITS OWN.
//
// A paragraph that ends with one short word on the last line ("...told you
// about it") looks broken. Browsers that support text-wrap: pretty handle it
// themselves (see index.css). Firefox doesn't yet, so there the last two words
// of every paragraph are joined with a non-breaking space and always wrap
// together, as the page changes.

const BLOCKS = 'p, li, .lines';
const NBSP = ' ';

// The text nodes inside an element, in reading order.
function textNodes(el) {
  const out = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) out.push(walk.currentNode);
  return out;
}

function joinLastWords(el) {
  const nodes = textNodes(el);
  // From the end: skip trailing whitespace, then the last word, then the gap
  // before it.
  let seenWord = false, box = null;
  for (let n = nodes.length - 1; n >= 0; n--) {
    const text = nodes[n].nodeValue;
    // The last word has a line of its own already, a year under a name: the name isn't its paragraph.
    if (seenWord) {
      for (box ||= nodes[n + 1].parentElement; box !== el && getComputedStyle(box).display === 'inline';) box = box.parentElement;
      if (!box.contains(nodes[n])) return;
    }
    for (let i = text.length - 1; i >= 0; i--) {
      const ch = text[i];
      if (ch === NBSP) return;
      if (/\s/.test(ch)) {
        if (!seenWord) continue;
        // A paragraph of one or two words has nothing to hold together.
        if (!/\S/.test(nodes.slice(0, n).map(x => x.nodeValue).join('') + text.slice(0, i))) return;
        nodes[n].nodeValue = text.slice(0, i) + NBSP + text.slice(i + 1);
        return;
      }
      seenWord = true;
    }
  }
}

export function installWidowFix() {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return;
  if (window.CSS?.supports?.('text-wrap', 'pretty')) return;
  const fix = (node) => {
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return;
    const block = el.closest(BLOCKS);
    if (block) joinLastWords(block);
    if (node.nodeType === 1) node.querySelectorAll(BLOCKS).forEach(joinLastWords);
  };
  const start = () => {
    document.querySelectorAll(BLOCKS).forEach(joinLastWords);
    new MutationObserver(records => {
      for (const r of records) {
        if (r.type === 'characterData') fix(r.target);
        else r.addedNodes.forEach(fix);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
}
