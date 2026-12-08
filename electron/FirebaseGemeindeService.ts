import {isLocalTestEventKey} from '../shared/localTestEvents';
export type RawCommunityRecord=Record<string,unknown>;
export type RawChurchEvent=RawCommunityRecord&{eventKey:string};
export type RawAnnouncement=RawCommunityRecord&{messageId:string};
import type {CommunitySnapshotCache} from './CommunitySnapshotCache';
export type CommunityConnectionState={connected:boolean;mode:'online'|'offline-cache'|'empty'|'error';updatedAt:number;loaded?:{events:boolean;rooms:boolean;announcements:boolean}};

export interface CommunityRealtimeAdapter{
  watchChildren(path:'veranstaltungen'|'meldungen'|'rooms',handlers:{added:(key:string,value:unknown)=>void;changed:(key:string,value:unknown)=>void;removed:(key:string)=>void;synced?:(keys:string[])=>void}):()=>void;
  watchConnection(listener:(connected:boolean)=>void):()=>void;
  updateEvent?(eventKey:string,patch:Record<string,unknown>):Promise<void>;
}

type Listener<T>=(value:readonly T[])=>void;

type Collection='events'|'rooms'|'announcements';
export class FirebaseGemeindeService{
  private events=new Map<string,RawChurchEvent>();
  private announcements=new Map<string,RawAnnouncement>();
  private rooms=new Map<string,RawCommunityRecord&{roomId:string}>();
  private eventListeners=new Set<Listener<RawChurchEvent>>();
  private announcementListeners=new Set<Listener<RawAnnouncement>>();
  private roomListeners=new Set<Listener<RawCommunityRecord&{roomId:string}>>();
  private connectionListeners=new Set<(state:CommunityConnectionState)=>void>();
  private stopEvents?:()=>void;private stopAnnouncements?:()=>void;private stopRooms?:()=>void;private stopConnection?:()=>void;
  private synced=new Set<Collection>();private cached=new Set<Collection>();
  private connectionState?:CommunityConnectionState;
  private revision:Record<Collection,number>={events:0,rooms:0,announcements:0};
  private dirty=new Set<Collection>();private dataChangedAt=0;
  private flushTimer?:ReturnType<typeof setTimeout>;private persistTimer?:ReturnType<typeof setTimeout>;
  private cacheRestore?:Promise<void>;private disposed=false;
  constructor(private readonly adapter:CommunityRealtimeAdapter,private readonly cache?:CommunitySnapshotCache){}
  updateEvent(eventKey:string,patch:Record<string,unknown>){
    if(isLocalTestEventKey(eventKey)){this.localTestEvents=this.localTestEvents.map(event=>(event as {eventKey?:string}).eventKey===eventKey?{...event,...patch}:event);this.dirty.add('events');this.scheduleFlush();return Promise.resolve()}
    if(!eventKey.trim()||!this.adapter.updateEvent)throw new Error('EVENT_UPDATE_UNAVAILABLE');return this.adapter.updateEvent(eventKey,patch)}

  /** Local test events (test presentation): delivered with the real events, never persisted or written to Firebase. */
  private localTestEvents:RawChurchEvent[]=[];
  setLocalTestEvents(events:RawChurchEvent[]){this.localTestEvents=events;this.dirty.add('events');this.scheduleFlush()}
  private eventValues(){const local=new Set(this.localTestEvents.map(event=>(event as {eventKey?:string}).eventKey));return [...[...this.events.values()].filter(event=>!local.has((event as {eventKey?:string}).eventKey)),...this.localTestEvents]}
  subscribeEvents(listener:Listener<RawChurchEvent>):()=>void{
    const revision=this.revision.events;this.eventListeners.add(listener);
    if(!this.stopEvents)this.stopEvents=this.adapter.watchChildren('veranstaltungen',{
      added:(key,value)=>this.upsert('events',key,value),changed:(key,value)=>this.upsert('events',key,value),
      removed:key=>{this.events.delete(key);this.changed('events')},synced:keys=>this.synchronize('events',keys),
    });
    if(revision===this.revision.events&&(this.synced.has('events')||this.cached.has('events')||this.localTestEvents.length))listener(this.eventValues());
    return()=>this.eventListeners.delete(listener);
  }
  subscribeAnnouncements(listener:Listener<RawAnnouncement>):()=>void{
    const revision=this.revision.announcements;this.announcementListeners.add(listener);
    if(!this.stopAnnouncements)this.stopAnnouncements=this.adapter.watchChildren('meldungen',{
      added:(key,value)=>this.upsert('announcements',key,value),changed:(key,value)=>this.upsert('announcements',key,value),
      removed:key=>{this.announcements.delete(key);this.changed('announcements')},synced:keys=>this.synchronize('announcements',keys),
    });
    if(revision===this.revision.announcements&&(this.synced.has('announcements')||this.cached.has('announcements')))listener([...this.announcements.values()]);
    return()=>this.announcementListeners.delete(listener);
  }
  subscribeRooms(listener:Listener<RawCommunityRecord&{roomId:string}>):()=>void{
    const revision=this.revision.rooms;this.roomListeners.add(listener);
    if(!this.stopRooms)this.stopRooms=this.adapter.watchChildren('rooms',{
      added:(key,value)=>this.upsert('rooms',key,value),changed:(key,value)=>this.upsert('rooms',key,value),
      removed:key=>{this.rooms.delete(key);this.changed('rooms')},synced:keys=>this.synchronize('rooms',keys),
    });
    if(revision===this.revision.rooms&&(this.synced.has('rooms')||this.cached.has('rooms')))listener([...this.rooms.values()]);
    return()=>this.roomListeners.delete(listener);
  }
  subscribeConnection(listener:(state:CommunityConnectionState)=>void):()=>void{
    this.connectionListeners.add(listener);if(this.connectionState)listener(this.connectionState);
    if(!this.stopConnection){
      this.stopConnection=this.adapter.watchConnection(connected=>{
        this.publishConnection({connected,mode:connected?'online':this.events.size||this.rooms.size||this.announcements.size?'offline-cache':'empty',updatedAt:this.connectionState?.updatedAt??(this.synced.size===3?this.dataChangedAt:0)});
        if(!connected)void this.restoreCache();
      });
      // Cached local content is useful even while a healthy connection is still
      // downloading its first snapshot. Authentication remains a separate gate.
      void this.restoreCache();
    }
    return()=>this.connectionListeners.delete(listener);
  }
  private upsert(kind:Collection,key:string,value:unknown){
    if(value&&typeof value==='object'){
      if(kind==='events')this.events.set(key,{...value as RawCommunityRecord,eventKey:key});
      else if(kind==='rooms')this.rooms.set(key,{...value as RawCommunityRecord,roomId:key});
      else this.announcements.set(key,{...value as RawCommunityRecord,messageId:key});
    }
    this.changed(kind);
  }
  private changed(kind:Collection){
    this.dataChangedAt=Date.now();
    // Firebase emits one child_added per initial record before onValue. Never
    // transmit the entire growing catalog once for each of those children.
    if(!this.synced.has(kind)||this.disposed)return;
    this.dirty.add(kind);this.scheduleFlush();
  }
  private synchronize(kind:Collection,keys:string[]){
    if(this.disposed)return;const keep=new Set(keys),records=kind==='events'?this.events:kind==='rooms'?this.rooms:this.announcements;
    for(const key of records.keys())if(!keep.has(key))records.delete(key);
    const first=!this.synced.has(kind);this.synced.add(kind);this.dataChangedAt=Date.now();
    if(first){this.deliver(kind);this.publishReadiness();this.schedulePersist()}
    else{this.dirty.add(kind);this.scheduleFlush()}
  }
  private scheduleFlush(){
    if(this.flushTimer||this.disposed)return;
    this.flushTimer=setTimeout(()=>{this.flushTimer=undefined;if(this.disposed)return;for(const kind of [...this.dirty])this.deliver(kind);this.publishReadiness();this.schedulePersist()},16);
    this.flushTimer.unref?.();
  }
  private deliver(kind:Collection){
    this.dirty.delete(kind);this.revision[kind]++;
    if(kind==='events'){const values=this.eventValues();this.eventListeners.forEach(next=>next(values))}
    else if(kind==='rooms'){const values=[...this.rooms.values()];this.roomListeners.forEach(next=>next(values))}
    else{const values=[...this.announcements.values()];this.announcementListeners.forEach(next=>next(values))}
  }
  private publishConnection(state:CommunityConnectionState){
    const next={...state,loaded:{events:this.synced.has('events'),rooms:this.synced.has('rooms'),announcements:this.synced.has('announcements')}};
    if(JSON.stringify(next)===JSON.stringify(this.connectionState))return;
    this.connectionState=next;this.connectionListeners.forEach(listener=>listener(next));
  }
  private publishReadiness(){if(this.connectionState)this.publishConnection({...this.connectionState,...(this.connectionState.connected&&this.synced.size===3?{updatedAt:this.dataChangedAt}: {})})}
  private schedulePersist(){
    if(!this.cache||this.persistTimer||!this.connectionState?.connected||this.synced.size!==3||this.disposed)return;
    this.persistTimer=setTimeout(()=>{this.persistTimer=undefined;void this.persist()},50);this.persistTimer.unref?.();
  }
  private async persist(){try{if(this.cache&&this.connectionState?.connected&&this.synced.size===3)await this.cache.write({events:[...this.events.values()],rooms:[...this.rooms.values()],announcements:[...this.announcements.values()]})}catch{/* Cache failure must not interrupt live output. */}}
  private restoreCache():Promise<void>{
    if(!this.cache||this.disposed)return Promise.resolve();if(this.cacheRestore)return this.cacheRestore;
    const restore=(async()=>{
      const snapshot=await this.cache!.read(record=>this.isStillValid(record));if(this.disposed)return;
      if(!this.synced.has('events')&&snapshot.events.length){this.events=new Map([...snapshot.events.map(item=>[item.eventKey,item] as const),...this.events]);this.cached.add('events');this.deliver('events')}
      if(!this.synced.has('rooms')&&snapshot.rooms.length){this.rooms=new Map([...snapshot.rooms.map(item=>[item.roomId,item] as const),...this.rooms]);this.cached.add('rooms');this.deliver('rooms')}
      if(!this.synced.has('announcements')&&snapshot.announcements.length){this.announcements=new Map([...snapshot.announcements.map(item=>[item.messageId,item] as const),...this.announcements]);this.cached.add('announcements');this.deliver('announcements')}
      // Read the current connection after disk IO: an older read must never
      // turn a newly connected service back into OFFLINE.
      const current=this.connectionState;
      if(current?.connected)this.publishConnection({...current,updatedAt:Math.max(current.updatedAt,snapshot.updatedAt??0)});
      else this.publishConnection({connected:false,mode:this.events.size||this.rooms.size||this.announcements.size?'offline-cache':snapshot.mode,updatedAt:Math.max(current?.updatedAt??0,snapshot.updatedAt??0)});
    })().catch(()=>{}).finally(()=>{if(this.cacheRestore===restore)this.cacheRestore=undefined});
    this.cacheRestore=restore;return restore;
  }
  dispose(){
    this.disposed=true;clearTimeout(this.flushTimer);clearTimeout(this.persistTimer);if(this.persistTimer)void this.persist();this.flushTimer=this.persistTimer=undefined;
    this.stopEvents?.();this.stopAnnouncements?.();this.stopRooms?.();this.stopConnection?.();this.stopEvents=this.stopAnnouncements=this.stopRooms=this.stopConnection=undefined;
    this.eventListeners.clear();this.announcementListeners.clear();this.roomListeners.clear();this.connectionListeners.clear();this.dirty.clear();
  }
  private isStillValid(record:RawChurchEvent|RawAnnouncement){
    if(record.trash===true)return false;
    const raw=('messageId'in record?record.giltBis:record.Verspaetungsenddatum??record.ende_datum) as unknown;
    if(!raw||String(raw).trim().toLowerCase()==='bis auf weiteres')return true;
    const day=String(raw),clock=String(record.Verspaetungsenduhrzeit??record.ende_uhrzeit??'');
    const date=/^\d{4}-\d{2}-\d{2}$/.test(day)?new Date(day+'T'+(!('messageId'in record)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)?clock+':00':'23:59:59.999')):new Date(day);
    return Number.isNaN(date.getTime())||date.getTime()>=Date.now();
  }
}

export async function createCommunityRealtimeAdapter():Promise<CommunityRealtimeAdapter>{
  const [{getApp,getApps,initializeApp},{getDatabase,onChildAdded,onChildChanged,onChildRemoved,onValue,ref,update}]=await Promise.all([import('firebase/app'),import('firebase/database')]);
  const name='gottesdienstregie-community-main';
  const app=getApps().find(entry=>entry.name===name)??initializeApp({apiKey:'AIzaSyB0fmfjqC8aPyOEZxLjk1TfQal_s5xZFAM',authDomain:'philippusgemeindebie.firebaseapp.com',databaseURL:'https://philippusgemeindebie-default-rtdb.europe-west1.firebasedatabase.app',projectId:'philippusgemeindebie',storageBucket:'philippusgemeindebie.firebasestorage.app',messagingSenderId:'429968461937',appId:'1:429968461937:web:3c0f654404ec5d0e24cbd0'},name);
  const database=getDatabase(getApp(name)??app);
  return{
    watchChildren:(path,handlers)=>{const target=ref(database,path),stops=[onChildAdded(target,snapshot=>handlers.added(snapshot.key!,snapshot.val())),onChildChanged(target,snapshot=>handlers.changed(snapshot.key!,snapshot.val())),onChildRemoved(target,snapshot=>handlers.removed(snapshot.key!)),onValue(target,snapshot=>handlers.synced?.((()=>{const keys:string[]=[];snapshot.forEach(child=>{if(child.key)keys.push(child.key)});return keys})()))];return()=>stops.forEach(stop=>stop())},
    watchConnection:listener=>onValue(ref(database,'.info/connected'),snapshot=>listener(snapshot.val()===true)),
    updateEvent:async(eventKey,patch)=>{await update(ref(database,`veranstaltungen/${eventKey}`),patch)},
  };
}
