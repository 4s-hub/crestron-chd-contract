#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { extractContracts } from '../src/parser.js';
import { validateContracts } from '../src/validator.js';
import { buildChdContent, buildCse2jContent } from '../src/generator.js';

function parseArgs(argv) {
  const out = { input: './index.html', output: './output', name: 'Room 1', validate: false, json: false, docs: false, watch: false, clean: false, verbose: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o' || a === '--output') out.output = argv[++i];
    else if (a === '-n' || a === '--name') out.name = argv[++i];
    else if (a === '--validate') out.validate = true;
    else if (a === '--json') out.json = true;
    else if (a === '--docs') out.docs = true;
    else if (a === '--watch') out.watch = true;
    else if (a === '--clean') out.clean = true;
    else if (a === '--verbose') out.verbose = true;
    else if (a === '-h' || a === '--help') out.help = true;
    else if (!a.startsWith('-')) out.input = a;
    else throw new Error(`Unknown option: ${a}`);
  }
  if (!out.name || !out.output) throw new Error('Project name and output directory cannot be empty.');
  return out;
}
function printHelp() {
  console.log(`crestron-chd v${JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version}\n\nUsage: crestron-chd [input.html] [options]\n\nOptions:\n  -o, --output <dir>  Output directory (default: ./output)\n  -n, --name <name>   Project/contract name (default: Room 1)\n      --validate      Validate only; do not generate files\n      --json          Write validation/build report JSON\n      --docs          Generate SIGNAL-MAP.md\n      --watch          Watch input HTML and regenerate on changes\n      --clean          Clean generated contract folder before build\n      --verbose        Print detailed signal summary\n  -h, --help          Show help\n`);
}
function reportWarnings(result) { for (const w of result.warnings) console.warn(`WARN [${w.code}] ${w.message}`); }
function writeDocs(file, pages) {
  const lines = ['# Crestron CH5 Signal Map', '', `Generated: ${new Date().toISOString()}`, ''];
  for (const page of pages) {
    lines.push(`## Folder: ${page.pageName}`, '');
    for (const c of page.components) {
      lines.push(`### ${c.name} (Control Join ID: ${c.joinId})`, '');
      for (const [label, key] of [['Digital Inputs','digitalInputs'],['Digital Outputs','digitalOutputs'],['Analog Inputs','analogInputs'],['Analog Outputs','analogOutputs'],['Serial Inputs','serialInputs'],['Serial Outputs','serialOutputs']]) {
        const values = [...c[key]];
        lines.push(`- **${label}:** ${values.length ? values.join(', ') : '—'}`);
      }
      lines.push('');
    }
  }
  fs.writeFileSync(file, lines.join('\n'), 'utf8');
}
function run(options) {
  const inputPath = path.resolve(options.input);
  const outputDir = path.resolve(options.output);
  if (!fs.existsSync(inputPath)) throw new Error(`Input HTML file not found: ${inputPath}`);
  const html = fs.readFileSync(inputPath, 'utf8');
  const pages = extractContracts(html);
  const validation = validateContracts(pages);
  reportWarnings(validation);
  if (options.json) {
    const reportPath = path.join(outputDir, 'contract-report.json');
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify({ ...validation, projectName: options.name, generatedAt: new Date().toISOString() }, null, 2));
    console.log(`JSON report: ${reportPath}`);
  }
  if (!validation.valid) {
    for (const e of validation.errors) console.error(`ERROR [${e.code}] ${e.message}`);
    throw new Error(`Validation failed with ${validation.errors.length} error(s). No contract files generated.`);
  }
  if (options.validate) { console.log(`Validation passed: ${validation.summary.contracts} contract(s), ${validation.summary.signals} signal(s).`); return; }
  if (options.clean) fs.rmSync(path.join(outputDir, 'contract'), { recursive: true, force: true });
  const guid = crypto.randomUUID();
  const contractId = Buffer.from(guid).toString('base64');
  const simplDir = path.join(outputDir, 'contract', 'programming', 'SIMPL');
  const schemaDir = path.join(outputDir, 'contract', 'programming', 'Contract');
  fs.mkdirSync(simplDir, { recursive: true }); fs.mkdirSync(schemaDir, { recursive: true });
  const chdPath = path.join(simplDir, `${options.name}.chd`);
  const csePath = path.join(schemaDir, `${options.name}.cse2j`);
  fs.writeFileSync(chdPath, buildChdContent(options.name, pages, contractId), 'utf8');
  fs.writeFileSync(csePath, buildCse2jContent(options.name, pages), 'utf8');
  if (options.docs) writeDocs(path.join(outputDir, 'SIGNAL-MAP.md'), pages);
  if (options.verbose) for (const p of pages) { console.log(`Folder: ${p.pageName}`); for (const c of p.components) console.log(`  ${c.name} [${c.joinId}]`, Object.fromEntries(['digitalInputs','digitalOutputs','analogInputs','analogOutputs','serialInputs','serialOutputs'].map(k => [k,[...c[k]]]))); }
  console.log(`\nBuild successful: ${validation.summary.contracts} contract(s), ${validation.summary.signals} signal(s).`);
  console.log(`CHD:     ${chdPath}`); console.log(`CSE2J:   ${csePath}`);
}
function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) return printHelp();
  const execute = () => { try { run(options); } catch (error) { console.error(`\ncrestron-chd: ${error.message}`); process.exitCode = 1; } };
  execute();
  if (options.watch) {
    const file = path.resolve(options.input);
    console.log(`Watching ${file} for changes...`);
    let timer;
    fs.watch(file, () => { clearTimeout(timer); timer = setTimeout(() => { console.log('\nChange detected; rebuilding...'); execute(); }, 200); });
  }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
