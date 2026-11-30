import mysql from 'mysql2/promise'
import { readFileSync } from 'node:fs'
import { dbConfig } from './config.js'

// Таблицы каждой задачи (удаляются перед загрузкой schema.sql)
const tables = {
	c2: ['C2_products'],
	c3: ['C3_scores'],
	c4: ['C4_loans', 'C4_members', 'C4_books']
}

export function connect(withDatabase = true) {
	const { database, ...server } = dbConfig
	return mysql.createConnection({
		...server,
		...(withDatabase ? { database } : {}),
		multipleStatements: true
	})
}

// Пересоздать таблицы задачи из исходного schema.sql
export async function resetSchema(task) {
	const schema = readFileSync(
		new URL(`../fixtures/${task}-schema.sql`, import.meta.url),
		'utf8'
	)
	const dropTables = tables[task]
		.map(table => `DROP TABLE IF EXISTS ${table};`)
		.join('\n')

	const connection = await connect()
	try {
		await connection.query(`${dropTables}\n${schema}`)
	} finally {
		await connection.end()
	}
}

export async function query(sql, params = []) {
	const connection = await connect()
	try {
		const [rows] = await connection.query(sql, params)
		return rows
	} finally {
		await connection.end()
	}
}
