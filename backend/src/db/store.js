const fs = require('fs');
const path = require('path');

const DEFAULT_DB_PATH = path.join(__dirname, '..', '..', 'data', 'db.json');

const getDbPath = () => process.env.DB_FILE || DEFAULT_DB_PATH;

const createEmptyData = () => ({
  users: [],
  posts: [],
  likes: [],
  follows: [],
});

const ensureDbFile = (dbPath) => {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(createEmptyData(), null, 2), 'utf8');
  }
};

const readDb = () => {
  const dbPath = getDbPath();
  ensureDbFile(dbPath);
  try {
    const raw = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...createEmptyData(),
      ...parsed,
    };
  } catch (error) {
    const empty = createEmptyData();
    fs.writeFileSync(dbPath, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
};

const writeDb = (data) => {
  const dbPath = getDbPath();
  ensureDbFile(dbPath);
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
};

const resetDb = () => {
  const dbPath = getDbPath();
  writeDb(createEmptyData());
  return dbPath;
};

module.exports = {
  readDb,
  writeDb,
  resetDb,
  getDbPath,
};
