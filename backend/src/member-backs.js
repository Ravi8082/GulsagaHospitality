// Ledger behind the member "50% Back" tracker. Staff record figures from the signed agreement; nothing is estimated.

export async function backsFor(sql, userId) {
  const rows = await sql('member_backs').where({ user_id: userId }).orderBy('id', 'desc').limit(200);
  const sum = (kind) => rows.filter((r) => r.kind === kind).reduce((a, r) => a + Number(r.amount), 0);
  const eligible = sum('ELIGIBLE');
  const benefit = eligible / 2;
  const credited = sum('CREDIT');
  return {
    eligible, benefit, credited, pending: Math.max(0, benefit - credited),
    rows: rows.map((r) => ({ id: r.id, kind: r.kind, amount: Number(r.amount), note: r.note, at: r.created_at })),
  };
}
