import { beforeEach, describe, expect, test } from 'vitest'
import { query, resetSchema } from './support/db.js'
import { postForm, readJson } from './support/http.js'

// Списание: product_id и quantity методом POST
async function deduct(productId, quantity) {
	return readJson(await postForm('c2', { product_id: productId, quantity }))
}

async function stockInDatabase(productId) {
	const rows = await query('SELECT stock FROM C2_products WHERE id = ?', [
		productId
	])
	return rows[0].stock
}

describe('C2. Stock deduction', () => {
	beforeEach(() => resetSchema('c2'))

	test('example from the task: product 1, quantity 3', async () => {
		expect(await deduct(1, 3)).toStrictEqual({
			success: true,
			remaining_stock: 7
		})
		expect(await stockInDatabase(1)).toBe(7)
	})

	test('deducts when the stock equals the quantity', async () => {
		expect(await deduct(2, 50)).toStrictEqual({
			success: true,
			remaining_stock: 0
		})
		expect(await stockInDatabase(2)).toBe(0)
	})

	test('does not deduct when the stock is too small', async () => {
		expect(await deduct(1, 11)).toStrictEqual({
			success: false,
			remaining_stock: 10
		})
		expect(await stockInDatabase(1)).toBe(10)
	})

	test('does not deduct from an empty stock', async () => {
		expect(await deduct(3, 1)).toStrictEqual({
			success: false,
			remaining_stock: 0
		})
		expect(await stockInDatabase(3)).toBe(0)
	})

	test('keeps the stock between requests', async () => {
		expect(await deduct(1, 3)).toStrictEqual({
			success: true,
			remaining_stock: 7
		})
		expect(await deduct(1, 7)).toStrictEqual({
			success: true,
			remaining_stock: 0
		})
		expect(await deduct(1, 1)).toStrictEqual({
			success: false,
			remaining_stock: 0
		})
		expect(await stockInDatabase(1)).toBe(0)
	})

	test('changes only the requested product', async () => {
		await deduct(2, 5)
		expect(await stockInDatabase(1)).toBe(10)
		expect(await stockInDatabase(2)).toBe(45)
		expect(await stockInDatabase(3)).toBe(0)
	})
})
