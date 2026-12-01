// Estende o app.json conforme o perfil do build (EAS_BUILD_PROFILE).
// - production: usa o App ID REAL do AdMob e bloqueia permissões que o app não usa.
// - demais perfis: mantém o App ID de teste do Google.

const TEST_ADMOB_ANDROID_ID = 'ca-app-pub-3940256099942544~3347511713';
const ADMOB_APP_ID = /^ca-app-pub-(\d{16})~\d{10}$/;
const ADMOB_UNIT_ID = /^ca-app-pub-(\d{16})\/\d{10}$/;

// O Expo inclui estas permissões por padrão, mas o Dose Certa não usa nenhuma delas.
const UNUSED_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
];

module.exports = ({ config }) => {
  const isProduction = process.env.EAS_BUILD_PROFILE === 'production';
  const appId = process.env.ADMOB_ANDROID_APP_ID || TEST_ADMOB_ANDROID_ID;

  if (isProduction) {
    const app = ADMOB_APP_ID.exec(appId);
    const unit = ADMOB_UNIT_ID.exec(process.env.EXPO_PUBLIC_ADMOB_BANNER_ID || '');
    if (!app || appId === TEST_ADMOB_ANDROID_ID) {
      throw new Error(
        'Build de produção sem o App ID real do AdMob. Defina ADMOB_ANDROID_APP_ID no perfil ' +
          '"production" do eas.json (formato ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX).',
      );
    }
    if (!unit) {
      throw new Error('Defina EXPO_PUBLIC_ADMOB_BANNER_ID (ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX) no perfil "production".');
    }
    if (app[1] !== unit[1]) {
      throw new Error('O App ID e o ID do banner do AdMob são de contas diferentes. Confira os dois valores no AdMob.');
    }
  }

  return {
    ...config,
    plugins: (config.plugins ?? []).map((plugin) =>
      Array.isArray(plugin) && plugin[0] === 'react-native-google-mobile-ads'
        ? [plugin[0], { ...plugin[1], androidAppId: appId }]
        : plugin,
    ),
    android: {
      ...config.android,
      ...(isProduction ? { blockedPermissions: UNUSED_PERMISSIONS } : {}),
    },
  };
};
