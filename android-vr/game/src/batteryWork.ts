// A protected fictional charger on a disconnected battery. No real charging parameters.
export type BatteryTerminal='plus'|'minus';
export type BatteryLead='red'|'black';
export type BatteryWork={detached:boolean;red:BatteryTerminal|null;black:BatteryTerminal|null;selected:BatteryLead;charged:boolean};
export type BatteryAction={type:'detach'|'reconnect'|'cycle'}|{type:'select'|'remove';lead:BatteryLead}|{type:'connect';terminal:BatteryTerminal};
export const batteryInitial=():BatteryWork=>({detached:false,red:null,black:null,selected:'red',charged:false});
export const chargerReady=(w:BatteryWork)=>w.detached&&w.red==='plus'&&w.black==='minus';
export function batteryReduce(w:BatteryWork,a:BatteryAction,safe:boolean){
 const result=(state:BatteryWork,message:string)=>({state,message});
 if(!safe)return result(w,'Останови пуск, сними приборы и отключи питание цепи.');
 if(a.type==='detach')return w.detached?result(w,'АКБ уже отделена от бортовой цепи.'):result({...w,detached:true},'АКБ отключена от бортовой цепи.');
 if(!w.detached)return result(w,'Сначала отдели АКБ от бортовой цепи.');
 if(a.type==='select')return result({...w,selected:a.lead},'Выбери вывод АКБ.');
 if(a.type==='remove')return result({...w,[a.lead]:null},'Зажим снят.');
 if(a.type==='connect'){
  const other=w.selected==='red'?'black':'red';
  if(w[other]===a.terminal)return result(w,'Оба зажима на одном выводе недопустимы.');
  return result({...w,[w.selected]:a.terminal,selected:other},'Зажим установлен.');
 }
 if(a.type==='cycle'){
  if(!chargerReady(w))return result(w,'Защита ЗУ: проверь оба зажима и полярность.');
  return result({...w,charged:true},'Условный цикл зарядки завершён. Сними зажимы.');
 }
 if(w.red||w.black)return result(w,'Сними оба зажима зарядного устройства.');
 return result({...w,detached:false},'АКБ подключена к цепи. Восстанови питание и проверь пуск.');
}
export function validBatteryWork(w:BatteryWork){
 return !!w&&typeof w.detached==='boolean'&&typeof w.charged==='boolean'&&['red','black'].includes(w.selected)&&[w.red,w.black].every(x=>x===null||x==='plus'||x==='minus')&&(!w.red||w.red!==w.black)&&(w.detached||(!w.red&&!w.black));
}
