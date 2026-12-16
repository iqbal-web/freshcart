// Root config: lints repo-level files (configs, scripts). Each workspace has its own.
import base from '@freshcart/config/eslint';

export default [...base, { ignores: ['apps/**', 'packages/**'] }];
