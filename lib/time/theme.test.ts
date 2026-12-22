import {test,expect} from 'vitest'
import {nextThemeChange,roomTheme} from '.'
import {defaults} from '../models'
test('day and night switch at 6 local time and previews expire',()=>{
 const at=(hour:number)=>+new Date(2026,4,6,hour)
 expect(roomTheme(defaults,at(6)-1)).toBe('night')
 expect(roomTheme(defaults,at(6))).toBe('day')
 expect(roomTheme(defaults,at(18)-1)).toBe('day')
 expect(roomTheme(defaults,at(18))).toBe('night')
 expect(nextThemeChange(at(19))).toBe(at(30))
 expect(nextThemeChange(at(6))).toBe(at(18))
 expect(nextThemeChange(at(5))).toBe(at(6))
 expect(roomTheme({...defaults,previewUntil:at(6)},at(4))).toBe('day')
 expect(roomTheme({...defaults,autoTheme:false},at(22))).toBe('day')
})
