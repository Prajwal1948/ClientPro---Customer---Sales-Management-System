const buildPaginationAndSort = (query, allowedSortFields = ['createdAt'], defaultSort = '-createdAt') => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  let sortObj = { createdAt: -1 };
  const sortBy = query.sortBy;
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  if (sortBy && allowedSortFields.includes(sortBy)) {
    sortObj = { [sortBy]: sortOrder };
  } else if (typeof defaultSort === 'string') {
    const desc = defaultSort.startsWith('-');
    const field = desc ? defaultSort.slice(1) : defaultSort;
    sortObj = { [field]: desc ? -1 : 1 };
  }

  return { page, limit, skip, sortObj };
};

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { buildPaginationAndSort, escapeRegex };
