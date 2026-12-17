// Jest only: strips TypeScript and turns ES modules into CommonJS. Apps compile this package
// with their own toolchains.
module.exports = {
  presets: ['@babel/preset-typescript'],
  plugins: ['@babel/plugin-transform-modules-commonjs'],
};
