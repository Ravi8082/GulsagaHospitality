import * as Dialog from "@radix-ui/react-dialog";
import { BedDouble, ChevronDown, Minus, Plus, UsersRound, X } from "lucide-react";
import { useState } from "react";
import { changeRoomCount, MAX_ROOMS, MAX_ROOM_ADULTS, MAX_ROOM_CHILDREN, MAX_ROOM_GUESTS, occupancyLabel, resizeRooms, roomTotals, validRoomGuests, type ConfirmedRoomGuests, type RoomGuests } from "@/lib/room-guests";
import "./room-guests-picker.css";

function Stepper({label,value,min,max,onChange}:{label:string;value:number;min:number;max:number;onChange:(delta:1|-1)=>void}) {
  return <div className="rg-stepper" role="group" aria-label={label}>
    <button type="button" aria-label={`Decrease ${label}`} disabled={value<=min} onClick={()=>onChange(-1)}><Minus size={18}/></button>
    <output aria-live="polite">{value}</output>
    <button type="button" aria-label={`Increase ${label}`} disabled={value>=max} onClick={()=>onChange(1)}><Plus size={18}/></button>
  </div>;
}
export function RoomGuestsPicker({value,onChange,error}:{value:ConfirmedRoomGuests[];onChange:(rooms:ConfirmedRoomGuests[])=>void;error?:string}) {
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState<RoomGuests[]>(value);
  const total=roomTotals(draft);
  const missingAge=draft.some(r=>r.childAges.some(a=>a===null));
  const onOpenChange=(next:boolean)=>{if(next)setDraft(value.map(r=>({adults:r.adults,childAges:[...r.childAges]})));setOpen(next);};
  const change=(index:number,type:"adults"|"children",delta:1|-1)=>setDraft(current=>current.map((r,i)=>i===index?changeRoomCount(r,type,delta):r));
  const apply=()=>{if(validRoomGuests(draft)){onChange(draft);setOpen(false);}};
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Trigger asChild><button type="button" name="guests" className="rg-trigger" aria-invalid={Boolean(error)} aria-label={`Rooms and guests, ${occupancyLabel(value)}`}>
      <span className="rg-trigger-label"><UsersRound size={17}/> Rooms &amp; guests</span>
      <span className="rg-trigger-value"><span>{occupancyLabel(value)}</span><ChevronDown size={15}/></span>
      {error&&<small className="rg-error">{error}</small>}
    </button></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="rg-overlay"/><Dialog.Content className="rg-dialog">
      <header className="rg-header"><div><Dialog.Title>Rooms &amp; guests</Dialog.Title><Dialog.Description>Choose the travellers staying in each room.</Dialog.Description></div><Dialog.Close asChild><button type="button" className="rg-close" aria-label="Close rooms and guests"><X size={22}/></button></Dialog.Close></header>
      <div className="rg-scroll">
        <div className="rg-total-row"><div className="rg-room-label"><BedDouble size={22}/><div><strong>Rooms</strong><small>Up to {MAX_ROOMS} rooms</small></div></div><Stepper label="rooms" value={draft.length} min={1} max={MAX_ROOMS} onChange={d=>setDraft(r=>resizeRooms(r,r.length+d))}/></div>
        {draft.map((room,index)=><section className="rg-room" key={index} aria-label={`Room ${index+1}`}>
          <h3>Room {index+1}<span>{room.adults+room.childAges.length} guests</span></h3>
          <div className="rg-row"><div><strong>Adults</strong><small>18 years and above</small></div><Stepper label={`adults in room ${index+1}`} value={room.adults} min={1} max={Math.min(MAX_ROOM_ADULTS,MAX_ROOM_GUESTS-room.childAges.length)} onChange={d=>change(index,"adults",d)}/></div>
          <div className="rg-row"><div><strong>Children</strong><small>0–17 years</small></div><Stepper label={`children in room ${index+1}`} value={room.childAges.length} min={0} max={Math.min(MAX_ROOM_CHILDREN,MAX_ROOM_GUESTS-room.adults)} onChange={d=>change(index,"children",d)}/></div>
          {room.childAges.length>0&&<div className="rg-ages">{room.childAges.map((age,childIndex)=><label key={childIndex}>Child {childIndex+1} age<select aria-label={`Child ${childIndex+1} age in room ${index+1}`} value={age??""} onChange={e=>{const a=e.target.value===""?null:Number(e.target.value);setDraft(current=>current.map((r,i)=>i===index?{...r,childAges:r.childAges.map((old,j)=>j===childIndex?a:old)}:r));}}><option value="">Select age</option>{Array.from({length:18},(_,n)=><option key={n} value={n}>{n===0?"Under 1 year":`${n} ${n===1?"year":"years"}`}</option>)}</select></label>)}</div>}
        </section>)}
        <p className="rg-note">Enter each child’s age at check-in. Room capacity, eligibility and child pricing depend on the hotel and must be confirmed.</p>
      </div>
      <footer className="rg-footer"><div className="rg-summary"><strong>{total.rooms} {total.rooms===1?"room":"rooms"} · {total.guests} {total.guests===1?"guest":"guests"}</strong><small>{total.adults} {total.adults===1?"adult":"adults"} · {total.children} {total.children===1?"child":"children"}</small>{missingAge&&<small className="rg-error" role="status">Select every child’s age to continue.</small>}</div><button type="button" className="rg-apply" disabled={!validRoomGuests(draft)} onClick={apply}>Done</button></footer>
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
