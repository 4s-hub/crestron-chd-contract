import { flattenComponents } from './parser.js';

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$.-]*$/;
const SIGNAL_GROUPS = ['digitalInputs','digitalOutputs','analogInputs','analogOutputs','serialInputs','serialOutputs'];

export function validateContracts(pages) {
  const errors = [];
  const warnings = [];
  const seenIds = new Map();
  const seenPaths = new Map();
  const components = flattenComponents(pages);
  if (!components.length) errors.push({ code: 'NO_CONTRACTS', message: 'No contract elements were found. Add data-contract-name and data-contract-id.' });

  for (const c of components) {
    if (!Number.isInteger(c.joinId) || c.joinId < 1 || c.joinId > 65535) {
      errors.push({ code: 'INVALID_CONTRACT_ID', message: `Contract "${c.name}" has invalid ID "${c.joinId}". Use an integer from 1 to 65535.` });
    }
    const idKey = String(c.joinId);
    if (seenIds.has(idKey)) errors.push({ code: 'DUPLICATE_CONTRACT_ID', message: `Contract ID ${idKey} is used by both "${seenIds.get(idKey)}" and "${c.name}". IDs must be unique within the generated project.` });
    else seenIds.set(idKey, c.name);
    if (!c.name || !/^[A-Za-z0-9 _.-]+$/.test(c.name)) errors.push({ code: 'INVALID_CONTRACT_NAME', message: `Invalid contract name "${c.name}". Use letters, numbers, spaces, dots, underscores or hyphens.` });
    if (!c.pageName || /[\r\n=]/.test(c.pageName)) errors.push({ code: 'INVALID_FOLDER_NAME', message: `Invalid folder name for contract "${c.name}".` });

    for (const group of SIGNAL_GROUPS) {
      const values = [...c[group]];
      const local = new Set();
      for (const signal of values) {
        if (!IDENTIFIER.test(signal)) errors.push({ code: 'INVALID_SIGNAL_NAME', message: `Signal "${signal}" in ${c.pageName}.${c.name} contains unsupported characters.` });
        if (local.has(signal)) warnings.push({ code: 'DUPLICATE_SIGNAL', message: `Signal "${signal}" is repeated in ${c.pageName}.${c.name} (${group}); duplicate was collapsed.` });
        local.add(signal);
        const key = `${c.pageName}.${c.name}.${group}.${signal}`;
        if (seenPaths.has(key)) errors.push({ code: 'DUPLICATE_SIGNAL_PATH', message: `Duplicate signal path: ${key}.` });
        seenPaths.set(key, true);
      }
    }

  }
  return { valid: errors.length === 0, errors, warnings, summary: { folders: pages.length, contracts: components.length, signals: components.reduce((n,c) => n + SIGNAL_GROUPS.reduce((m,g) => m + c[g].size, 0), 0) } };
}
