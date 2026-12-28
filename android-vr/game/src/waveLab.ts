// M02 labs 4/8. Ideal low-energy teaching fixtures; not real automotive control.
export type PwmId='quarter'|'half'|'constant'|'threeQuarter';
export const PWM_PROFILE:Record<PwmId,{high:number;duty:number;hz:number;label:string}>={
 quarter:{high:12.4,duty:.25,hz:200,label:'12,4 В · 25%'},
 half:{high:12.4,duty:.5,hz:200,label:'12,4 В · 50%'},
 constant:{high:6.2,duty:1,hz:200,label:'6,2 В · постоянный уровень'},
 threeQuarter:{high:12.4,duty:.75,hz:200,label:'12,4 В · 75%'}
};
export const PWM_IDS=Object.keys(PWM_PROFILE) as PwmId[];
export function pwmMetrics(id:PwmId){
 const f=PWM_PROFILE[id],periodMs=1000/f.hz;
 return {...f,average:f.high*f.duty,rms:f.high*Math.sqrt(f.duty),periodMs,highMs:periodMs*f.duty};
}
export type ReverseId='00'|'10'|'01'|'11';
export const REVERSE_IDS:ReverseId[]=['00','10','01','11'];
export function reverseFixture(id:ReverseId){
 const a=id[0]==='1'?12:0,b=id[1]==='1'?12:0,delta=a-b;
 return {a,b,delta,relative:delta>0?'A выше B':delta<0?'B выше A':'Равные потенциалы'};
}
export function labReady<T>(required:readonly T[],recorded:readonly T[],correctAnswer:boolean){
 return correctAnswer&&required.every(id=>recorded.includes(id));
}
