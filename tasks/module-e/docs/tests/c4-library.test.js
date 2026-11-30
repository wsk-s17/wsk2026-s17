import { beforeAll, describe, expect, test } from 'vitest'
import { resetSchema } from './support/db.js'
import { expectKeys, getJson, sortRows } from './support/http.js'

describe('C4. Library database queries', () => {
	beforeAll(() => resetSchema('c4'))

	test('query=1: loan count per member, sorted descending', async () => {
		const rows = await getJson('c4', { query: 1 })

		rows.forEach(row => expectKeys(row, ['name', 'loan_count']))
		expect(sortRows(rows)).toStrictEqual(
			sortRows([
				{ name: 'Alice', loan_count: 4 },
				{ name: 'Bob', loan_count: 3 },
				{ name: 'Diana', loan_count: 3 },
				{ name: 'Charlie', loan_count: 2 },
				{ name: 'Ethan', loan_count: 2 },
				{ name: 'Fiona', loan_count: 2 }
			])
		)

		// Порядок по убыванию; при равенстве порядок не важен
		const counts = rows.map(row => row.loan_count)
		expect(counts).toStrictEqual(
			[...counts].sort((first, second) => second - first)
		)
	})

	test('query=2: books that are on loan now', async () => {
		const rows = await getJson('c4', { query: 2 })

		rows.forEach(row => expectKeys(row, ['title', 'member_name']))
		expect(sortRows(rows)).toStrictEqual(
			sortRows([
				{ title: '1984', member_name: 'Alice' },
				{ title: 'The Pragmatic Programmer', member_name: 'Alice' },
				{ title: 'A Brief History of Time', member_name: 'Bob' },
				{ title: 'The Gene', member_name: 'Bob' },
				{ title: 'Steve Jobs', member_name: 'Charlie' },
				{ title: 'Fahrenheit 451', member_name: 'Diana' },
				{ title: 'Cosmos', member_name: 'Ethan' },
				{ title: 'Educated', member_name: 'Fiona' }
			])
		)
	})

	test('query=3: book count per category', async () => {
		const rows = await getJson('c4', { query: 3 })

		rows.forEach(row => expectKeys(row, ['category', 'book_count']))
		expect(sortRows(rows)).toStrictEqual(
			sortRows([
				{ category: 'Fiction', book_count: 4 },
				{ category: 'Science', book_count: 4 },
				{ category: 'Technology', book_count: 3 },
				{ category: 'Biography', book_count: 3 },
				{ category: 'History', book_count: 2 }
			])
		)
	})
})
