export default ({ config }) => {
  return {
    ...config,
    extra: {
      ...(config.extra || {}),
      eas: {
        projectId: "cfa6a310-5476-4426-a260-7a1404b26f75",
      },
      API_BASE_URL: process.env.API_BASE_URL || 'https://api.smartfarmassist.com',
      FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
      FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
      FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
      FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID,
      FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
      FIREBASE_DATABASE_URL: process.env.FIREBASE_DATABASE_URL,
      WEATHER_API_KEY: process.env.WEATHER_API_KEY,
    },
  };
};
