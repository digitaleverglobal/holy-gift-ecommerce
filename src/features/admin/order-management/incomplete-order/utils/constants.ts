export const incompleteOrderStatusEnums = [
  "new",
  "hold",
  "not_respond",
  "confirm",
  "delete",
];

export const incompleteOrderQueryKeysName = [
  "from",
  "to",
  "page",
  "status",
  "query",
  "limit",
  "employee",
  "hasNote",
  // "search" = opened from the navbar quick-search; lists every match of
  // `query` regardless of assignment (see incomplete-order GET route).
  "scope",
];
