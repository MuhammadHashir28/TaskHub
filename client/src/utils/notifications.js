// Unique IDs for client-side (toast) notifications so rapid events never collide
let counter = 0;
export const makeLocalId = () =>
  `${Date.now().toString(36)}-${(++counter).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const makeLocalNotification = (title, message, type = 'info') => ({
  id: makeLocalId(),
  title,
  message,
  type,
  read: false,
  createdAt: new Date().toISOString()
});
