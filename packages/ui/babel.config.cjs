// Jest only (apps compile @freshcart/ui with their own Babel/SWC setup).
module.exports = {
  presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }]],
};
