export const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const SERVICE_SORTS = {
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
};

export const buildServiceFilter = ({ search, category, status }) => {
  const filter = {};

  if (status) filter.status = status;
  if (category) filter.category = category;
  if (search) {
    filter.name = { $regex: escapeRegExp(search), $options: "i" };
  }

  return filter;
};

export const getPagination = ({ page, limit }) => ({
  skip: (page - 1) * limit,
  limit,
  page,
});

export const buildPaginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
