const assert=require('node:assert/strict');
const allowed=new Set(['.github/workflows/release.yml','scripts/check-reusable-release.cjs','src/releaseWorkflow.test.ts','src/releaseRecovery.test.ts']);
const recoveryOnly=file=>typeof file==='string'&&(allowed.has(file)||/^docs\/superpowers\/reviews\/[a-zA-Z0-9._-]+\.md$/.test(file));
function assertRecoveryDelta(comparison){
 assert(['ahead','identical'].includes(comparison?.status),'Reusable source must be an ancestor of this checkout');
 assert(Array.isArray(comparison.files)&&comparison.files.length<300,'Cannot prove a truncated source comparison');
 for(const file of comparison.files){assert(recoveryOnly(file.filename),'Production source differs: '+file.filename);if(file.previous_filename)assert(recoveryOnly(file.previous_filename),'Production source was renamed: '+file.previous_filename)}
}
function assertCompletedPlatforms(run,jobs,artifacts){
 assert(run?.status==='completed'&&run.name==='Cross-platform release','Source release run is not complete');
 assert(/^[a-f0-9]{40}$/.test(run.head_sha),'Invalid source commit');
 for(const name of ['verify','macos','linux']){const job=jobs.filter(job=>job.name===name).sort((a,b)=>b.id-a.id)[0];assert(job?.status==='completed'&&job.conclusion==='success','Source job did not succeed: '+name)}
 for(const name of ['release-macos','release-linux']){const matching=artifacts.filter(artifact=>artifact.name===name);assert(matching.length===1&&!matching[0].expired&&matching[0].size_in_bytes>0,'Missing, expired or ambiguous artifact: '+name)}
}
async function checkReusableRelease(env=process.env){
 const id=env.REUSE_RELEASE_RUN_ID;
 if(!id){console.log('No previous platform artifacts selected.');return}
 assert(env.WINDOWS_ONLY==='true'&&/^[1-9]\d{0,17}$/.test(id),'Artifact reuse requires a numeric run ID and Windows-only recovery');
 const repository=env.GITHUB_REPOSITORY,sha=env.GITHUB_SHA;assert(/^[\w.-]+\/[\w.-]+$/.test(repository??'')&&/^[a-f0-9]{40}$/.test(sha??''),'Invalid current repository/commit');assert(env.GH_TOKEN,'Missing workflow API token');
 const api=async endpoint=>{const response=await fetch('https://api.github.com/repos/'+repository+endpoint,{signal:AbortSignal.timeout(30000),headers:{Authorization:'Bearer '+env.GH_TOKEN,Accept:'application/vnd.github+json','User-Agent':'GottesdienstRegie-release-recovery'}});assert(response.ok,'Recovery API HTTP '+response.status);return response.json()};
 const run=await api('/actions/runs/'+id);assert(run.repository?.full_name===repository,'Source artifact repository differs');
 const [jobData,artifactData]=await Promise.all([api('/actions/runs/'+id+'/jobs?filter=all&per_page=100'),api('/actions/runs/'+id+'/artifacts?per_page=100')]);
 assert(jobData.total_count<=100&&artifactData.total_count<=100,'Source evidence requires pagination');assertCompletedPlatforms(run,jobData.jobs,artifactData.artifacts);
 const sourcePackage=await api('/contents/package.json?ref='+run.head_sha);assert(sourcePackage.encoding==='base64','Invalid source package evidence');const oldVersion=JSON.parse(Buffer.from(sourcePackage.content,'base64').toString('utf8')).version;assert.equal(oldVersion,require('../package.json').version,'Source package version differs');
 const comparison=await api('/compare/'+run.head_sha+'...'+sha);assert.equal(comparison.merge_base_commit?.sha,run.head_sha,'Source commit is not the common ancestor');assertRecoveryDelta(comparison);
 console.log(JSON.stringify({verifiedReusableRun:Number(id),sourceCommit:run.head_sha,currentCommit:sha,version:oldVersion,platforms:['macos','linux'],productionSourcesUnchanged:true}));
}
module.exports={assertRecoveryDelta,assertCompletedPlatforms,checkReusableRelease};
if(require.main===module)checkReusableRelease().catch(error=>{console.error(error.message);process.exitCode=1});
