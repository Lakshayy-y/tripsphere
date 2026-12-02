const KEY='tripsphere_v1';
const defaults={user:{name:'Alex Morgan',email:'alex@example.com'},trips:[],expenses:[],activities:[],journal:[],packing:[],favourites:['spiti','bali'],theme:'light'};
export function readStore(){try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{return {...defaults};}}
export function writeStore(data){localStorage.setItem(KEY,JSON.stringify(data));}
export function money(n){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n)||0);}
export function makeId(){return crypto.randomUUID?.()||String(Date.now()+Math.random());}
