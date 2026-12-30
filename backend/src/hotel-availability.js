// Public read-only hotel availability; no reservation or payment is made.
import express from 'express';
import {z} from 'zod';
import {fail} from './security.js';
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===v;},'Invalid calendar date.');
const roomGuests=z.array(z.object({adults:z.number().int().min(1).max(6),childAges:z.array(z.number().int().min(0).max(17)).max(4)}).strict().refine(r=>r.adults+r.childAges.length<=6,'Too many guests in one room')).min(1).max(3);
const occupancyParam=z.string().max(500).transform((value,ctx)=>{try{return JSON.parse(value)}catch{ctx.addIssue({code:'custom',message:'Invalid room allocation'});return z.NEVER}}).pipe(roomGuests);
const input=z.object({destination:z.string().trim().min(1).max(100),checkIn:date,checkOut:date,rooms:z.coerce.number().int().min(1).max(3).default(1),guests:z.coerce.number().int().min(1).max(18).default(2),occupancy:occupancyParam.optional()}).strict().superRefine((q,ctx)=>{if(q.occupancy?(q.occupancy.length!==q.rooms||q.occupancy.reduce((n,r)=>n+r.adults+r.childAges.length,0)!==q.guests):q.guests>6)ctx.addIssue({code:"custom",path:["occupancy"],message:"Room allocation must match room and guest totals."});});
export const parseHotelAvailabilityQuery=(query)=>input.parse(query);
export function stayDates(checkIn,checkOut){
 const from=Date.parse(checkIn+'T00:00:00Z'),to=Date.parse(checkOut+'T00:00:00Z');
 if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from||(to-from)/86400000>14)throw fail(400,'Choose 1–14 nights.');
 return Array.from({length:(to-from)/86400000},(_,i)=>new Date(from+i*86400000).toISOString().slice(0,10));
}
export function calculateRoomAvailability(room,inventory,dates,rooms,guests,legacyBookings=[],occupancy){
 if(!room.active||room.capacity*rooms<guests||room.total_units<rooms||occupancy?.some(r=>r.adults+r.childAges.length>room.capacity))return {available:false,reason:'Room capacity insufficient',estimatedTotal:null};
 const rows=new Map(inventory.map(r=>[r.date,r]));
 // An unconfigured night is not advertised as available. Ask for a quote.
 if(dates.some(d=>!rows.has(d)))return {available:null,reason:'Calendar not confirmed',estimatedTotal:null};
 const valid=dates.every(d=>{const r=rows.get(d);return !r.stop_sell&&Math.min(room.total_units,Number(r.available_units))-legacyBookings.filter(b=>b.start<=d&&d<b.end).length>=rooms&&Number(r.min_stay||1)<=dates.length});
 if(!valid)return {available:false,reason:'Availability or stay restrictions',estimatedTotal:null};
 const rates=dates.map(d=>rows.get(d).rate??room.base_rate);
 const total=rates.every(n=>Number.isInteger(Number(n))&&Number(n)>0)?rates.reduce((s,n)=>s+Number(n)*rooms,0):null;
 return {available:true,reason:'Calendar reference only; recheck before booking',estimatedTotal:occupancy?.some(r=>r.childAges.length>0)?null:total};
}
export function createHotelAvailabilityRouter({sql,now=()=>new Date()}){
 const router=express.Router();
 router.get('/',async(req,res)=>{
  const q=parseHotelAvailabilityQuery(req.query);const dates=stayDates(q.checkIn,q.checkOut);
  if(q.checkIn<now().toISOString().slice(0,10)||q.guests<q.rooms)throw fail(400,'Choose a future stay and suitable guests.');
  // Parameters are bound; return public profile fields only.
  const term='%'+q.destination.replace(/[\\%_]/g,'\\$&')+'%';
  const properties=await sql('resorts as r').join('partner_profiles as p','p.resort_id','r.id').where('r.listed',true).andWhere(b=>b.where('r.name','like',term).orWhere('r.location','like',term).orWhere('p.city','like',term).orWhere('p.state','like',term)).orderBy('r.id').limit(100).select('r.id','r.name','r.slug','r.location','r.category','r.image_url as imageUrl','p.city','p.state');
  if(!properties.length)return res.json({rows:[],currency:'INR',rateBasis:'Calendar reference; taxes and availability not guaranteed',...q});
  const roomRows=await sql('partner_rooms').whereIn('resort_id',properties.map(p=>p.id)).where('active',true).select('id','resort_id','name','capacity','total_units','base_rate','active','amenities','image_url');
  const inventory=roomRows.length?await sql('room_inventory').whereIn('room_id',roomRows.map(r=>r.id)).whereIn('stay_date',dates).select('room_id',sql.raw("DATE_FORMAT(stay_date, '%Y-%m-%d') AS date"),'available_units','stop_sell','min_stay','rate'):[];
  const legacy=roomRows.length?await sql('partner_bookings').whereIn('room_id',roomRows.map(r=>r.id)).where('inventory_held',false).whereIn('status',['CONFIRMED','CHECKED_IN']).where('check_in','<',q.checkOut).where('check_out','>',q.checkIn).select('room_id',sql.raw("DATE_FORMAT(check_in, '%Y-%m-%d') AS start"),sql.raw("DATE_FORMAT(check_out, '%Y-%m-%d') AS end")):[];
  const byRoom=new Map();for(const row of inventory){const list=byRoom.get(row.room_id)??[];list.push(row);byRoom.set(row.room_id,list);}
  const legacyByRoom=new Map();for(const row of legacy){const list=legacyByRoom.get(row.room_id)??[];list.push(row);legacyByRoom.set(row.room_id,list);}
  const result=properties.map(p=>({...p,rooms:roomRows.filter(r=>r.resort_id===p.id).map(r=>{let amenities=[];try{amenities=r.amenities?JSON.parse(r.amenities):[];}catch{}return {id:r.id,name:r.name,imageUrl:r.image_url,capacity:r.capacity,amenities:Array.isArray(amenities)?amenities:[],...calculateRoomAvailability(r,byRoom.get(r.id)??[],dates,q.rooms,q.guests,legacyByRoom.get(r.id)??[],q.occupancy)};})}));
  res.json({rows:result,currency:'INR',rateBasis:'Calendar reference; taxes and availability not guaranteed',...q});
 });
 return router;
}
