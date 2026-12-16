// Used by Jest only. FC-07 switches the test preset to jest-expo for React Native components.
module.exports = {
  presets: [['@babel/preset-env', { targets: { node: 'current' } }], '@babel/preset-typescript'],
};
