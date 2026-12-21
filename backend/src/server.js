const app = require('./app');

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Local backend server running at http://localhost:${PORT}`);
});
