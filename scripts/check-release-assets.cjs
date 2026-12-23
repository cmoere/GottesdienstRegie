const assert=require('node:assert/strict');
function assertReleaseAssets(assets,version){
 assert(/^\d+\.\d+\.\d+$/.test(version));assert(Array.isArray(assets));
 const expected=['GottesdienstRegie-Setup-'+version+'.exe','GottesdienstRegie-Setup-'+version+'.exe.blockmap','latest.yml','latest-mac.yml','latest-linux.yml','GottesdienstRegie-'+version+'-x86_64.AppImage','GottesdienstRegie-'+version+'-amd64.deb'];
 for(const arch of ['x64','arm64'])for(const extension of ['dmg','zip'])expected.push('GottesdienstRegie-'+version+'-'+arch+'.'+extension);
 for(const name of expected)assert(assets.some(asset=>asset?.name===name&&Number.isSafeInteger(asset.size)&&asset.size>0),'Missing or empty release asset: '+name);
}
/** Early release (Windows and Linux first; macOS follows): their installers and update manifests must be complete. */
function assertEarlyReleaseAssets(assets,version){
 assert(/^\d+\.\d+\.\d+$/.test(version));assert(Array.isArray(assets));
 for(const name of ['GottesdienstRegie-Setup-'+version+'.exe','GottesdienstRegie-Setup-'+version+'.exe.blockmap','latest.yml','latest-linux.yml','GottesdienstRegie-'+version+'-x86_64.AppImage','GottesdienstRegie-'+version+'-amd64.deb'])
  assert(assets.some(asset=>asset?.name===name&&Number.isSafeInteger(asset.size)&&asset.size>0),'Missing or empty release asset: '+name);
}
module.exports={assertReleaseAssets,assertEarlyReleaseAssets};
if(require.main===module){const fs=require('node:fs'),value=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));if(process.argv[4]==='--early'){assertEarlyReleaseAssets(value.assets,process.argv[3]);console.log('Windows and Linux binaries and update manifests are present and nonempty.')}else{assertReleaseAssets(value.assets,process.argv[3]);console.log('All platform binaries and update manifests are present and nonempty.')}}
