export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      1,
      'always',
      [
        'mobile',
        'admin',
        'ui',
        'api',
        'types',
        'config',
        'db',
        'ci',
        'docs',
        'deps',
        'cart',
        'catalog',
        'checkout',
        'orders',
        'account',
        'wishlist',
        'auth',
      ],
    ],
  },
};
