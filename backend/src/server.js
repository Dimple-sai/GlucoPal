const { config, assertConfig } = require('./config');

assertConfig();
const { createApp } = require('./app');

createApp().listen(config.port, () => {
  console.log(`Sweety API running on http://localhost:${config.port}`);
});
