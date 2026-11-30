import { business } from './data/business.js';
export function serviceStatus(at=new Date()) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:business.timezone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at).map(p=>[p.type,p.value]));
  const minutes=Number(parts.hour)*60+Number(parts.minute);
  const workingDay=parts.weekday!=='Sun';
  return {open:workingDay&&minutes>=540&&minutes<1140,delivery:workingDay&&minutes>=540&&minutes<1110};
}
