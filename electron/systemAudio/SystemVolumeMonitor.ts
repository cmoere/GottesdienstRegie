import {execFile,spawn,type ChildProcess} from 'node:child_process';

export type SystemVolumeState={muted:boolean;volume:number|null;supported:boolean};

/** Parses the output of the platform probes into one state; unknown output counts as "not supported". */
export function parseVolumeProbe(platform:NodeJS.Platform,output:string):SystemVolumeState{
 const text=output.trim();
 if(platform==='darwin'){const volume=/output volume:(\d+|missing value)/.exec(text)?.[1],muted=/output muted:(true|false|missing value)/.exec(text)?.[1];if(!volume&&!muted)return {muted:false,volume:null,supported:false};const level=volume&&volume!=='missing value'?Number(volume):null;return {muted:muted==='true',volume:level,supported:true}}
 if(platform==='win32'){const match=/^(\d{1,3})\s+(True|False)$/im.exec(text);return match?{volume:Number(match[1]),muted:match[2]==='True',supported:true}:{muted:false,volume:null,supported:false}}
 const mute=/Mute:\s*(yes|no)/i.exec(text)?.[1],volume=/(\d{1,3})%/.exec(text)?.[1];
 return mute||volume?{muted:mute?.toLowerCase()==='yes',volume:volume?Number(volume):null,supported:true}:{muted:false,volume:null,supported:false};
}
export const isSilent=(state:SystemVolumeState)=>state.supported&&(state.muted||state.volume===0);

// Windows: one long-running PowerShell reads the default output endpoint through Core Audio every two seconds.
const windowsScript=`$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IAudioEndpointVolume{int a();int b();int c();int d();int e();int f();int GetMasterVolumeLevelScalar(out float level);int g();int h();int i();int j();int SetMute(bool mute,Guid ctx);int GetMute(out bool mute);}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IMMDevice{int Activate(ref Guid id,int ctx,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)]out object o);}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IMMDeviceEnumerator{int a();int GetDefaultAudioEndpoint(int flow,int role,out IMMDevice d);}
[ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]class Enumerator{}
public static class GdrVolume{public static string Read(){var e=(IMMDeviceEnumerator)(new Enumerator());IMMDevice d;e.GetDefaultAudioEndpoint(0,1,out d);var id=typeof(IAudioEndpointVolume).GUID;object o;d.Activate(ref id,23,IntPtr.Zero,out o);var v=(IAudioEndpointVolume)o;float l;v.GetMasterVolumeLevelScalar(out l);bool m;v.GetMute(out m);return ((int)Math.Round(l*100))+" "+m;}}
'@
while($true){try{[Console]::Out.WriteLine([GdrVolume]::Read())}catch{[Console]::Out.WriteLine('unknown')};[Console]::Out.Flush();Start-Sleep -Seconds 2}`;

/** Watches mute and volume of the default output device and reports changes. Never changes the volume itself. */
export class SystemVolumeMonitor{
 private timer?:ReturnType<typeof setInterval>;private child?:ChildProcess;private last='';
 constructor(private readonly onChange:(state:SystemVolumeState)=>void,private readonly platform:NodeJS.Platform=process.platform){}
 private emit(state:SystemVolumeState){const key=JSON.stringify(state);if(key===this.last)return;this.last=key;this.onChange(state)}
 start(){
  if(this.timer||this.child)return;
  if(this.platform==='win32'){
   try{
    const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command','-'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    this.child=child;child.stdin?.end(windowsScript);
    let buffer='';child.stdout?.on('data',chunk=>{buffer+=String(chunk);const lines=buffer.split(/\r?\n/);buffer=lines.pop()??'';for(const line of lines)if(line.trim())this.emit(parseVolumeProbe('win32',line))});
    child.on('error',()=>this.emit({muted:false,volume:null,supported:false}));child.on('exit',()=>{if(this.child===child)this.child=undefined});
   }catch{this.emit({muted:false,volume:null,supported:false})}
   return;
  }
  const probe=()=>{
   const [command,args]=this.platform==='darwin'?['osascript',['-e','get volume settings']]:['sh',['-c','pactl get-sink-mute @DEFAULT_SINK@; pactl get-sink-volume @DEFAULT_SINK@']] as [string,string[]];
   execFile(command,args,{timeout:4000,windowsHide:true},(error,stdout)=>this.emit(error?{muted:false,volume:null,supported:false}:parseVolumeProbe(this.platform,String(stdout))));
  };
  probe();this.timer=setInterval(probe,3000);
 }
 stop(){if(this.timer)clearInterval(this.timer);this.timer=undefined;this.child?.kill();this.child=undefined}
}
