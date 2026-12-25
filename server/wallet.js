/** Post an immutable wallet ledger entry. Call inside a database transaction. */
export function postWalletTransaction(database, { userId, type, amount, reference, description = '', createdBy = null }) {
  if (!Number.isSafeInteger(userId) || userId < 1) throw new Error('شناسه کاربر معتبر نیست.')
  if (!['credit', 'debit', 'refund', 'purchase', 'adjustment'].includes(type)) throw new Error('نوع تراکنش معتبر نیست.')
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 1_000_000_000_000) throw new Error('مبلغ تراکنش کیف پول معتبر نیست.')
  if (typeof reference !== 'string' || reference.length < 6 || reference.length > 120) throw new Error('مرجع تراکنش معتبر نیست.')
  const current = database.prepare('SELECT balance FROM wallet_accounts WHERE user_id=?').get(userId)?.balance ?? 0
  const debit = ['debit', 'purchase'].includes(type)
  if (debit && current < amount) throw new Error('موجودی کیف پول کافی نیست.')
  const next = current + (debit ? -amount : amount)
  // Insert the unique ledger reference before touching the cached balance. The caller
  // still wraps both writes in a transaction so either both persist or neither does.
  database.prepare(`INSERT INTO wallet_transactions (user_id,type,amount,balance_after,reference,description,created_by)
    VALUES (?,?,?,?,?,?,?)`).run(userId, type, amount, next, reference, String(description).slice(0, 300), createdBy)
  database.prepare(`INSERT INTO wallet_accounts (user_id,balance) VALUES (?,?)
    ON CONFLICT(user_id) DO UPDATE SET balance=excluded.balance,updated_at=CURRENT_TIMESTAMP`).run(userId, next)
  return next
}
