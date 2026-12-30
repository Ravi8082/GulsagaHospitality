import {describe,it,expect} from "vitest";
import {changeRoomCount,defaultRoom,legacyRoomGuests,MAX_ROOMS,resizeRooms,roomTotals,validRoomGuests,parseRoomGuests} from "@/lib/room-guests";
import {parseMarketSearch,marketRoomEstimate} from "@/lib/travel-marketplace";
import {initialResorts} from "@/lib/resort-data";
import {validateHotelHomeSearch} from "@/lib/hotel-home-search";
describe("Advanced rooms and guests",()=>{
 it("adds independent rooms and removes the last room with its guest counts",()=>{
  const one=[{adults:1,childAges:[7]}];
  const three=resizeRooms(one,3);
  expect(three).toEqual([one[0],defaultRoom(),defaultRoom()]);
  expect(roomTotals(three)).toEqual({rooms:3,adults:5,children:1,guests:6});
  expect(resizeRooms(three,2)).toEqual(three.slice(0,2));
  expect(resizeRooms(three,MAX_ROOMS+1)).toEqual(three);
 });
 it("keeps one adult in each room and enforces total, child and room limits",()=>{
  const one={adults:1,childAges:[]};
  expect(changeRoomCount(one,"adults",-1)).toBe(one);
  expect(changeRoomCount(one,"children",-1)).toBe(one);
  const full={adults:3,childAges:[2,4,8]};
  expect(changeRoomCount(full,"adults",1)).toBe(full);
  expect(changeRoomCount(full,"children",1)).toBe(full);
  const fourChildren={adults:1,childAges:[1,2,3,4]};
  expect(changeRoomCount(fourChildren,"children",1)).toBe(fourChildren);
 });
 it("requires explicit age for each child, including age zero",()=>{
  const added=changeRoomCount(defaultRoom(),"children",1);
  expect(added.childAges).toEqual([null]);expect(validRoomGuests([added])).toBe(false);
  expect(validRoomGuests([{adults:2,childAges:[0,17]}])).toBe(true);
  expect(validRoomGuests([{adults:2,childAges:[18]}])).toBe(false);
  expect(validRoomGuests([{adults:2,childAges:["5"]}])).toBe(false);
 });
 it("preserves exact per-room allocation and counts across the results URL",()=>{
  const occupancy=[{adults:2,childAges:[0,8]},{adults:3,childAges:[6]},{adults:1,childAges:[]}];
  const result=parseMarketSearch({kind:"hotels",destination:"Rajasthan",date:"2027-01-10",nights:3,rooms:1,guests:2,occupancy:JSON.stringify(occupancy)});
  expect(result).toMatchObject({occupancy,rooms:3,guests:9,checkout:"2027-01-13"});
  expect(parseMarketSearch(result)).toEqual(result);
  expect(validateHotelHomeSearch({city:result.destination,checkIn:result.date,checkOut:result.checkout,rooms:result.rooms,guests:result.guests,occupancy},"2026-12-28")).toEqual({});
 });
 it("ignores malformed or invalid URL occupancy, retains valid legacy totals",()=>{
  expect(parseRoomGuests("invalid")).toBeUndefined();
  expect(parseRoomGuests([{adults:0,childAges:[7]}])).toBeUndefined();
  expect(parseMarketSearch({rooms:3,guests:6,occupancy:[{adults:2,childAges:[null]}]})).toMatchObject({rooms:3,guests:6});
  expect(roomTotals(legacyRoomGuests(3,6))).toMatchObject({rooms:3,adults:6,children:0});
  expect(roomTotals(legacyRoomGuests(1,6))).toMatchObject({rooms:1,guests:6});
 });
 it("never displays an implied room price for a child group",()=>{
  const hotel=initialResorts.find(r=>r.id==="juna-mahal")!;
  expect(marketRoomEstimate(hotel,{destination:"",nights:1,guests:2,rooms:1,occupancy:[{adults:1,childAges:[4]}]})).toBeNull();
 });
});

import {render, screen, fireEvent, within, cleanup} from "@testing-library/react";
import {afterEach,vi} from "vitest";
import {RoomGuestsPicker} from "@/components/room-guests-picker";
import {useState} from "react";
import type {ConfirmedRoomGuests} from "@/lib/room-guests";
afterEach(cleanup);
function TestPicker(){
 const [value,setValue]=useState<ConfirmedRoomGuests[]>([{adults:2,childAges:[]}]);
 return <RoomGuestsPicker value={value} onChange={setValue}/>;
}
it("interactively selects three rooms, distinct child ages, applies and reopens",()=>{
 render(<TestPicker/>);
 fireEvent.click(screen.getByRole("button",{name:/Rooms and guests/}));
 const dialog=screen.getByRole("dialog",{name:"Rooms & guests"});
 fireEvent.click(within(dialog).getByRole("button",{name:"Increase rooms"}));
 fireEvent.click(within(dialog).getByRole("button",{name:"Increase rooms"}));
 expect(within(dialog).getByRole("button",{name:"Increase rooms"})).toBeDisabled();
 fireEvent.click(within(dialog).getByRole("button",{name:"Increase children in room 1"}));
 fireEvent.click(within(dialog).getByRole("button",{name:"Increase children in room 3"}));
 const done=within(dialog).getByRole("button",{name:"Done"});
 expect(done).toBeDisabled();
 fireEvent.change(within(dialog).getByRole("combobox",{name:"Child 1 age in room 1"}),{target:{value:"0"}});
 expect(done).toBeDisabled();
 fireEvent.change(within(dialog).getByRole("combobox",{name:"Child 1 age in room 3"}),{target:{value:"9"}});
 expect(done).toBeEnabled();
 fireEvent.click(done);
 expect(screen.getByRole("button",{name:/3 rooms · 6 adults · 2 children/})).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:/Rooms and guests/}));
 expect(screen.getByRole("combobox",{name:"Child 1 age in room 3"})).toHaveValue("9");
 fireEvent.click(screen.getByRole("button",{name:"Decrease rooms"}));
 fireEvent.click(screen.getByRole("button",{name:"Close rooms and guests"}));
 expect(screen.getByRole("button",{name:/3 rooms · 6 adults · 2 children/})).toBeInTheDocument();
});
