// Keeps room_inventory in step with booking status so partners never adjust availability by hand.
import { fail } from './security.js';

const HOLDING = ['CONFIRMED', 'CHECKED_IN'];
// MySQL DATE columns arrive as local-midnight Date objects, so read the local calendar day rather than the UTC one.
const ymd = (value) => (value instanceof Date ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}` : String(value).slice(0, 10));

function nights(checkIn, checkOut) {
  const list = [];
  for (let d = new Date(`${ymd(checkIn)}T00:00:00Z`); d < new Date(`${ymd(checkOut)}T00:00:00Z`); d = new Date(d.getTime() + 86400000)) list.push(d.toISOString().slice(0, 10));
  return list;
}

// Move a booking to `status` inside a transaction, taking or releasing one room for each night of the stay.
export async function applyBookingStatus(trx, booking, status, roomId) {
  // Lock the parent room rows in a stable order. This serializes confirmations
  // even when the date-specific inventory row has not been created yet.
  const ids = [...new Set([roomId, booking.inventory_held ? booking.room_id : null].filter(Boolean))].sort((a,b)=>Number(a)-Number(b));
  const locked = new Map();
  for (const id of ids) {
    const row=await trx('partner_rooms').where({id,resort_id:booking.resort_id}).forUpdate().first();
    if(row)locked.set(Number(id),row);
  }
  const room=roomId?locked.get(Number(roomId)):null;
  if (roomId && !room) throw fail(400, 'Choose a room from this property.');
  const shouldHold = HOLDING.includes(status);
  if (shouldHold && !room) throw fail(400, 'Assign a room before confirming this booking so its dates are blocked.');
  const dates = nights(booking.check_in, booking.check_out);
  if (!dates.length || dates.length > 366) throw fail(400, 'Choose a valid booking interval of up to 366 nights.');
  const release = booking.inventory_held && (!shouldHold || Number(booking.room_id) !== Number(roomId));
  let held = Boolean(booking.inventory_held);

  if (release) {
    const old = locked.get(Number(booking.room_id));
    if (old) {
      for (const date of dates) {
        await trx('room_inventory').where({ room_id: old.id, stay_date: date }).update({ available_units: trx.raw('LEAST(available_units + 1, ?)', [old.total_units]) });
      }
    }
    held = false;
  }
  if (shouldHold && !held) {
    if (!room.active) throw fail(409, 'This room is not active.');
    if (booking.guests && booking.guests > room.capacity) throw fail(400, 'Guest count exceeds the room capacity.');
    const rows = await trx('room_inventory').where({ room_id: room.id }).whereIn('stay_date', dates).forUpdate().select(trx.raw("DATE_FORMAT(stay_date, '%Y-%m-%d') AS date"), 'available_units','stop_sell','min_stay');
    const left = new Map(rows.map((r) => [r.date, r]));
    // Count legacy confirmed bookings that were not reflected in the calendar.
    const legacy=await trx('partner_bookings').where({room_id:room.id,inventory_held:false}).whereNot('id',booking.id).whereIn('status',HOLDING).where('check_in','<',ymd(booking.check_out)).where('check_out','>',ymd(booking.check_in)).select(trx.raw("DATE_FORMAT(check_in, '%Y-%m-%d') AS start"),trx.raw("DATE_FORMAT(check_out, '%Y-%m-%d') AS end"));
    const full=dates.filter(date=>{const r=left.get(date);return Boolean(r?.stop_sell)||Number(r?.min_stay??1)>dates.length||Math.min(room.total_units,Number(r?.available_units??room.total_units))-legacy.filter(b=>b.start<=date&&b.end>date).length<1;});
    if (full.length) throw fail(409, `${room.name} has no room free on ${full.slice(0, 3).join(', ')}${full.length > 3 ? '…' : ''}. Pick another room or dates.`);
    for (const date of dates) {
      await trx('room_inventory').insert({ room_id: room.id, stay_date: date, available_units: room.total_units - 1, stop_sell: false, min_stay: 1 }).onConflict(['room_id', 'stay_date']).merge({ available_units: trx.raw('GREATEST(available_units - 1, 0)') });
    }
    held = true;
  }
  await trx('partner_bookings').where({ id: booking.id }).update({ status, room_id: roomId ?? null, inventory_held: held });
  return { held, nights: dates.length };
}
