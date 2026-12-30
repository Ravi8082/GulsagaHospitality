import {describe,expect,it} from "vitest";
import {addCalendarDays,emptyHotelHomeSearch,hotelToday,isCalendarDate,nightsBetween,validateHotelHomeSearch} from "@/lib/hotel-home-search";
import {defaultMarket,marketRoomEstimate,parseMarketSearch} from "@/lib/travel-marketplace";
import {initialResorts} from "@/lib/resort-data";
const today="2026-12-28";
const valid={city:"Juna Mahal Rajasthan",checkIn:"2027-01-10",checkOut:"2027-01-13",rooms:1,guests:2};
describe("hotel-first Home search",()=>{
 it("rejects empty search and whitespace city",()=>{expect(validateHotelHomeSearch(emptyHotelHomeSearch,today)).toMatchObject({city:expect.any(String),checkIn:expect.any(String),checkOut:expect.any(String)});expect(validateHotelHomeSearch({...valid,city:"   "},today)).toHaveProperty("city")});
 it("rejects same-day and backwards check-out dates",()=>{expect(validateHotelHomeSearch({...valid,checkOut:valid.checkIn},today)).toHaveProperty("checkOut");expect(validateHotelHomeSearch({...valid,checkOut:"2027-01-09"},today)).toHaveProperty("checkOut");});
 it("rejects invalid or past dates",()=>{expect(isCalendarDate("2027-02-29")).toBe(false);expect(validateHotelHomeSearch({...valid,checkIn:"2026-12-27"},today)).toHaveProperty("checkIn");expect(validateHotelHomeSearch({...valid,checkOut:"2027-02-30"},today)).toHaveProperty("checkOut")});
 it("validates room and guest counts",()=>{expect(validateHotelHomeSearch({...valid,rooms:3,guests:2},today)).toHaveProperty("guests");expect(validateHotelHomeSearch({...valid,rooms:4},today)).toHaveProperty("rooms");expect(validateHotelHomeSearch({...valid,guests:0},today)).toHaveProperty("guests")});
 it("accepts valid stay across months, limits nights to current preview range",()=>{expect(validateHotelHomeSearch(valid,today)).toEqual({});expect(nightsBetween("2026-12-31","2027-01-02")).toBe(2);expect(addCalendarDays("2026-12-31",1)).toBe("2027-01-01");expect(validateHotelHomeSearch({...valid,checkOut:"2027-01-25"},today)).toHaveProperty("checkOut")});
 it("uses India calendar dates",()=>expect(hotelToday(new Date("2026-12-28T20:00:00Z"))).toBe("2026-12-29"));
 it("preserves search dates, rooms and guests through the existing route",()=>{const q=parseMarketSearch({...defaultMarket,kind:"hotels",destination:valid.city,date:valid.checkIn,checkout:valid.checkOut,nights:3,rooms:2,guests:4});expect(q).toMatchObject({kind:"hotels",date:"2027-01-10",checkout:"2027-01-13",nights:3,rooms:2,guests:4});});
 it("does not calculate a misleading single-room quote for multiple rooms",()=>{const r=initialResorts.find(r=>r.id==="juna-mahal")!;expect(marketRoomEstimate(r,{...defaultMarket,rooms:2,guests:2})).toBeNull();expect(marketRoomEstimate(r,{...defaultMarket,rooms:1,guests:2})).toBe(25500);});
});
