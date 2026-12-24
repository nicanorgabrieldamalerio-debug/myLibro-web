// Each role has its own area of the site.
export const BASE = { admin: '/admin', librarian: '/librarian', student: '/student', faculty: '/faculty' };
export const isStaff = role => role === 'admin' || role === 'librarian';
export const loginPath = path => (/^\/(admin|librarian)(\/|-|$)/.test(path) ? '/admin-login' : '/login');
export const myBase = () => { try { return BASE[JSON.parse(localStorage.getItem('user')).role] || ''; } catch { return ''; } };
