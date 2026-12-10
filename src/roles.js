// Role → permitted actions. PROPOSED: user roles and access boundaries require confirmation (D-07).
export const PERMISSIONS = {
  VIEWER: ['movements:view', 'allocations:view_confirmed'],
  ALLOCATOR: [
    'movements:view', 'allocations:view_confirmed', 'allocations:view_draft',
    'allocations:create', 'allocations:confirm', 'allocations:reallocate',
    'allocations:cancel', 'allocations:review', 'allocations:comm',
    'pilots:view', 'audit:view',
    // Meridian is the initial system of record: allocators capture movements and pilot availability directly (AC15).
    // Availability entry for allocators is proposed (D-07, catalogue FR_212, FR_213, FR_282).
    'movements:create', 'pilots:update_availability',
  ],
  SUPERVISOR: [
    'movements:view', 'allocations:view_confirmed', 'allocations:view_draft',
    'allocations:create', 'allocations:confirm', 'allocations:reallocate',
    'allocations:cancel', 'allocations:review', 'allocations:comm',
    'pilots:view', 'audit:view', 'metrics:view',
    // Data maintenance in Meridian as system of record (AC15). Which roles may edit is proposed (D-07).
    'movements:create', 'movements:update', 'movements:import', 'pilots:update_availability',
  ],
};

export function can(user, permission) {
  return Boolean(user && PERMISSIONS[user.role]?.includes(permission));
}
