/// <reference types="vite/client" />
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {COURSE_MODULES,type CourseModule} from './courseCoverage';
import {splitCourseReading} from '../../../shared/course-reading.mjs';

// Vite lazily compiles the author-owned source. The shared parser is also
// used by the full course; the reader never inserts Markdown as HTML.
const sources=import.meta.glob<string>(['../../../курс по автоэлектрике/Module_*.md','!../../../курс по автоэлектрике/*_questions.md'],{query:'?raw',import:'default'});
export const materialUrl=(module:CourseModule)=>'https://github.com/onoqaz/firstVariant/blob/main/'+encodeURIComponent('курс по автоэлектрике')+'/'+encodeURIComponent(module.file);
type Navigate=(id:string)=>void;
// One conservative inline pass: recognized links retain their routing;
// simple emphasis and code become inert React nodes, never inserted HTML.
// Nested/unmatched delimiter runs remain literal; fenced blocks bypass it.
function readingInline(text:string,onNavigate?:Navigate):ReactNode[]{
 const tokens=text.matchAll(/(?<![!\\])\[(?<label>[^\]\n]+)\]\((?<destination>(?:\.\/)?Module_[^()\n]+\.md|https?:\/\/[^\s()<>"']+)\)|(?<![\\`])`(?<code>[^`\r\n]+)`(?!`)|(?<![\\*\p{L}\p{N}])\*\*(?<strong>[^\s*`\[\]\\](?:[^*`\[\]\\\r\n]*[^\s*`\[\]\\])?)\*\*(?![*\p{L}\p{N}])|(?<![\p{L}\p{N}\\*])\*(?<em>[^\s*`\[\]\\](?:[^*`\[\]\\\r\n]*[^\s*`\[\]\\])?)\*(?![\p{L}\p{N}*])/gu);
 const parts:ReactNode[]=[];let offset=0;
 for(const match of tokens){
  if(match.index===undefined||!match.groups)continue;
  const {label,destination,code,strong,em}=match.groups;
  let part:ReactNode;
  if(code!==undefined)part=<code key={match.index}>{code}</code>;
  else if(strong!==undefined)part=<strong key={match.index}>{strong}</strong>;
  else if(em!==undefined)part=<em key={match.index}>{em}</em>;
  else{
   if(!destination)continue;
   const target=COURSE_MODULES.find(m=>m.file===destination.replace(/^\.\//,''));
   let external:URL|undefined;
   if(!target){
    try{
     const url=new URL(destination);
     if((url.protocol==='https:'||url.protocol==='http:')&&!url.username&&!url.password)external=url;
    }catch{/* Unknown or invalid link remains literal. */}
   }
   if(target)part=<a key={match.index} href={materialUrl(target)} data-course-link={target.id}
     target={onNavigate?undefined:'_blank'} rel="noopener noreferrer" onClick={onNavigate?event=>{event.preventDefault();onNavigate(target.id);}:undefined}>{label}</a>;
   else if(external)part=<a key={match.index} href={external.href} target="_blank" rel="noopener noreferrer" data-course-source-link>{label}</a>;
   else continue;
  }
  parts.push(text.slice(offset,match.index),part);offset=match.index+match[0].length;
 }
 parts.push(text.slice(offset));
 return parts;
}
// The authored SVG tree is materialized by the existing sync-course step.
// Only the exact local relative pattern is accepted; SVG is an inert image,
// not inserted markup or a directly navigable SVG document.
function CourseFigure({alt,path,raw}:{alt:string;path:string;raw:string}){
 const [zoom,setZoom]=useState(false),[failed,setFailed]=useState(false);
 const src=import.meta.env.BASE_URL+'course-images/'+path;
 const size=COURSE_MODULES.find(m=>path.startsWith('module_'+m.id+'/'))?.figures.find(f=>f.path===path);
 if(failed)return <span role="status">{raw}</span>;
 return <figure className="course-reading-figure" data-course-figure={path}>
  <div className={'course-figure-image-scroll'+(zoom?' zoomed':'')} tabIndex={zoom?0:undefined} aria-label={alt}>
   <img src={src} alt={alt} width={size?.width??1000} height={size?.height??570} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>
  </div>
  <figcaption>{alt}</figcaption>
  <button type="button" className="secondary course-figure-zoom" aria-pressed={zoom} onClick={()=>setZoom(v=>!v)}>{zoom?'Уменьшить':'Увеличить'}</button>
 </figure>;
}
// Only unambiguous standalone headings, simple lists, authored images and pipe tables become
// elements. Unknown syntax stays escaped text; fenced code stays literal.
function ReadingText({text,onNavigate,testId}:{text:string;onNavigate?:Navigate;testId?:string}){
 const lines=text.match(/[^\n]*\n|[^\n]+$/g)??[];
 const blocks:ReactNode[]=[];let buffer='',fence='',fenced=false;
 const flush=(key:number)=>{if(buffer){blocks.push(<span key={'text-'+key}>{fenced?buffer:readingInline(buffer,onNavigate)}</span>);buffer='';}};
 const bare=(line:string)=>line.replace(/\r?\n$/,'');
 const bullet=(line:string)=>/^-(?: )(?!(?:\[[ xX]\]))\S.*$/.test(bare(line));
 // Ordinary single-backtick code inside a cell is inert inline text.
 // Ambiguous escaped pipes, unmatched/multiple delimiters or a pipe
 // inside code remain raw, never split into misleading columns.
 const pipeRow=(line:string):string[]|null=>{
  const content=bare(line);if(!/^\|.*\|\s*$/.test(content)||/\\[|`]|``/.test(content))return null;
  let code=false;for(const char of content){if(char==='`')code=!code;else if(char==='|'&&code)return null;}if(code)return null;
  return content.trimEnd().slice(1,-1).split('|').map(cell=>cell.trim());
 };
 for(let i=0;i<lines.length;i++){
  const line=lines[i],body=bare(line);
  if(fence){
   buffer+=line;
   const closing=body.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
   if(closing&&closing[1][0]===fence[0]&&closing[1].length>=fence.length){flush(i);fence='';fenced=false;}
   continue;
  }
  const opening=body.match(/^ {0,3}(`{3,}|~{3,})/);
  if(opening){flush(i);fence=opening[1];fenced=true;buffer=line;continue;}
  const figure=body.match(/^!\[([^\]\r\n]+)\]\((?:\.\/)?images\/(module_\d{2}\/[A-Za-z0-9_-]+\.svg)\)\s*$/);
  if(figure&&(i===0||!bare(lines[i-1]).trim())&&(i+1===lines.length||!bare(lines[i+1]).trim())){
   flush(i);blocks.push(<CourseFigure key={'figure-'+i+'-'+figure[2]} alt={figure[1]} path={figure[2]} raw={body}/>);continue;
  }
  const heading=body.match(/^(#{1,6}) +([^#\s].*)$/);
  if(heading){
   flush(i);
   const Heading=heading[1].length<=2?'h3':heading[1].length===3?'h4':heading[1].length===4?'h5':'h6';
   blocks.push(<Heading key={'heading-'+i} className="course-reading-heading">{readingInline(heading[2],onNavigate)}</Heading>);
   continue;
  }
  if(body.startsWith('|')&&(i===0||!bare(lines[i-1]).trim())){
   const header=pipeRow(line),separator=i+1<lines.length?pipeRow(lines[i+1]):null;
   if(header&&header.length>=2&&header.every(Boolean)&&separator&&separator.length===header.length&&separator.every(cell=>/^:?-{3,}:?$/.test(cell))){
    let end=i+2;
    while(end<lines.length&&bare(lines[end]).trimStart().startsWith('|'))end++;
    const rows=lines.slice(i+2,end).map(pipeRow);
    if(rows.length&&rows.every(row=>row!==null&&row.length===header.length)&&(end===lines.length||!bare(lines[end]).trim())){
     flush(i);
     const align=separator.map(cell=>cell.endsWith(':')?cell.startsWith(':')?'center' as const:'right' as const:'left' as const);
     blocks.push(<div className="course-reading-table-block" key={'table-'+i}><div className="course-reading-table-scroll" role="region" aria-label="Таблица курса, горизонтальная прокрутка" tabIndex={0}>
      <table className="course-reading-table"><thead><tr>{header.map((cell,col)=><th key={col} scope="col" style={{textAlign:align[col]}}>{readingInline(cell,onNavigate)}</th>)}</tr></thead>
       <tbody>{rows.map((row,n)=><tr key={n}>{row!.map((cell,col)=><td key={col} style={{textAlign:align[col]}}>{readingInline(cell,onNavigate)}</td>)}</tr>)}</tbody>
      </table></div><small className="course-table-scroll-hint">← Таблица прокручивается →</small></div>);
     i=end-1;continue;
    }
   }
  }
  // Standalone quote paragraphs only. Do not consume nested quotes, lists,
  // headings or continuation lines whose interpretation is ambiguous.
  if(/^> (?![>#~-]|[0-9]+\. )\S/.test(body)&&(i===0||!bare(lines[i-1]).trim())){
   let end=i;while(end<lines.length&&/^> (?![>#~-]|[0-9]+\. )\S/.test(bare(lines[end])))end++;
   if(end===lines.length||!bare(lines[end]).trim()){
    const quote=lines.slice(i,end).map(item=>bare(item).slice(2)).join('\n');
    const safety=/^\*\*Безопасность[:.!]?\*\*/i.test(quote);
    flush(i);blocks.push(<blockquote key={'quote-'+i} className="course-reading-quote" data-kind={safety?'safety':'quote'}>{readingInline(quote,onNavigate)}</blockquote>);
    i=end-1;continue;
   }
  }
  // Preserve explicit numbers: render only an authored contiguous sequence;
  // repeated 1., skipped numbers, or mixed/continued blocks stay literal.
  const numbered=body.match(/^([1-9]\d{0,5})\. (?!\[[ xX]\])(\S.*)$/);
  if(numbered&&(i===0||!bare(lines[i-1]).trim())){
   let end=i;const items:{number:number;content:string}[]=[];
   while(end<lines.length){
    const item=bare(lines[end]).match(/^([1-9]\d{0,5})\. (?!\[[ xX]\])(\S.*)$/);
    if(!item)break;
    items.push({number:Number(item[1]),content:item[2]});end++;
   }
   if(items.length>=2&&items.every((item,n)=>item.number===items[0].number+n)&&(end===lines.length||!bare(lines[end]).trim())){
    flush(i);blocks.push(<ol start={items[0].number} className="course-reading-list" key={'ordered-'+i}>{items.map(item=><li key={item.number}>{readingInline(item.content,onNavigate)}</li>)}</ol>);
    i=end-1;continue;
   }
  }
  if(bullet(line)&&(i===0||!bare(lines[i-1]).trim())){
   let end=i;while(end<lines.length&&bullet(lines[end]))end++;
   // Do not reinterpret a continuation, task list, nested list or mixed block.
   if(end-i>=2&&(end===lines.length||!bare(lines[end]).trim())){
    flush(i);
    blocks.push(<ul className="course-reading-list" key={'list-'+i}>{lines.slice(i,end).map((item,n)=><li key={n}>{readingInline(bare(item).slice(2),onNavigate)}</li>)}</ul>);
    i=end-1;continue;
   }
  }
  buffer+=line;
 }
 flush(lines.length);
 return <div className="course-source-text course-reading-text" data-testid={testId}>{blocks}</div>;
}
export default function CourseMaterial({module,read,onRead,onNavigate,compactTitle=false}:{module:CourseModule;read:boolean;onRead:()=>void;onNavigate?:Navigate;compactTitle?:boolean}){
 const [content,setContent]=useState<string|null>(null),[failed,setFailed]=useState(false),[externalOpened,setExternalOpened]=useState(false);
 const section=useRef<HTMLElement>(null);
 useEffect(()=>{
  let live=true;setContent(null);setFailed(false);setExternalOpened(false);
  const loader=Object.entries(sources).find(([path])=>path.endsWith('/'+module.file))?.[1];
  if(!loader){setFailed(true);return;}
  loader().then(raw=>{if(live){if(raw.trim())setContent(raw);else setFailed(true);}},()=>{if(live)setFailed(true);});
  return()=>{live=false;};
 },[module.file]);
 const reading=useMemo(()=>{
  if(content===null)return null;
  try{return splitCourseReading(content);}catch{return null;}
 },[content]);
 // Dedicated reader already owns navigation; the authored H1 supplies its heading.
 // Keep the registry heading while loading or whenever source lacks a parsed H1.
 const sourceTitle=compactTitle&&reading!==null&&/^(?:[ \t]*\r?\n)*# +[^#\s]/.test(reading.core);
 return <section ref={section} className="course-material" aria-label={'М'+module.id+' · '+module.name} data-testid="course-material" data-module-id={module.id} data-source-sha={module.sourceSha}>
  {!sourceTitle&&<h3 data-testid="course-registry-title">М{module.id} · {module.name}</h3>}
  {!content&&!failed&&<p role="status">Загружаем исходный материал…</p>}
  {content!==null?<><p className="tiny">Схемы можно увеличить; полная версия и исходник доступны ниже.</p>
   {reading?<><ReadingText text={reading.core} onNavigate={onNavigate} testId="course-source-text"/>
    {reading.references.map((reference,index)=><details key={reference.key??index} className="course-reference" data-reference-kind={reference.kind} data-reference-key={reference.key} open={reference.kind==='required'}>
      <summary>{reference.kind==='details'?'Справочник: ':reference.kind==='required'?'Обязательный материал: ':'Обязательная практика: '}{reference.label??'Банк задач'}</summary>
      <ReadingText text={reference.body} onNavigate={onNavigate}/>
    </details>)}
    <details className="course-reference"><summary>Исходный Markdown целиком</summary><pre className="course-source-text" data-testid="course-raw-source">{content}</pre></details>
   </>:<><p className="tiny">Не удалось разделить материал. Показан исходный текст целиком.</p><pre className="course-source-text" data-testid="course-source-text">{content}</pre></>}
  </>:failed?<p>Не удалось открыть текст здесь. Можно прочитать полную версию в новой вкладке.</p>:null}
  <a href={materialUrl(module)} target="_blank" rel="noreferrer" onClick={()=>setExternalOpened(true)}>Полный материал курса с иллюстрациями</a>
  <p className="tiny">Отметка «Прочитал» — твоё подтверждение, а не проверка знаний или освоения модуля.</p>
  <button className="primary" data-testid="course-mark-read" disabled={read||(!content&&!externalOpened)} onClick={onRead}>{read?'✓ Прочитал':'Прочитал'}</button>
 </section>;
}
