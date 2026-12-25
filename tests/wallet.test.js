import test from 'node:test'
import assert from 'node:assert/strict'
import { postWalletTransaction } from '../server/wallet.js'

function fakeDatabase() {
  const accounts = new Map()
  const ledger = []
  return {
    accounts, ledger,
    prepare(sql) {
      if (sql.startsWith('SELECT balance FROM wallet_accounts')) return { get: userId => accounts.has(userId) ? { balance: accounts.get(userId) } : undefined }
      if (sql.startsWith('INSERT INTO wallet_accounts')) return { run: (userId, balance) => accounts.set(userId, balance) }
      if (sql.startsWith('INSERT INTO wallet_transactions')) return { run: (...values) => {
        if (ledger.some(item => item.reference === values[4])) { const error = new Error('duplicate reference'); error.code = 'SQLITE_CONSTRAINT_UNIQUE'; throw error }
        ledger.push({ user_id:values[0],type:values[1],amount:values[2],balance_after:values[3],reference:values[4],description:values[5],created_by:values[6] })
      } }
      throw new Error(`Unexpected SQL in wallet test: ${sql}`)
    },
  }
}

test('wallet ledger credits and debits with resulting balance', () => {
  const db = fakeDatabase()
  assert.equal(postWalletTransaction(db, { userId:1,type:'credit',amount:5000,reference:'CREDIT-0001' }), 5000)
  assert.equal(postWalletTransaction(db, { userId:1,type:'purchase',amount:1800,reference:'PURCHASE-01' }), 3200)
  assert.equal(db.accounts.get(1),3200)
  assert.deepEqual(db.ledger.map(item=>item.balance_after),[5000,3200])
})

test('wallet ledger prevents overdraft without changing balance', () => {
  const db = fakeDatabase()
  postWalletTransaction(db, { userId:2,type:'credit',amount:1000,reference:'CREDIT-0002' })
  assert.throws(() => postWalletTransaction(db, { userId:2,type:'purchase',amount:1001,reference:'PURCHASE-02' }), /موجودی/)
  assert.equal(db.accounts.get(2),1000)
  assert.equal(db.ledger.length,1)
})

test('wallet ledger rejects duplicate idempotency references', () => {
  const db = fakeDatabase()
  postWalletTransaction(db, { userId:3,type:'credit',amount:100,reference:'CREDIT-0003' })
  assert.throws(() => postWalletTransaction(db, { userId:3,type:'credit',amount:100,reference:'CREDIT-0003' }))
  assert.equal(db.accounts.get(3),100)
  assert.equal(db.ledger.length,1)
})
