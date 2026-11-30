import { beforeEach, describe, expect, test } from 'vitest'
import { query, resetSchema } from './support/db.js'
import { expectKeys, getJson, postForm } from './support/http.js'

const initialOrder = [
	['Diana', 1200],
	['Alice', 980],
	['Bob', 870],
	['Charlie', 870],
	['Ethan', 540]
]

// Ожидаемая таблица: rank = место в списке
function leaderboard(players) {
	return players.map(([player_name, score], index) => ({
		rank: index + 1,
		player_name,
		score
	}))
}

async function addScore(player_name, score) {
	const response = await postForm('c3', { player_name, score })
	expect(response.status, await response.text()).toBeGreaterThanOrEqual(200)
	expect(response.status).toBeLessThan(300)
}

describe('C3. Leaderboard', () => {
	beforeEach(() => resetSchema('c3'))

	test('returns the full leaderboard sorted by score', async () => {
		const rows = await getJson('c3')

		expect(rows).toStrictEqual(leaderboard(initialOrder))
		rows.forEach(row => expectKeys(row, ['rank', 'player_name', 'score']))
	})

	test('places Bob above Charlie with the same score (registered earlier)', async () => {
		const rows = await getJson('c3')
		const names = rows.map(row => row.player_name)

		expect(names.indexOf('Bob')).toBeLessThan(names.indexOf('Charlie'))
	})

	test('registers a new result with POST', async () => {
		await addScore('Fiona', 700)

		const saved = await query(
			'SELECT player_name, score FROM C3_scores WHERE player_name = ?',
			['Fiona']
		)
		expect(saved).toEqual([{ player_name: 'Fiona', score: 700 }])

		expect(await getJson('c3')).toStrictEqual(
			leaderboard([...initialOrder.slice(0, 4), ['Fiona', 700], ['Ethan', 540]])
		)
	})

	test('orders equal scores by registration time, not by name', async () => {
		await addScore('Zara', 870)
		await addScore('Adam', 870)

		expect(await getJson('c3')).toStrictEqual(
			leaderboard([
				...initialOrder.slice(0, 4),
				['Zara', 870],
				['Adam', 870],
				['Ethan', 540]
			])
		)
	})

	test('moves a new best result to the first place', async () => {
		await addScore('Max', 1500)

		expect(await getJson('c3')).toStrictEqual(
			leaderboard([['Max', 1500], ...initialOrder])
		)
	})
})
