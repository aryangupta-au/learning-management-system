'use strict';

function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawPageSize = Number.parseInt(query.pageSize, 10) || 20;
  const pageSize = Math.min(100, Math.max(1, rawPageSize));
  return { page, pageSize };
}

function paginate(items, query = {}) {
  const { page, pageSize } = parsePagination(query);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  return {
    data: items.slice(start, start + pageSize),
    pagination: { page, pageSize, total, totalPages },
  };
}

module.exports = { parsePagination, paginate };
