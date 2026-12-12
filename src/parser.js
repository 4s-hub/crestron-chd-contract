const SIGNAL_ATTRS = [
  'data-digital-in', 'data-digital-out',
  'data-analog-in', 'data-analog-out',
  'data-serial-in', 'data-serial-out'
];
const VOID_TAGS = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);

function parseAttributes(raw) {
  const attrs = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(raw))) attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return attrs;
}

/** Lightweight HTML structural parser for contract attributes. It ignores comments and script/style contents. */
export function extractContracts(html) {
  if (typeof html !== 'string') throw new TypeError('HTML input must be a string.');
  const folders = new Map();
  const stack = [];
  const tokenRe = /<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>/g;
  let match;
  while ((match = tokenRe.exec(html))) {
    const token = match[0];
    if (token.startsWith('<!--') || token.startsWith('<!')) continue;
    const closing = /^<\//.test(token);
    const tagMatch = token.match(/^<\/?\s*([\w:-]+)/);
    if (!tagMatch) continue;
    const tag = tagMatch[1].toLowerCase();
    if (closing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) { stack.splice(i); break; }
      }
      continue;
    }
    const rawAttrs = token.slice(tagMatch[0].length, token.length - 1);
    const attrs = parseAttributes(rawAttrs);
    const inheritedFolder = [...stack].reverse().find(x => x.folderName)?.folderName || 'Root';
    const folderName = (attrs['data-folder-name'] || inheritedFolder).trim() || 'Root';
    const hasName = Boolean(attrs['data-contract-name']?.trim());
    const hasId = Boolean(attrs['data-contract-id']?.trim());
    let identity = [...stack].reverse().find(x => x.contract)?.contract || null;
    if (hasName || hasId) {
      if (!(hasName && hasId)) {
        throw new Error(`Element <${tag}> must define both data-contract-name and data-contract-id.`);
      }
      identity = { name: attrs['data-contract-name'].trim(), idText: attrs['data-contract-id'].trim(), pageName: folderName };
    }
    if (identity) {
      if (!folders.has(identity.pageName)) folders.set(identity.pageName, new Map());
      const components = folders.get(identity.pageName);
      const key = `${identity.name}::${identity.idText}`;
      if (!components.has(key)) components.set(key, {
        pageName: identity.pageName, name: identity.name,
        joinId: Number.parseInt(identity.idText, 10),
        digitalInputs: new Set(), digitalOutputs: new Set(),
        analogInputs: new Set(), analogOutputs: new Set(),
        serialInputs: new Set(), serialOutputs: new Set()
      });
      const component = components.get(key);
      for (const attr of SIGNAL_ATTRS) {
        const value = attrs[attr]?.trim();
        if (!value) continue;
        const prop = attr.replace('data-', '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        component[prop === 'digitalIn' ? 'digitalInputs' : prop === 'digitalOut' ? 'digitalOutputs' : prop === 'analogIn' ? 'analogInputs' : prop === 'analogOut' ? 'analogOutputs' : prop === 'serialIn' ? 'serialInputs' : 'serialOutputs'].add(value);
      }
    }
    const selfClosing = /\/\s*>$/.test(token) || VOID_TAGS.has(tag);
    if (!selfClosing) stack.push({ tag, folderName: attrs['data-folder-name']?.trim() || null, contract: (hasName && hasId) ? identity : null });
  }
  return [...folders.entries()].map(([pageName, components]) => ({ pageName, components: [...components.values()] }));
}

export function flattenComponents(pages) { return pages.flatMap(p => p.components); }
