module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          alias: {
            '@': './',
            '@alumni/config': '../../packages/config/src',
            '@alumni/i18n': '../../packages/i18n/src',
            '@alumni/types': '../../packages/types/src',
            '@alumni/ui': '../../packages/ui/src',
            '@alumni/sdk': '../../packages/sdk/src',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
