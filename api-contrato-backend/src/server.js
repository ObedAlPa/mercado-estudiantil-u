const { createApp } = require('./app');

const port = Number(process.env.PORT || 4010);
const host = '127.0.0.1';

createApp().listen(port, host, () => {
  console.log(`Mercado estudiantil API demo listening on http://${host}:${port}`);
});
