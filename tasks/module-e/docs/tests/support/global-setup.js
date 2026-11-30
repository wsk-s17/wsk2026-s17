import { dbConfig } from './config.js'
import { connect, resetSchema } from './db.js'

// Перед всеми тестами: база есть, таблицы как в schema.sql
export default async function setup() {
	const connection = await connect(false)
	try {
		await connection.query(
			`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``
		)
	} finally {
		await connection.end()
	}

	for (const task of ['c2', 'c3', 'c4']) {
		await resetSchema(task)
	}
}
