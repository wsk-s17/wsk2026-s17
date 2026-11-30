import { describe, expect, test } from 'vitest'
import { getJson } from './support/http.js'

describe('C1. Promo code check', () => {
	test.each(['SAVE2024', 'ABCD1234', 'ZZZZ0000'])('%s is valid', async code => {
		expect(await getJson('c1', { code })).toStrictEqual({ valid: true })
	})

	test.each([
		['lowercase letters', 'save2024'],
		['mixed case', 'Save2024'],
		['too short', 'SAVE202'],
		['too long', 'SAVE20245'],
		['3 letters and 5 digits', 'SAV12024'],
		['digits first', '1234SAVE'],
		['space inside', 'SAVE 024'],
		['space at the end', 'SAVE2024 '],
		['Cyrillic letters', 'САVE2024'],
		['line break at the end', 'SAVE2024\n'],
		['line break at the start', '\nSAVE2024'],
		['empty string', '']
	])('%s is invalid', async (_case, code) => {
		expect(await getJson('c1', { code })).toStrictEqual({ valid: false })
	})

	test('missing code parameter is invalid', async () => {
		expect(await getJson('c1')).toStrictEqual({ valid: false })
	})
})
