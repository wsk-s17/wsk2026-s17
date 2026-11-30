import { expect } from 'vitest'
import { taskUrl } from './config.js'

// Адрес задачи с GET-параметрами
export function buildUrl(task, params = {}) {
	const url = new URL(taskUrl(task))
	for (const [name, value] of Object.entries(params)) {
		url.searchParams.set(name, value)
	}
	return url
}

export function postForm(task, data) {
	return fetch(taskUrl(task), {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams(data)
	})
}

// Ответ 200 с Content-Type application/json
export async function readJson(response) {
	const body = await response.text()
	expect(response.status, body).toBe(200)
	expect(response.headers.get('content-type'), 'Content-Type').toMatch(
		/application\/json/i
	)
	return JSON.parse(body)
}

export async function getJson(task, params) {
	return readJson(await fetch(buildUrl(task, params)))
}

// Ключи объекта ровно такие, как в задании
export function expectKeys(object, keys) {
	expect(Object.keys(object).sort()).toEqual([...keys].sort())
}

// Сравнение массивов без учёта порядка
export function sortRows(rows) {
	return [...rows].sort((first, second) =>
		JSON.stringify(first).localeCompare(JSON.stringify(second))
	)
}
