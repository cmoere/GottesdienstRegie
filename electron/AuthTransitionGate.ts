/** Serializes native session transitions and removes partially saved sessions when an attempt is cancelled. */
export class AuthTransitionGate{
 private generation=0;private queue:Promise<unknown>=Promise.resolve();
 begin(){return ++this.generation}
 assert(ticket:number){if(ticket!==this.generation)throw Error('TWO_FACTOR_EXPIRED')}
 cancel(ticket:number){if(ticket===this.generation)this.generation++}
 inspect<T>(operation:()=>Promise<T>):Promise<T>{const next=this.queue.then(operation);this.queue=next.catch(()=>{});return next}
 commit<T>(ticket:number,operation:(assertCurrent:()=>void)=>Promise<T>,rollback?:()=>Promise<void>):Promise<T>{
  const next=this.queue.then(async()=>{
   this.assert(ticket);
   try{const result=await operation(()=>this.assert(ticket));this.assert(ticket);return result}
   catch(error){await rollback?.();throw error}
  });
  this.queue=next.catch(()=>{});return next;
 }
}
