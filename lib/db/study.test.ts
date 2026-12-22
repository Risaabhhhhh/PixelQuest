import 'fake-indexeddb/auto'
import {test,expect} from 'vitest'
import {createRepository} from '.'
import {emptyBackup,parseBackup} from './backup'

test('subject material survives JSON restore and is removed with its subject',async()=>{
 const repo=createRepository(crypto.randomUUID())
 const {study}=repo
 await study.saveSubject({id:'a',name:'Python',created:1})
 await study.saveSubject({id:'b',name:'Music',created:2})
 await expect(study.saveSubject({id:'c',name:'python',created:3})).rejects.toThrow('already')
 const base={subjectId:'a',created:3}
 await study.addEntry({...base,id:'n',kind:'note',title:'Lists',body:'items',strokes:[]})
 await study.editNote('n',{strokes:[{ink:'#aabbcc',points:[[1,4],[3,5]]}]})
 await study.addEntry({...base,id:'file',kind:'pdf',title:'Lesson.pdf',size:8},btoa('%PDF-1.4'))
 await study.addEntry({...base,subjectId:'b',kind:'chat',id:'chat',body:'What is tempo?'})
 const backup=JSON.parse(JSON.stringify(await repo.backup()))
 await repo.replace(emptyBackup())
 await repo.replace(backup)
 expect(await repo.backup()).toEqual(backup)
 expect(await (await study.pdf('file')).text()).toBe('%PDF-1.4')
 await expect(repo.replace({...backup,files:[]})).rejects.toThrow('Missing PDF')
 await study.removeSubject('a')
 const after=await repo.backup()
 expect(after.entries.map(e=>e.id)).toEqual(['chat'])
 expect(after.files).toEqual([])
 repo.close()
})
test('older backups import with empty notebooks',()=>{
 const {subjects,entries,files,...legacy}=emptyBackup()
 expect(parseBackup(legacy)).toEqual(emptyBackup())
})

