import fs from 'node:fs/promises';
import {buildStatisticsQuestions,parseWorldBank,statisticsCountries,statisticsIndicators,type StatisticsValue} from '../shared/statisticsQuiz';
import type {QuizQuestion} from '../shared/screenQuiz';
import {createBoundedFetcher} from './externalLoop/http';
const bounded=createBoundedFetcher();

type Stored={fetchedAt:number;data:Record<string,StatisticsValue[]>};
const DAY=86400000;
/** Loads the open World Bank indicators once a day, keeps the last good copy on disk for offline use and builds the
 *  number questions from it. */
export class StatisticsQuizService{
 private stored:Stored|null=null;private pending:Promise<QuizQuestion[]>|null=null;
 constructor(private readonly file:string,private readonly fetchJson:(url:string)=>Promise<unknown>=async url=>JSON.parse(await bounded(url,AbortSignal.timeout(15000))),private readonly now:()=>number=Date.now){}
 private questions(){return this.stored?buildStatisticsQuestions(this.stored.data,Math.floor(this.now()/DAY)):[]}
 read():Promise<QuizQuestion[]>{
  if(this.pending)return this.pending;
  this.pending=this.load().finally(()=>{this.pending=null});return this.pending;
 }
 private async load(){
  if(!this.stored){try{const value=JSON.parse(await fs.readFile(this.file,'utf8')) as Stored;if(value&&typeof value.fetchedAt==='number'&&value.data&&typeof value.data==='object')this.stored=value}catch{/* no copy yet */}}
  if(this.stored&&this.now()-this.stored.fetchedAt<DAY)return this.questions();
  try{
   const countries=Object.keys(statisticsCountries).join(';'),data:Record<string,StatisticsValue[]>={};
   await Promise.all(statisticsIndicators.map(async indicator=>{try{data[indicator.code]=parseWorldBank(await this.fetchJson(`https://api.worldbank.org/v2/country/${countries}/indicator/${indicator.code}?format=json&mrnev=1&per_page=500`))}catch{/* one indicator may fail */}}));
   if(Object.values(data).filter(rows=>rows.length>=4).length>=3){this.stored={fetchedAt:this.now(),data};await fs.writeFile(this.file,JSON.stringify(this.stored)).catch(()=>{})}
  }catch{/* offline: keep the last copy */}
  return this.questions();
 }
}
