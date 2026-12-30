export const MAX_ROOMS = 3;
export const MAX_ROOM_ADULTS = 6;
export const MAX_ROOM_CHILDREN = 4;
export const MAX_ROOM_GUESTS = 6;
export const MAX_GUESTS = MAX_ROOMS * MAX_ROOM_GUESTS;
export type RoomGuests = { adults: number; childAges: (number | null)[] };
export type ConfirmedRoomGuests = { adults: number; childAges: number[] };
export const defaultRoom = (): RoomGuests => ({ adults: 2, childAges: [] });
export const roomTotals = (rooms: readonly RoomGuests[]) => {
  const adults = rooms.reduce((n, r) => n + r.adults, 0);
  const children = rooms.reduce((n, r) => n + r.childAges.length, 0);
  return { rooms: rooms.length, adults, children, guests: adults + children };
};
export function validRoomGuests(value: unknown): value is ConfirmedRoomGuests[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= MAX_ROOMS &&
    value.every(r => r && typeof r === "object" && Number.isInteger(r.adults) &&
      r.adults >= 1 && r.adults <= MAX_ROOM_ADULTS && Array.isArray(r.childAges) &&
      r.childAges.length <= MAX_ROOM_CHILDREN && r.adults + r.childAges.length <= MAX_ROOM_GUESTS &&
      r.childAges.every((a: unknown) => typeof a === "number" && Number.isInteger(a) && a >= 0 && a <= 17));
}
export function parseRoomGuests(value: unknown): ConfirmedRoomGuests[] | undefined {
  if (typeof value === "string") {
    if (value.length > 500) return;
    try { value = JSON.parse(value); } catch { return; }
  }
  if (!validRoomGuests(value)) return;
  return value.map(r => ({ adults: r.adults, childAges: [...r.childAges] }));
}
export function legacyRoomGuests(rooms: number, guests: number): ConfirmedRoomGuests[] {
  // Old URLs do not specify children's ages. Never guess a child.
  const count = Math.max(1, Math.min(MAX_ROOMS, rooms, guests));
  const total = Math.min(Math.max(count, guests), count * MAX_ROOM_ADULTS);
  return Array.from({length: count}, (_, i) => ({
    adults: Math.floor(total / count) + (i < total % count ? 1 : 0), childAges: [],
  }));
}
export function resizeRooms(rooms: RoomGuests[], count: number): RoomGuests[] {
  if (!Number.isInteger(count) || count < 1 || count > MAX_ROOMS) return rooms;
  return Array.from({length:count}, (_,i) => rooms[i] ?? defaultRoom());
}
export function changeRoomCount(room: RoomGuests, type: "adults" | "children", delta: 1 | -1): RoomGuests {
  const adults = room.adults + (type === "adults" ? delta : 0);
  const children = room.childAges.length + (type === "children" ? delta : 0);
  if (adults < 1 || adults > MAX_ROOM_ADULTS || children < 0 || children > MAX_ROOM_CHILDREN || adults + children > MAX_ROOM_GUESTS) return room;
  const childAges = children > room.childAges.length ? [...room.childAges, null] : room.childAges.slice(0, children);
  return { adults, childAges };
}
export const occupancyLabel = (rooms: readonly RoomGuests[]) => {
  const t = roomTotals(rooms);
  return `${t.rooms} ${t.rooms === 1 ? "room" : "rooms"} · ${t.adults} ${t.adults === 1 ? "adult" : "adults"}${t.children ? ` · ${t.children} ${t.children === 1 ? "child" : "children"}` : ""}`;
};
