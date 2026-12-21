import {spawn,type ChildProcessWithoutNullStreams} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {createHash} from 'node:crypto';

/** Lowers the volume of other programs (Spotify, browser, media player …) on Windows while an announcement runs and
 *  restores it afterwards. Uses the Windows audio session API through one long-lived PowerShell host, so the first
 *  announcement does not wait for the helper to start. Sessions of GottesdienstRegie itself are never touched. */
export const externalDuckingScript=(ownNames:string[])=>String.raw`
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;using System.Collections.Generic;using System.Runtime.InteropServices;
[ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom{}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDeviceEnumerator{int EnumAudioEndpoints(int dataFlow,int stateMask,out IMMDeviceCollection devices);}
[Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDeviceCollection{int GetCount(out uint count);int Item(uint index,out IMMDevice device);}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDevice{int Activate(ref Guid iid,int clsCtx,IntPtr parameters,[MarshalAs(UnmanagedType.IUnknown)] out object instance);}
[Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioSessionManager2{int GetAudioSessionControl(IntPtr a,int b,out IntPtr c);int GetSimpleAudioVolume(IntPtr a,int b,out IntPtr c);int GetSessionEnumerator(out IAudioSessionEnumerator sessions);}
[Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioSessionEnumerator{int GetCount(out int count);int GetSession(int index,out IAudioSessionControl2 session);}
[Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioSessionControl2{
 int GetState(out int state);int GetDisplayName(out IntPtr name);int SetDisplayName(string name,ref Guid context);int GetIconPath(out IntPtr path);int SetIconPath(string path,ref Guid context);
 int GetGroupingParam(out Guid param);int SetGroupingParam(ref Guid param,ref Guid context);int RegisterAudioSessionNotification(IntPtr client);int UnregisterAudioSessionNotification(IntPtr client);
 int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);int GetProcessId(out uint pid);int IsSystemSoundsSession();int SetDuckingPreference(bool optOut);}
[Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISimpleAudioVolume{int SetMasterVolume(float level,ref Guid context);int GetMasterVolume(out float level);int SetMute(bool mute,ref Guid context);int GetMute(out bool mute);}
public static class GdrDucking{
 static Dictionary<string,float> original=new Dictionary<string,float>();static Dictionary<string,float> applied=new Dictionary<string,float>();
 static List<KeyValuePair<string,ISimpleAudioVolume>> Sessions(HashSet<string> own){
  var result=new List<KeyValuePair<string,ISimpleAudioVolume>>();var enumerator=(IMMDeviceEnumerator)new MMDeviceEnumeratorCom();IMMDeviceCollection devices;
  if(enumerator.EnumAudioEndpoints(0,1,out devices)!=0)return result;uint count;devices.GetCount(out count);var iid=typeof(IAudioSessionManager2).GUID;
  for(uint d=0;d<count;d++){IMMDevice device;if(devices.Item(d,out device)!=0)continue;object o;if(device.Activate(ref iid,23,IntPtr.Zero,out o)!=0)continue;
   IAudioSessionEnumerator sessions;if(((IAudioSessionManager2)o).GetSessionEnumerator(out sessions)!=0)continue;int n;sessions.GetCount(out n);
   for(int i=0;i<n;i++){IAudioSessionControl2 s;if(sessions.GetSession(i,out s)!=0)continue;uint pid;s.GetProcessId(out pid);if(pid==0||s.IsSystemSoundsSession()==0)continue;
    string name="";try{name=System.Diagnostics.Process.GetProcessById((int)pid).ProcessName.ToLowerInvariant();}catch{continue;}
    if(own.Contains(name))continue;string id;s.GetSessionInstanceIdentifier(out id);result.Add(new KeyValuePair<string,ISimpleAudioVolume>(id??(pid+":"+i),(ISimpleAudioVolume)s));}}
  return result;}
 public static void Duck(float factor,string[] ownNames){var own=new HashSet<string>(ownNames);var ctx=Guid.Empty;
  foreach(var entry in Sessions(own)){float level;entry.Value.GetMasterVolume(out level);if(!original.ContainsKey(entry.Key))original[entry.Key]=level;var target=original[entry.Key]*factor;applied[entry.Key]=target;entry.Value.SetMasterVolume(target,ref ctx);}}
 public static void Restore(string[] ownNames){var own=new HashSet<string>(ownNames);var ctx=Guid.Empty;
  foreach(var entry in Sessions(own)){float before;if(!original.TryGetValue(entry.Key,out before))continue;float now;entry.Value.GetMasterVolume(out now);float set;
   // Only restore if nobody changed the volume in the meantime.
   if(!applied.TryGetValue(entry.Key,out set)||Math.Abs(now-set)<0.02f)entry.Value.SetMasterVolume(before,ref ctx);}
  original.Clear();applied.Clear();}
}
'@
$own=@(${ownNames.map(name=>`'${name.replace(/'/g,"''")}'`).join(',')})
[Console]::Out.WriteLine('ready');[Console]::Out.Flush()
while($null -ne ($line=[Console]::In.ReadLine())){
 try{
  if($line -like 'duck *'){$factor=[float]::Parse($line.Substring(5),[Globalization.CultureInfo]::InvariantCulture);for($step=1;$step -le 5;$step++){[GdrDucking]::Duck([float](1-(1-$factor)*$step/5),$own);Start-Sleep -Milliseconds 60}}
  elseif($line -eq 'restore'){[GdrDucking]::Restore($own)}
  [Console]::Out.WriteLine('ok')
 }catch{[Console]::Out.WriteLine('error')}
 [Console]::Out.Flush()
}
[GdrDucking]::Restore($own)
`;

export class ExternalAudioDucking{
 private child:ChildProcessWithoutNullStreams|null=null;private ducked=false;private queue=Promise.resolve();
 constructor(private readonly platform=process.platform,private readonly executable=process.execPath){}
 private start(){
  if(this.platform!=='win32')return null;
  if(this.child&&!this.child.killed&&this.child.exitCode===null)return this.child;
  const own=[...new Set([path.basename(this.executable,path.extname(this.executable)).toLowerCase(),'gottesdienstregie','electron'])];
  // A script file keeps standard input free for the commands (with "-Command -" PowerShell would read them itself).
  const script=externalDuckingScript(own),file=path.join(os.tmpdir(),`gottesdienstregie-ducking-${createHash('sha256').update(script).digest('hex').slice(0,16)}.ps1`);
  if(!fs.existsSync(file))fs.writeFileSync(file,'\ufeff'+script,'utf8');
  const child=spawn('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',file],{windowsHide:true});
  child.on('error',()=>{if(this.child===child)this.child=null});child.on('exit',()=>{if(this.child===child)this.child=null});
  child.stdout.setEncoding('utf8');child.stderr.resume();
  this.child=child;return child;
 }
 /** Starts the helper in advance so the first announcement is not delayed. */
 prepare(){try{this.start()}catch{/* Ducking of other programs is best effort. */}}
 private send(command:string){
  this.queue=this.queue.then(()=>new Promise<void>(resolve=>{
   let child:ChildProcessWithoutNullStreams|null=null;try{child=this.start()}catch{child=null}
   if(!child){resolve();return}
   const timer=setTimeout(done,4000);let buffer='';
   function done(){clearTimeout(timer);child?.stdout.off('data',read);resolve()}
   function read(chunk:string){buffer+=chunk;if(/(^|\n)(ok|error)\r?\n/.test(buffer))done()}
   child.stdout.on('data',read);child.stdin.write(command+'\n');
  }));
  return this.queue;
 }
 /** percent: remaining volume of the other programs (0–100). null restores. */
 async set(percent:number|null){
  if(this.platform!=='win32')return;
  if(percent===null){if(!this.ducked)return;this.ducked=false;await this.send('restore');return}
  const factor=Math.max(0,Math.min(1,percent/100));this.ducked=true;await this.send(`duck ${factor.toFixed(3)}`);
 }
 dispose(){try{if(this.ducked)this.child?.stdin.write('restore\n');this.child?.stdin.end()}catch{/* closing */}this.child=null}
}
