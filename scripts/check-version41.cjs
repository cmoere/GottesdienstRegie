const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');
const cache = new Map();
function load(relative) {
  const file = path.resolve(relative);
  if (cache.has(file)) return cache.get(file).exports;
  const mod = new Module(file, module);
  mod.paths = Module._nodeModulePaths(path.dirname(file));
  cache.set(file, mod);
  const original = mod.require.bind(mod);
  mod.require = (id) => id.startsWith('.')
    ? load(path.resolve(path.dirname(file), id.endsWith('.ts') ? id : `${id}.ts`))
    : original(id);
  mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, file);
  return mod.exports;
}
const {
  allowedItemTypes,
  canInsertItemType,
  placementViolation,
} = load('src/itemPlacementPolicy.ts');

const sections = {
  pre: { id: 'pre', title: 'VORPROGRAMM', type: 'preLoop', supportsLoopItems: true },
  post: { id: 'post', title: 'NACHPROGRAMM', type: 'postLoop', supportsLoopItems: true },
  service: { id: 'service', title: 'GOTTESDIENST', type: 'service' },
};

assert.equal(canInsertItemType('weather', sections.pre), true);
assert.equal(canInsertItemType('weather', sections.post), true);
assert.equal(canInsertItemType('weather', sections.service), false);
// 0.99.54: a Meldung may be placed in the service as one fixed, non-rotating announcement.
assert.equal(canInsertItemType('announcement', sections.service), true);
assert.equal(canInsertItemType('content', sections.service), true);
assert.equal(canInsertItemType('content', sections.pre), true);
assert.equal(allowedItemTypes(sections.service).includes('weather'), false);
assert.equal(allowedItemTypes(sections.pre).includes('weather'), true);
assert.equal(
  placementViolation({ id: 'legacy', type: 'weather' }, sections.service)?.code,
  'LOOP_SECTION_REQUIRED',
);
assert.equal(placementViolation({ id: 'regular', type: 'content' }, sections.service), null);
const { sanitizeRichNote } = load('src/personalNotes.ts');
assert.equal(sanitizeRichNote('<b>Wichtig</b><script>alert(1)</script>'), '<b>Wichtig</b>');
assert.equal(sanitizeRichNote('<div onclick="bad()"><u>Notiz</u></div>'), '<div><u>Notiz</u></div>');
const { standardLanguageCodes, searchLanguages, translationModelKey } = load('src/languageCatalog.ts');
assert.equal(standardLanguageCodes.length, 15);
assert.equal(searchLanguages('deutsch')[0].code, 'de');
assert.ok(searchLanguages('العربية').some(language => language.code === 'ar'));
assert.equal(translationModelKey('en', 'de'), 'en-de');
assert.equal(translationModelKey('de', 'en'), 'de-en');
const { shapeCatalog, searchShapes } = load('src/shapeCatalog.ts');
assert.ok(shapeCatalog.length >= 30);
assert.ok(searchShapes('Kirche').some(shape => shape.kind === 'cross'));
console.log('Version 0.41 placement policy checks passed.');
