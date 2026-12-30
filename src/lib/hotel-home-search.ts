import { MAX_GUESTS, validRoomGuests, roomTotals, type ConfirmedRoomGuests } from "./room-guests";
export type HotelHomeInput = {city:string;checkIn:string;checkOut:string;rooms:number;guests:number;occupancy?:ConfirmedRoomGuests[]};
export type HotelHomeErrors = Partial<Record<keyof HotelHomeInput,string>>;
export const emptyHotelHomeSearch:HotelHomeInput={city:"",checkIn:"",checkOut:"",rooms:1,guests:2};

export function isCalendarDate(value:string):boolean {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const parsed=new Date(value+"T00:00:00Z");
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
export function addCalendarDays(date:string,days:number):string {
 if(!isCalendarDate(date)||!Number.isInteger(days))return "";
 const value=new Date(date+"T00:00:00Z");
 value.setUTCDate(value.getUTCDate()+days);
 return value.toISOString().slice(0,10);
}
export function hotelToday(now=new Date()):string {
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const get=(type:string)=>parts.find(p=>p.type===type)?.value??"";
 return get("year")+"-"+get("month")+"-"+get("day");
}
export function nightsBetween(checkIn:string,checkOut:string):number {
 if(!isCalendarDate(checkIn)||!isCalendarDate(checkOut))return 0;
 return Math.round((Date.parse(checkOut+"T00:00:00Z")-Date.parse(checkIn+"T00:00:00Z"))/86400000);
}
export function formatDisplayDate(value:string):string {
 if(!isCalendarDate(value))return "";
 const d=new Date(value+"T00:00:00Z");
 return new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(d);
}
export function validateHotelHomeSearch(input:HotelHomeInput,today=hotelToday()):HotelHomeErrors {
 const errors:HotelHomeErrors={};
 if(!input.city.trim()||!/[\p{L}\p{N}]/u.test(input.city))errors.city="Enter a city, destination or hotel name.";
 else if(input.city.trim().length>80)errors.city="Use a destination name under 80 characters.";
 if(!isCalendarDate(input.checkIn))errors.checkIn="Select a check-in date.";
 else if(input.checkIn<today)errors.checkIn="Check-in cannot be in the past.";
 if(!isCalendarDate(input.checkOut))errors.checkOut="Select a check-out date.";
 else if(isCalendarDate(input.checkIn)){
  const nights=nightsBetween(input.checkIn,input.checkOut);
  if(nights<1)errors.checkOut="Choose a check-out date after check-in.";
  else if(nights>14)errors.checkOut="Choose a stay of up to 14 nights.";
 }
 if(!Number.isInteger(input.rooms)||input.rooms<1||input.rooms>3)errors.rooms="Choose 1 to 3 rooms.";
 if(!Number.isInteger(input.guests)||input.guests<1||input.guests>(input.occupancy?MAX_GUESTS:6))errors.guests="Choose a valid number of guests.";
 else if(input.guests<input.rooms)errors.guests="Choose at least one guest per room.";
 if(input.occupancy){
  if(!validRoomGuests(input.occupancy))errors.guests="Choose at least one adult per room and all child ages.";
  else {const t=roomTotals(input.occupancy);if(t.rooms!==input.rooms||t.guests!==input.guests)errors.guests="Confirm rooms and guests."; }
 }
 return errors;
}
