export type AuthenticatedRoute = 'CustomerTabs' | 'DriverTabs';

export function getAuthenticatedRoute(roles: string[]): AuthenticatedRoute {
  return roles.includes('DRIVER') || roles.includes('ADMIN') ? 'DriverTabs' : 'CustomerTabs';
}
