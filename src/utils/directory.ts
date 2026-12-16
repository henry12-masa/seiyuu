import {normalizeVoiceQuery,parseWorks,type VoiceFields} from './voices';
import {getRequestContext} from 'emdash/request-context';
export interface VoiceDirectoryRow { id:string;slug:string;title:string;reading:string|null;roman:string|null;agency:string|null;official_url:string|null;works:string|null;excerpt:string|null;deleted_at:string|null;status:string;published_at:string|null; }
export interface DirectoryVoice {id:string;databaseId:string;fields:string[];data:VoiceFields&{excerpt:string};}

/** Public projection only: avoids loading every article body for directories. */
export async function getVoiceDirectory(locals:App.Locals):Promise<DirectoryVoice[]> {
 const scopedDb=getRequestContext()?.db as App.Locals['emdash']['db']|undefined;
 const connection=scopedDb??locals.emdash?.db;
 if(!connection)throw new Error('Public directory database is unavailable');
 const db=connection.$extendTables<{ec_posts:VoiceDirectoryRow}>();
 const [rows,terms]=await Promise.all([
  db.selectFrom('ec_posts').select(['id','slug','title','reading','roman','agency','official_url','works','excerpt']).where('status','=','published').where('deleted_at','is',null).where('published_at','is not',null).execute(),
  db.selectFrom('content_taxonomies').innerJoin('taxonomies','taxonomies.id','content_taxonomies.taxonomy_id').select(['content_taxonomies.entry_id','taxonomies.slug']).where('content_taxonomies.collection','=','posts').where('taxonomies.name','=','category').execute(),
 ]);
 const fields=new Map<string,string[]>();for(const term of terms){const values=fields.get(term.entry_id)??[];values.push(term.slug);fields.set(term.entry_id,values)}
 return rows.map(row=>({id:row.slug,databaseId:row.id,fields:fields.get(row.id)??[],data:{title:row.title,reading:row.reading??'',roman:row.roman??'',agency:row.agency??'',official_url:row.official_url??'',works:row.works??'',excerpt:row.excerpt??''}}));
}
export const fieldLabels:Record<string,string>={anime:'アニメ',game:'ゲーム',dubbing:'吹き替え',narration:'ナレーション',radio:'ラジオ'};
export function matchesVoice(voice:DirectoryVoice,query:string){return normalizeVoiceQuery([voice.data.title,voice.data.reading,voice.data.roman,voice.data.agency,voice.data.works].join(' ')).includes(normalizeVoiceQuery(query))}
export function workKey(title:string){return normalizeVoiceQuery(title).replace(/[「」『』]/g,'')}
export function buildWorkIndex(voices:DirectoryVoice[]){const map=new Map<string,{title:string;actors:Array<{voice:DirectoryVoice;role:string}>}>();for(const voice of voices)for(const work of parseWorks(voice.data.works)){const key=workKey(work.title);const item=map.get(key)??{title:work.title,actors:[]};if(!item.actors.some(actor=>actor.voice.id===voice.id&&actor.role===work.role))item.actors.push({voice,role:work.role});map.set(key,item)}return [...map.values()].sort((a,b)=>a.title.localeCompare(b.title,'ja'))}
export function pageNumber(value:string|null,max:number){const n=Number(value);return Number.isInteger(n)&&n>0?Math.min(n,Math.max(1,max)):1}

