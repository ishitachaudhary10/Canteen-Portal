export const ORDER_STATUSES = [
  'placed',
  'accepted',
  'preparing',
  'ready',
  'completed',
  'rejected',
  'cancelled',
];

export const ACTIVE_ORDER_STATUSES = ['placed', 'accepted', 'preparing', 'ready'];

// Single source of truth for allowed order status transitions and who may trigger each one.
export const TRANSITIONS = {
  placed: [
    { to: 'accepted', role: 'vendor' },
    { to: 'rejected', role: 'vendor' },
    { to: 'cancelled', role: 'consumer' },
  ],
  accepted: [{ to: 'preparing', role: 'vendor' }],
  preparing: [{ to: 'ready', role: 'vendor' }],
  ready: [{ to: 'completed', role: 'vendor' }],
  completed: [],
  rejected: [],
  cancelled: [],
};

export function isValidTransition(fromStatus, toStatus, role) {
  const allowed = TRANSITIONS[fromStatus] ?? [];
  return allowed.some((rule) => rule.to === toStatus && rule.role === role);
}

export function canTransition(fromStatus, toStatus) {
  const allowed = TRANSITIONS[fromStatus] ?? [];
  return allowed.some((rule) => rule.to === toStatus);
}

// Returns every source status from which `role` is allowed to move an order to `toStatus`.
// Used directly inside the atomic findOneAndUpdate query to block concurrent races.
export function getAllowedFromStatuses(toStatus, role) {
  return Object.entries(TRANSITIONS)
    .filter(([, rules]) => rules.some((rule) => rule.to === toStatus && rule.role === role))
    .map(([fromStatus]) => fromStatus);
}
