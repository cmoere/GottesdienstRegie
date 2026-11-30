import type {SermonSource} from '../shared/SermonCatalog';
export async function createSermonSource():Promise<SermonSource>{
 const [{getApp},{getDatabase,onValue,ref}]=await Promise.all([import('firebase/app'),import('firebase/database')]);
 const database=getDatabase(getApp('gottesdienstregie-community-main'));
 return(next,error)=>{const stops=(['predigten','series'] as const).map(path=>onValue(ref(database,path),snapshot=>next(path,snapshot.val()??{}),error));return()=>stops.forEach(stop=>stop())};
}
