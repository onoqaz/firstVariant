import {Component,Suspense,useEffect,useRef,useState,type ReactNode} from 'react';

type FailureReason='chunk-load'|'render-error';
type Report=(name:'panel-ready'|'panel-error'|'panel-wait',reason?:FailureReason|'timeout')=>void;
type Props={children:ReactNode;report:Report;dismiss:()=>void;reload:()=>void;reloadLabel:string};

// A tab may stay open across a deployment: an old lazy import can fail
// after its hashed chunk is removed. Keep the workshop and save owner mounted.
function failureReason(error:unknown):FailureReason{
 const message=error instanceof Error?error.message:String(error);
 return /dynamically imported module|importing a module script|loading chunk|chunkloaderror|unable to preload css|failed to load module script|module script.*failed/i.test(message)?'chunk-load':'render-error';
}
class PanelBoundary extends Component<Props,{failed:FailureReason|null}>{
 state:{failed:FailureReason|null}={failed:null};
 static getDerivedStateFromError(error:unknown){return {failed:failureReason(error)};}
 componentDidCatch(error:unknown){this.props.report('panel-error',failureReason(error));}
 render(){
  const {failed}=this.state,{dismiss,reload,reloadLabel,children}=this.props;
  if(!failed)return children;
  return <div className="card" role="alert" data-testid="panel-error">
   <h3>Не удалось открыть раздел</h3>
   <p>{failed==='chunk-load'?'Возможно, игра обновилась. Можно вернуться в мир или загрузить новую версию.':'В разделе произошла ошибка. Можно вернуться в мир.'}</p>
   <div className="control-grid"><button data-testid="panel-error-dismiss" onClick={dismiss}>Вернуться</button><button data-testid="panel-error-reload" onClick={reload}>{reloadLabel}</button></div>
  </div>;
 }
}
function Waiting({report,dismiss,reload,reloadLabel}:Omit<Props,'children'>){
 const [slow,setSlow]=useState(false),last=useRef(report);last.current=report;
 useEffect(()=>{const timer=window.setTimeout(()=>{setSlow(true);last.current('panel-wait','timeout');},8000);return()=>window.clearTimeout(timer);},[]);
 return <div className="task" role="status" aria-live="polite" data-testid="panel-loading"><b>Загружаем раздел…</b><span>Другие вкладки и мастерская доступны.</span>{slow&&<><span>Раздел загружается дольше обычного.</span><div className="control-grid"><button onClick={dismiss}>Вернуться</button><button onClick={reload}>{reloadLabel}</button></div></>}</div>;
}
function Ready({report,children}:{report:Report;children:ReactNode}){
 const last=useRef(report);last.current=report;useEffect(()=>{last.current('panel-ready');},[]);return <>{children}</>;
}
export default function DeferredPanel(props:Props){
 return <PanelBoundary {...props}><Suspense fallback={<Waiting report={props.report} dismiss={props.dismiss} reload={props.reload} reloadLabel={props.reloadLabel}/>}><Ready report={props.report}>{props.children}</Ready></Suspense></PanelBoundary>;
}
