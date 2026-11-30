// Не BASE_URL: это имя занято Vite/Vitest (там всегда "/")
const baseUrl = (process.env.API_URL || 'http://localhost:8000').replace(
	/\/+$/,
	''
)

// Адрес задачи: C1_URL ... C4_URL или API_URL/module-e-cX/
export function taskUrl(task) {
	return (
		process.env[`${task.toUpperCase()}_URL`] || `${baseUrl}/module-e-${task}/`
	)
}

export const dbConfig = {
	host: process.env.DB_HOST || 'db.infra.wsk17.dev',
	port: Number(process.env.DB_PORT || 3306),
	user: process.env.DB_USER || 'root',
	password: process.env.DB_PASSWORD || '',
	database: process.env.DB_NAME || 'module_e'
}
