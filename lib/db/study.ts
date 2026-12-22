import {z} from 'zod'
import Dexie,{liveQuery} from 'dexie'

const id=z.string().min(1)
export const subjectSchema=z.object({id,name:z.string().trim().min(1),created:z.number()})
const base=z.object({id,subjectId:id,created:z.number()})
const point=z.tuple([z.number(),z.number()])
const stroke=z.object({ink:z.string().regex(/^#[0-9a-f]{6}$/i),points:z.array(point).min(1)})
export const entrySchema=z.discriminatedUnion('kind',[
 base.extend({kind:z.literal('note'),title:z.string(),body:z.string(),strokes:z.array(stroke)}),
 base.extend({kind:z.literal('pdf'),title:id,size:z.number().int().positive()}),
 base.extend({kind:z.literal('chat'),body:z.string().trim().min(1)})
])
export const pdfSchema=z.object({id,content:z.string().startsWith('JVBERi0').pipe(z.base64())})
export type Subject=z.infer<typeof subjectSchema>
export type Entry=z.infer<typeof entrySchema>
export type Note=Extract<Entry,{kind:'note'}>
export type Stroke=z.infer<typeof stroke>

export function studyStorage(db:Dexie){
 const subjects=db.table<Subject,string>('subjects')
 const entries=db.table<Entry,string>('entries')
 const files=db.table<z.infer<typeof pdfSchema>,string>('files')
 return {
  snapshot:async()=>({subjects:await subjects.toArray(),entries:await entries.toArray(),files:await files.toArray()}),
  restore:async(s:{subjects:Subject[],entries:Entry[],files:z.infer<typeof pdfSchema>[]} )=>{
    await subjects.bulkAdd(s.subjects)
    await entries.bulkAdd(s.entries)
    await files.bulkAdd(s.files)
  },
  api:{
   watchSubjects:(next:(list:Subject[])=>void,error:(e:unknown)=>void)=>
    liveQuery(()=>subjects.orderBy('created').toArray()).subscribe({next,error}),
   watchEntries:(subjectId:string,next:(list:Entry[])=>void,error:(e:unknown)=>void)=>
    liveQuery(()=>entries.where('subjectId').equals(subjectId).sortBy('created')).subscribe({next,error}),
   saveSubject:(subject:Subject)=>db.transaction('rw',subjects,async()=>{
    const row=subjectSchema.parse(subject)
    if((await subjects.toArray()).some(s=>s.id!==row.id&&s.name.toLowerCase()===row.name.toLowerCase()))
      throw Error('This subject already exists.')
    return subjects.put(row)
   }),
   addEntry:(entry:Entry,content?:string)=>db.transaction('rw',[subjects,entries,files],async()=>{
    if(!await subjects.get(entry.subjectId))throw Error('Subject no longer exists.')
    if(entry.kind==='pdf')await files.add(pdfSchema.parse({id:entry.id,content}))
    return entries.add(entrySchema.parse(entry))
   }),
   editNote:(noteId:string,change:Partial<Pick<Note,'title'|'body'|'strokes'>>)=>db.transaction('rw',entries,async()=>{
    const note=await entries.get(noteId)
    if(note?.kind!=='note')throw Error('Note no longer exists.')
    await entries.put(entrySchema.parse({...note,...change}))
   }),
   pdf:async(id:string)=>{
    const row=await files.get(id)
    if(!row)throw Error('File unavailable.')
    return new Blob([Uint8Array.from(atob(row.content),c=>c.charCodeAt(0))],{type:'application/pdf'})
   },
   removeEntry:(id:string)=>db.transaction('rw',[entries,files],async()=>{
    await entries.delete(id)
    await files.delete(id)
   }),
   removeSubject:(id:string)=>db.transaction('rw',[subjects,entries,files],async()=>{
    const rows=entries.where('subjectId').equals(id)
    await files.bulkDelete(await rows.primaryKeys())
    await rows.delete()
    await subjects.delete(id)
   })
  }
 }
}

