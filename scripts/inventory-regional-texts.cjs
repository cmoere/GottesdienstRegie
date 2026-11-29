/** Read-only AST inventory. It does not rewrite or translate source/user content. */
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const dictionaryNames = new Set(['en','nl','da','no','sv','fi','fr','it','es','uk','ru','tr','ar','pl','ptBR','gsw']);
const technicalAttributes = new Set(['className','id','key','ref','type','name','value','src','href','role','style','target','rel','data-testid']);
const visibleAttributes = new Set(['title','placeholder','aria-label','alt','label']);
const assembledHelpDataModules=new Set(['src/help/base.ts','src/help/english.ts','src/help/legacyGerman.ts','src/help/localesWest.ts','src/help/enhancementsEnglish.ts','src/help/enhancementsGerman.ts','src/help/v91.ts','src/help/v92.ts','src/help/v95.ts','src/help/v96.ts']);

function applyReviewedTechnicalFile(rows,filename,source,reviews){
  const review=reviews[filename];
  const digest=createHash('sha256').update(source.replace(/\r\n/g,'\n')).digest('hex');
  if(!review||review.sha256!==digest||typeof review.reason!=='string'||!review.reason.trim())return rows;
  return rows.map(row=>({...row,status:'excluded',exclusionReason:review.reason,technicalReviewHash:review.sha256}));
}

/** A mixed file needs entry-level review: never hide its neighboring operator copy. */
function applyReviewedSourceEntries(rows,reviews={}){
  return rows.map(row=>{
    if(row.status!=='review-required'||!row.key.startsWith('source.')||!Object.hasOwn(reviews,row.key))return row;
    const review=reviews[row.key];
    if(!review||review.source!==row.source||review.context!==row.context||review.text!==row.text
      ||typeof review.reason!=='string'||!review.reason.trim())return row;
    const technicalReviewHash=createHash('sha256').update(JSON.stringify({key:row.key,source:row.source,context:row.context,text:row.text})).digest('hex');
    return {...row,status:'excluded',exclusionReason:review.reason,technicalReviewHash};
  });
}

function scanOperatorSource(filename, source, options={}) {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true,
    filename.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const rows = [];
  const duplicates = new Map();
  const importedOperatorHook=file.statements.some(node=>ts.isImportDeclaration(node)
    &&ts.isStringLiteral(node.moduleSpecifier)&&/^(?:\.\.\/|\.\/)+i18n$/.test(node.moduleSpecifier.text)
    &&node.importClause?.namedBindings&&ts.isNamedImports(node.importClause.namedBindings)
    &&node.importClause.namedBindings.elements.some(entry=>entry.name.text==='useI18n'&&!entry.propertyName));
  function boundOperatorCopy(node){
    if(!importedOperatorHook)return false;
    for(let parent=node.parent;parent;parent=parent.parent){
      if(!ts.isFunctionLike(parent))continue;
      if(parent.parameters.some(parameter=>ts.isIdentifier(parameter.name)&&parameter.name.text==='tx'))return false;
      if(!parent.body||!ts.isBlock(parent.body))continue;
      for(const statement of parent.body.statements){
        if(!ts.isVariableStatement(statement))continue;
        for(const declaration of statement.declarationList.declarations){
          if(ts.isIdentifier(declaration.name)&&declaration.name.text==='tx')return false;
          if(ts.isObjectBindingPattern(declaration.name)&&declaration.name.elements.some(entry=>entry.name.getText(file)==='tx')){
            return Boolean(declaration.initializer&&ts.isCallExpression(declaration.initializer)
              &&ts.isIdentifier(declaration.initializer.expression)&&declaration.initializer.expression.text==='useI18n');
          }
        }
      }
    }
    return false;
  }
  function add(node, text, context, status = 'review-required', key) {
    text = text.replace(/\r\n/g, '\n').trim();
    if (!text || !/\p{L}/u.test(text)) return;
    const digest = createHash('sha256').update(`${filename}\0${context}\0${text}`).digest('hex').slice(0, 20);
    const ordinal = (duplicates.get(digest) ?? 0) + 1;
    duplicates.set(digest, ordinal);
    const row={ key:key ?? `source.${digest}.${ordinal}`, text, source:filename,
      line:file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1, context, status };
    rows.push(row);return row;
  }
  function visit(node) {
    if(ts.isStringLiteral(node)&&ts.isCallExpression(node.parent)&&node.parent.arguments[0]===node
      &&ts.isIdentifier(node.parent.expression)&&node.parent.expression.text==='tx'
      &&Object.hasOwn(options.operatorCopyResources??{},node.text)&&boundOperatorCopy(node)){
      const resourceKey=options.operatorCopyResources[node.text];
      const row=add(node,node.text,'operator-copy-resource','excluded');
      if(row){row.resourceKey=resourceKey;row.exclusionReason=`Explicit operator-copy binding resolves canonical resource ${resourceKey}; locale coverage is validated against that resource.`;
        row.technicalReviewHash=createHash('sha256').update(JSON.stringify({resourceKey,text:node.text})).digest('hex')}
      return;
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && dictionaryNames.has(node.name.text)) return;
    if(ts.isPropertyAssignment(node)&&ts.isObjectLiteralExpression(node.parent)){
      const propertyName=node.name.getText(file).replace(/^['"]|['"]$/g,'');
      const hasGermanSibling=node.parent.properties.some(property=>ts.isPropertyAssignment(property)&&property.name.getText(file).replace(/^['"]|['"]$/g,'')==='de');
      if(hasGermanSibling&&(dictionaryNames.has(propertyName)||propertyName==='pt-BR'))return;
    }
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node)) return;
    let initializer = ts.isVariableDeclaration(node) ? node.initializer : undefined;
    while (initializer && (ts.isAsExpression(initializer) || ts.isSatisfiesExpression(initializer) || ts.isParenthesizedExpression(initializer))) initializer = initializer.expression;
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'de' && initializer && ts.isObjectLiteralExpression(initializer)) {
      for (const property of initializer.properties) {
        if (ts.isPropertyAssignment(property) && ts.isStringLiteralLike(property.initializer)) {
          add(property.initializer, property.initializer.text, 'base-dictionary', 'app-owned', `ui.${property.name.getText(file).replace(/^['"]|['"]$/g,'')}`);
        }
      }
      return;
    }
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(file);
      if (technicalAttributes.has(name) || name.startsWith('data-')) return;
      if (visibleAttributes.has(name) && node.initializer && ts.isStringLiteralLike(node.initializer)) {
        add(node.initializer, node.initializer.text, `jsx-attribute:${name}`);
        return;
      }
    }
    if (ts.isJsxText(node)) {
      add(node, node.text.replace(/\s+/g, ' '), `jsx-text:${node.parent.openingElement?.tagName?.getText(file) ?? 'fragment'}`);
      return;
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
      const parent = node.parent;
      if ((ts.isPropertyAssignment(parent) || ts.isPropertySignature(parent)) && parent.name === node) return;
      if (ts.isElementAccessExpression(parent) && parent.argumentExpression === node) return;
      if (ts.isCallExpression(parent) && parent.expression.getText(file) === 't') return;
      const text = ts.isTemplateExpression(node)
        ? node.head.text + node.templateSpans.map((span,index) => `{expression${index + 1}}${span.literal.text}`).join('')
        : node.text;
      if (/\s|[äöüÄÖÜß]/u.test(text) || /^[A-Z][a-z]+$/.test(text) || /^[A-ZÄÖÜ][A-ZÄÖÜ0-9_-]+$/.test(text)) {
        add(node, text, ts.isPropertyAssignment(parent) ? `property:${parent.name.getText(file)}` : ts.SyntaxKind[parent.kind]);
      }
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return rows;
}

function collectGermanResources(value, prefix = '') {
  if (!value || typeof value !== 'object') return [];
  if (typeof value.de === 'string') return [{key:prefix, text:value.de}];
  if (Array.isArray(value)) return value.flatMap((item,index) => {
    const identity = item && typeof item === 'object' ? item.version ?? item.line ?? item.id : null;
    return collectGermanResources(item, identity ? `${prefix}[${identity}]` : `${prefix}.${index}`);
  });
  return Object.entries(value).flatMap(([key,item]) => collectGermanResources(item, prefix ? `${prefix}.${key}` : key));
}

function inventorySourceFingerprint(entries){
  const source=entries.map(({key,text,source,context,technicalReviewHash})=>({key,text,source,context,technicalReviewHash}))
    .sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  return createHash('sha256').update(JSON.stringify(source)).digest('hex');
}


function generateInventory(root) {
  const entries = [];
  const {getGermanDocumentationSource,loadLocalDataModule}=require('./export-regional-corpus.cjs');
  const canonical=loadLocalDataModule(root,'src/i18nBase.ts').germanBaseTemplates;
  const operatorCopyResources={};
  for(const [key,text]of Object.entries(canonical))if(!Object.hasOwn(operatorCopyResources,text))operatorCopyResources[text]=`ui.${key}`;
  const classification=JSON.parse(fs.readFileSync(path.join(root,'scripts/regional-source-classification.json'),'utf8'));
  const reviews=classification.reviewedTechnicalFiles;
  function walk(directory) {
    for (const name of fs.readdirSync(directory).sort()) {
      const absolute = path.join(directory,name);
      const relative = path.relative(root,absolute).replaceAll('\\','/');
      if (fs.statSync(absolute).isDirectory()) { walk(absolute); continue; }
      if (!/\.tsx?$/.test(name) || /\.(test|spec|d)\.tsx?$/.test(name) || relative.includes('/test/') || relative.startsWith('src/regional/')) continue;
      // Imported article data is inventoried separately; help UI must still be scanned.
      if (assembledHelpDataModules.has(relative)||relative.startsWith('src/help/enhancements/')) continue;
      const source=fs.readFileSync(absolute,'utf8');
      entries.push(...applyReviewedTechnicalFile(scanOperatorSource(relative,source,{operatorCopyResources}),relative,source,reviews));
    }
  }
  walk(path.join(root,'src'));
  walk(path.join(root,'electron'));
  const releases = JSON.parse(fs.readFileSync(path.join(root,'public/releases.json'),'utf8'));
  for (const row of collectGermanResources(releases)) entries.push({ ...row, key:`release.${row.key}`,
    source:'public/releases.json', context:'release-history', status:'app-owned' });
  const documentation=getGermanDocumentationSource(root);
  const operatorSourceTemplates=JSON.parse(fs.readFileSync(path.join(root,'shared/regional/operatorSourceTemplates.json'),'utf8'));
  for(const [key,text]of Object.entries(operatorSourceTemplates))entries.push({key:`ui.${key}`,text,
    source:'shared/regional/operatorSourceTemplates.json',context:'operator-source',status:'app-owned'});
  const v97Templates=JSON.parse(fs.readFileSync(path.join(root,'shared/regional/v97Templates.json'),'utf8'));
  const v98Templates=JSON.parse(fs.readFileSync(path.join(root,'shared/regional/v98Templates.json'),'utf8'));
  for(const [key,text]of Object.entries(v98Templates.ui))entries.push({key:'ui.'+key,text,source:'shared/regional/v98Templates.json',context:'regional-controls',status:'app-owned'});
  for(const [key,text]of Object.entries(v97Templates.ui))entries.push({key:'ui.'+key,text,source:'shared/regional/v97Templates.json',context:'regional-controls',status:'app-owned'});
  const v96Templates=JSON.parse(fs.readFileSync(path.join(root,'shared/regional/v96Templates.json'),'utf8'));
  for(const [key,text]of Object.entries(v96Templates.ui))entries.push({key:`ui.${key}`,text,source:'shared/regional/v96Templates.json',context:'regional-controls',status:'app-owned'});
  const screenQuizTemplates=JSON.parse(fs.readFileSync(path.join(root,'shared/regional/screenQuizTemplates.json'),'utf8'));
  for(const [key,text]of Object.entries(screenQuizTemplates.ui))entries.push({key:'ui.'+key,text,source:'shared/regional/screenQuizTemplates.json',context:'regional-controls',status:'app-owned'});
  const transitTemplates=JSON.parse(fs.readFileSync(path.join(root,'shared/regional/transitTemplates.json'),'utf8'));
  for(const [key,text]of Object.entries(transitTemplates.ui))entries.push({key:'ui.'+key,text,source:'shared/regional/transitTemplates.json',context:'regional-controls',status:'app-owned'});
  const {nativeBaseTemplates}=loadLocalDataModule(root,'shared/regional/nativeBase.ts');
  const {regionalControlBaseTemplates}=loadLocalDataModule(root,'shared/regional/interfaceBaseExtras.ts');
  const {announcementControlGermanTemplates}=loadLocalDataModule(root,'shared/regional/announcementControlTemplates.ts');
  const {shapeControlGermanTemplates}=loadLocalDataModule(root,'shared/regional/shapeControlTemplates.ts');
  const {radioControlGermanTemplates}=loadLocalDataModule(root,'shared/regional/radioControlTemplates.ts');
  const {powerPointGermanTemplates}=loadLocalDataModule(root,'shared/regional/powerPointTemplates.ts');
  const {operatorShellGermanTemplates}=loadLocalDataModule(root,'shared/regional/operatorShellTemplates.ts');
  for(const [key,text] of Object.entries(operatorShellGermanTemplates))entries.push({key:`ui.${key}`,text,
    source:'shared/regional/operatorShellTemplates.ts',context:'regional-controls',status:'app-owned'});
  for(const [key,text] of Object.entries(powerPointGermanTemplates))entries.push({key:`ui.${key}`,text,
    source:'shared/regional/powerPointTemplates.ts',context:'regional-controls',status:'app-owned'});
  for(const [key,text] of Object.entries(radioControlGermanTemplates))entries.push({key:`ui.${key}`,text,
    source:'shared/regional/radioControlTemplates.ts',context:'regional-controls',status:'app-owned'});
  for(const [key,text] of Object.entries(shapeControlGermanTemplates))entries.push({key:`ui.${key}`,text,
    source:'shared/regional/shapeControlTemplates.ts',context:'regional-controls',status:'app-owned'});
  for(const [key,text] of Object.entries(announcementControlGermanTemplates))entries.push({key:`ui.${key}`,text,
    source:'shared/regional/announcementControlTemplates.ts',context:'regional-controls',status:'app-owned'});
  for(const [key,text] of Object.entries(regionalControlBaseTemplates))entries.push({key:`ui.${key}`,text,
    source:'shared/regional/interfaceBaseExtras.ts',context:'regional-controls',status:'app-owned'});
  for(const [key,text] of Object.entries(nativeBaseTemplates))entries.push({key:`native.${key}`,text,
    source:'shared/regional/nativeBase.ts',context:'native-canonical',status:'app-owned'});
  const help = documentation.help;
  for (const [id,article] of Object.entries(help ?? {})) {
    for (const field of ['title','body']) if (typeof article[field] === 'string') {
      entries.push({ key:`help.${id}.${field}`, text:article[field], source:'src/help/base.ts',
        context:'help-assembled', status:'app-owned' });
    }
  }
  for(const [key,text] of Object.entries(documentation.helpUI))entries.push({key:`helpUI.${key}`,text,
    source:'src/help/base.ts',context:'help-ui',status:'app-owned'});
  const classifiedEntries=applyReviewedSourceEntries(entries,classification.reviewedSourceEntries);
  return { schemaVersion:1, complete:false,sourceFingerprint:inventorySourceFingerprint(classifiedEntries),
    note:'Candidate inventory: review-required entries and assembled help/native surfaces must be classified before release. No automatic text replacement.',
    preserveLiteral:['TESTBETRIEB','GottesdienstRegie','MAIN','LIVESTREAM','STAGE','ON AIR','OFF AIR'],
    excludedContent:['User-authored presentation content','Firebase raw records and public content','Bible and song text','Speech text','Third-party websites and operating-system-owned dialog chrome'],
    entries:classifiedEntries };
}

module.exports = { scanOperatorSource, collectGermanResources, generateInventory,applyReviewedTechnicalFile,applyReviewedSourceEntries,inventorySourceFingerprint };
if (require.main === module) {
  const root = path.resolve(__dirname,'..');
  const result = generateInventory(root);
  const target = path.join(root,'src/regional/inventory.json');
  fs.writeFileSync(target, JSON.stringify(result,null,2) + '\n');
  console.log(JSON.stringify({ target:path.relative(root,target), entries:result.entries.length,
    reviewRequired:result.entries.filter(entry=>entry.status === 'review-required').length, complete:result.complete }));
}
