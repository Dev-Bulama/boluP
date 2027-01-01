// "write" on a module also allows viewing it. Owner has everything.
const MODULES = ['dashboard', 'pages', 'content', 'media', 'bookings', 'projects', 'finance', 'customers', 'messages', 'interactive', 'scripts', 'appearance', 'settings', 'seo', 'emails', 'users', 'audit', 'backup'];
const ROLES = {
  owner: ['Owner', ['*']],
  manager: ['Manager', ['dashboard', 'pages', 'content', 'media', 'bookings', 'projects', 'finance', 'customers', 'messages', 'interactive', 'appearance', 'seo', 'emails', 'audit']],
  editor: ['Editor', ['dashboard', 'pages', 'content', 'media', 'interactive', 'seo']],
  engineer: ['Engineer', ['dashboard', 'media', 'bookings', 'projects', 'interactive']],
  support: ['Support', ['dashboard', 'bookings', 'customers', 'messages']],
};
const can = (user, mod) => !!user?.permissions && (user.permissions.includes('*') || user.permissions.includes(mod));
module.exports = { MODULES, ROLES, can };
