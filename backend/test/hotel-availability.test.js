import { test } from 'node:test';
import assert from 'node:assert/strict';
import {calculateRoomAvailability,stayDates} from '../src/hotel-availability.js';
const room={active:true,capacity:2,total_units:3,base_rate:4500};
const dates=stayDates('2027-01-10','2027-01-12');
const rows=[{date:dates[0],available_units:3,stop_sell:false,min_stay:1,rate:5000},{date:dates[1],available_units:2,stop_sell:false,min_stay:1,rate:null}];
test('calendar reference uses actual nightly rates and room count',()=>{assert.deepEqual(dates,['2027-01-10','2027-01-11']);assert.equal(calculateRoomAvailability(room,rows,dates,2,4).estimatedTotal,19000)});
test('unconfigured calendar leaves availability and price unknown',()=>{assert.deepEqual(calculateRoomAvailability(room,rows.slice(0,1),dates,1,2),{available:null,reason:'Calendar not confirmed',estimatedTotal:null})});
test('capacity, stop sell, minimum stay and remaining units enforced',()=>{assert.equal(calculateRoomAvailability(room,rows,dates,1,3).available,false);assert.equal(calculateRoomAvailability(room,rows,dates,3,4).available,false);assert.equal(calculateRoomAvailability(room,[{...rows[0],stop_sell:true},rows[1]],dates,1,2).available,false);assert.equal(calculateRoomAvailability(room,[{...rows[0],min_stay:3},rows[1]],dates,1,2).available,false)});
test('invalid and oversized intervals rejected',()=>{assert.throws(()=>stayDates('2027-01-12','2027-01-10'));assert.throws(()=>stayDates('2027-01-01','2027-03-01'))});

test('legacy unheld confirmed reservations reduce calendar availability without double counting held bookings',()=>{assert.equal(calculateRoomAvailability(room,rows,dates,2,4,[{start:dates[1],end:'2027-01-12'}]).available,false)});

import {parseHotelAvailabilityQuery} from '../src/hotel-availability.js';
test('accepts explicitly allocated larger groups, rejects inconsistent totals or ages',()=>{
 const base={destination:'Rajasthan',checkIn:'2027-01-10',checkOut:'2027-01-12',rooms:'2',guests:'7'};
 const occupancy=[{adults:2,childAges:[0,8]},{adults:2,childAges:[6]}];
 assert.deepEqual(parseHotelAvailabilityQuery({...base,occupancy:JSON.stringify(occupancy)}).occupancy,occupancy);
 assert.throws(()=>parseHotelAvailabilityQuery(base));
 assert.throws(()=>parseHotelAvailabilityQuery({...base,guests:'6',occupancy:JSON.stringify(occupancy)}));
 assert.throws(()=>parseHotelAvailabilityQuery({...base,occupancy:JSON.stringify([{adults:2,childAges:[null,8]},occupancy[1]])}));
});
test('uses per-room occupancy, and leaves child pricing for quotation',()=>{
 assert.equal(calculateRoomAvailability(room,rows,dates,2,4,[],[{adults:3,childAges:[]},{adults:1,childAges:[]}]).available,false);
 const result=calculateRoomAvailability(room,rows,dates,2,4,[],[{adults:1,childAges:[4]},{adults:2,childAges:[]}]);
 assert.equal(result.available,true);
 assert.equal(result.estimatedTotal,null);
});
