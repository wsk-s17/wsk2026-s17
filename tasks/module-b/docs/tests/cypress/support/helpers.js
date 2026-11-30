// Предустановленный администратор из задания
export const ADMIN = { name: 'Administrator', email: 'admin@ecocity.wsk', password: 'adminpass' };

let counter = 0;

// Уникальный суффикс, чтобы тесты не зависели от данных в базе
export function uid() {
  counter += 1;
  return `${Date.now().toString(36)}${counter}${Math.random().toString(36).slice(2, 6)}`;
}

export function newUser() {
  const id = uid();

  return {
    name: `User ${id}`,
    phone: `+7${String(Date.now()).slice(-10)}`,
    email: `user.${id}@test.wsk`,
    password: 'secret123',
  };
}

function shift(days) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return value;
}

function pad(number) {
  return String(number).padStart(2, '0');
}

// Дата для input type="date": YYYY-MM-DD
export function date(days) {
  const value = shift(days);
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

// Дата для input type="datetime-local": YYYY-MM-DDTHH:mm
export function dateTime(days) {
  return `${date(days)}T10:00`;
}

// Мероприятие в будущем
export function newEvent(overrides = {}) {
  return {
    title: `Event ${uid()}`,
    description: 'City cleanup.\nGloves are provided.',
    startsAt: dateTime(30),
    address: `Green street ${uid()}`,
    max: 10,
    registrationStarts: date(-1),
    registrationEnds: date(20),
    ...overrides,
  };
}

// Мероприятие, которое уже прошло
export function pastEvent(overrides = {}) {
  return newEvent({
    startsAt: dateTime(-2),
    registrationStarts: date(-10),
    registrationEnds: date(-3),
    ...overrides,
  });
}

// Картинка 1x1 PNG для загрузки
export const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
