import {ShortWorkPanel} from './ShortWorkPanel';
import {physicalHarnessWorkflow} from './orderWorkflow';
import {isTiming} from './engineEvidenceModel';
import {TrimSupplyDiagram} from './TrimOrder';
import {NtcDiagram} from './NtcOrder';
import {isNtc} from './ntcModel';
import MeterPanel from './MeterPanel';
import ChargeSchematic from './ChargeSchematic';
import PowerCircuitDiagram from './PowerCircuitDiagram';
import {SensorDiagram} from './SensorOrder';
import {POINTS,voltage,isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,isBodyCase,isSensorCase,type GameState,type Action} from './model';
export default function OrderDiagram({state:s,run,onBack,onReference}:{state:GameState;run:(a:Action)=>void;onBack:()=>void;onReference:()=>void}){
 const starter=isStarterCase(s.variant),relay=isRelayCase(s.variant),readOnly=physicalHarnessWorkflow(s);
 const available=!isTiming(s.variant)&&!isMixtureCase(s.variant)&&!isSignalCase(s.variant)&&!isSleepCase(s.variant)&&!isChargeCase(s.variant)&&!isBodyCase(s.variant)&&!isSensorCase(s.variant)&&!isNtc(s.variant);
 const display=s.tool&&s.mode==='V'&&s.red&&s.black?voltage(s,s.red,s.black).toFixed(2):'— —';
 return <div className="card order-schematic"><span className="kicker">М10 · СХЕМА ТЕКУЩЕГО ЗАКАЗА</span><h2>Электрическая цепь</h2>
 {isTiming(s.variant)?<><p>Два независимых низковольтных адаптера архива: метка ВМТ сжатия цилиндра 1 и датчик события искры. Подключения и временные курсоры находятся в панели осциллографа заказа.</p><svg className="scope-plot" viewBox="0 0 320 120" role="img" aria-label="Независимые адаптеры момента искры"><g fill="none" stroke="#a7c3bc" strokeWidth="2"><rect x="12" y="14" width="128" height="36" rx="5"/><rect x="180" y="14" width="128" height="36" rx="5"/><path d="M76 50v26h-16m184-26v26h16M160 90v12m-12 0h24m-18 6h12"/></g><text x="76" y="28" textAnchor="middle">ВМТ сжатия</text><text x="76" y="43" textAnchor="middle">цилиндр 1</text><text x="244" y="28" textAnchor="middle">Событие искры</text><text x="244" y="43" textAnchor="middle">без ВВ контакта</text><text x="160" y="84" textAnchor="middle">Общая опора</text></svg></>:isMixtureCase(s.variant)&&s.trim?<><TrimSupplyDiagram state={s} run={run}/><p>Измерения питающей ветви в выбранном режиме A/B.</p><MeterPanel state={s} run={run}/></>:isNtc(s.variant)?<><NtcDiagram state={s}/><p>Подтяжка ЭБУ и NTC образуют делитель. Сравни источник, вход и возврат по отдельности с опорной массой; сопротивление NTC измеряй после изоляции. Рабочий крупный план открывается у контрольного адаптера ECT под капотом.</p></>:isSensorCase(s.variant)?<><SensorDiagram state={s} run={run}/><p>Две сигнальные ветви получают общую опору; сравни показания источника, опоры, массы и входов.</p><MeterPanel state={s} run={run}/></>:isChargeCase(s.variant)?<><ChargeSchematic state={s}/><p>Схема справочная. Для подключения прибора и работы с двигателем подойди к генератору под капотом.</p></>:!available?<><p>Выбери физические точки на схеме; те же клеммы доступны в 3D.</p>{(isSleepCase(s.variant)||isBodyCase(s.variant))&&<MeterPanel state={s} run={run}/>}</>:<>
 <p>{readOnly?'Схема справочная. Точки приборов, жгут и крупный план находятся непосредственно у машины под капотом.':s.lampMode?'Схема справочная. Подключай контрольную лампу непосредственно у машины.':'Выбирай точки на схеме как щупы мультиметра. Это та же цепь, что в 3D, скрытая неисправность не выделяется.'}</p>{relay&&<p>В этой машине выключатель S1 создаёт команду, обмотка реле её получает. 86 — вход от S1, 85 — масса обмотки реле, соединена с 31 (АКБ −). Пунктир обозначает механическую связь, а не провод. Символы показывают принцип, не текущее положение контактов.</p>}{starter&&<p>Показана только силовая цепь пуска, без управляющего вывода.</p>}
 <PowerCircuitDiagram kind={relay?'relay':starter?'starter':'light'} state={s} onProbe={readOnly||s.lampMode?undefined:point=>run({type:'probe',point})}/>
 {!readOnly&&!s.lampMode&&<><div className="control-grid"><button onClick={()=>run({type:s.tool?'returnTool':'takeTool'})}>{s.tool?'Вернуть прибор':'Взять прибор'}</button><button onClick={()=>run({type:'clearProbes'})}>Снять щупы со схемы</button></div>
 <div className="lcd" data-testid="schematic-meter">{display}<small> В</small></div>
 <p>{s.red?'Красный: '+POINTS[s.red]:'Красный щуп не выбран'}<br/>{s.black?'Чёрный: '+POINTS[s.black]:'Чёрный щуп не выбран'}</p>
 <button className="primary" onClick={()=>run({type:'measure'})}>Записать показание со схемы</button></>}</>}
 {s.shortWork&&(s.phase==='diagnose'||s.phase==='repair')&&<ShortWorkPanel state={s} run={run} viewOnly/>}
 <button className="secondary" onClick={onReference}>Справочник клемм · КПК</button><button className="secondary" onClick={onBack}>Вернуться к заказу</button></div>;
}
