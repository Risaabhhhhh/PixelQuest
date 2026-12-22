import type { ComponentProps, ReactNode } from 'react'

const paths = {
 clock:'M6 1h4v1h3v2h2v9h-2v2H3v-2H1V4h2V2h3z M4 4v1H3v7h2v1h6v-1h2V5h-1V4z M7 5h2v3h2v2H7z',
 heart:'M1 4h2V2h4v2h2V2h4v2h2v6h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1z',
 leaf:'M1 14h2V7h2V5h3V3h5V1h2v8h-2v3h-3v2H5v2H1z M5 12h2v-2h2V8h2V6H9v2H7v2H5z',
 play:'M3 1h2v2h3v2h3v2h3v2h-3v2H8v2H5v2H3z',
 pause:'M3 2h4v12H3zM9 2h4v12H9z',
 list:'M1 2h3v3H1zM6 2h9v3H6zM1 7h3v3H1zM6 7h9v3H6zM1 12h3v3H1zM6 12h9v3H6z',
 plus:'M7 2h2v5h5v2H9v5H7V9H2V7h5z',
 check:'M1 8h2v2h2v2h2v-2h2V8h2V6h2V4h2v4h-2v2h-2v2H9v2H5v-1H3v-2H1z',
}
export function Icon({name}:{name:keyof typeof paths}){
 return <svg aria-hidden viewBox="0 0 16 16" width="20" height="20" shapeRendering="crispEdges"><path fill="currentColor" fillRule="evenodd" d={paths[name]}/></svg>
}
export function Panel({title,icon,children}:{title:string,icon:keyof typeof paths,children:ReactNode}){
 return <section className="frame"><h2><Icon name={icon}/>{title}</h2>{children}</section>
}
export function Button({variant='primary',...props}:ComponentProps<'button'> & {variant?:'primary'|'secondary'}){
 return <button type="button" className={variant} {...props}/>
}
export function Input(props:ComponentProps<'input'>){return <input className="field" {...props}/>}
export function Tag({children}:{children:ReactNode}){return <span className="tag">{children}</span>}
export function Segments({label,options,value,onChange}:{label:string,options:string[],value:string,onChange:(s:string)=>void}){
 return <div className="segments" role="group" aria-label={label}>{options.map(o=><button type="button" key={o} aria-pressed={o===value} onClick={()=>onChange(o)}>{o}</button>)}</div>
}
export function Progress({value,color}:{value:number,color:string}){
 return <div className="meter" role="progressbar" aria-label="Focus progress" aria-valuenow={Math.round(value*100)}>{Array.from({length:20},(_,i)=><i key={i} style={{background:i<Math.floor(value*20)?color:undefined}}/>)}</div>
}
export const colors = {
 Peach:'#f2a877', Rose:'#e88079', Honey:'#f4c65d', Lemon:'#f4df89', Grass:'#a8c97f', Mint:'#7cc4a4',
 Lagoon:'#6bb6bd', Sky:'#8fbfea', Iris:'#a79adb', Lilac:'#d3a7df', Berry:'#e99ab4', Wood:'#c8874f'
}
export function Swatches({value,onChange}:{value:string,onChange:(s:string)=>void}){
 return <div className="swatches">{Object.entries(colors).map(([name,c])=><button type="button" key={c} title={name} aria-label={name} aria-pressed={value===c} style={{background:c}} onClick={()=>onChange(c)}>{value===c&&<Icon name="check"/>}</button>)}</div>
}
