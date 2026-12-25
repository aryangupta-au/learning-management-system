'use strict';

const { NotFoundError } = require('../utils/errors');
const { nextId, nowIso } = require('../store/inMemoryStore');

function notify(store, userId, type, title, message) {
  const notification = {
    id: nextId(store, 'notification'),
    userId,
    type,
    title,
    message,
    readAt: null,
    createdAt: nowIso(),
  };
  store.notifications.push(notification);
  return notification;
}

function listNotifications(store, userId, { unreadOnly = false } = {}) {
  return store.notifications
    .filter((item) => item.userId === userId)
    .filter((item) => !unreadOnly || !item.readAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function unreadCount(store, userId) {
  return listNotifications(store, userId, { unreadOnly: true }).length;
}

function markAsRead(store, userId, notificationId) {
  const notification = store.notifications.find(
    (item) => item.id === notificationId && item.userId === userId
  );
  if (!notification) throw new NotFoundError('Notification');
  if (!notification.readAt) notification.readAt = nowIso();
  return notification;
}

function markAllAsRead(store, userId) {
  let updated = 0;
  for (const notification of store.notifications) {
    if (notification.userId === userId && !notification.readAt) {
      notification.readAt = nowIso();
      updated += 1;
    }
  }
  return updated;
}

module.exports = { notify, listNotifications, unreadCount, markAsRead, markAllAsRead };
