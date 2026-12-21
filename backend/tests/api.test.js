const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

// Isolate test database in a temp file before requiring app
const testDbPath = path.join(os.tmpdir(), `kiro-workshop-test-${Date.now()}.json`);
process.env.DB_FILE = testDbPath;

const app = require('../src/app');
const { resetDb } = require('../src/db/store');

describe('Local Micro-Blogging API', () => {
  beforeEach(() => {
    resetDb();
  });

  afterAll(() => {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  it('responds to /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', mode: 'local' });
  });

  it('supports full auth, posts, likes, profile, and follow flow', async () => {
    // 1. Register two users
    const regAlice = await request(app).post('/auth/register').send({
      username: 'alice',
      email: 'alice@example.com',
      password: 'Password123!',
      displayName: 'Alice',
    });
    expect(regAlice.status).toBe(201);
    const aliceId = regAlice.body.user.id;

    const regBob = await request(app).post('/auth/register').send({
      username: 'bob',
      email: 'bob@example.com',
      password: 'Password123!',
      displayName: 'Bob',
    });
    expect(regBob.status).toBe(201);
    const bobId = regBob.body.user.id;

    // 2. Login as Alice (frontend sends username in `email` field)
    const loginAlice = await request(app).post('/auth/login').send({
      email: 'alice',
      password: 'Password123!',
    });
    expect(loginAlice.status).toBe(200);
    const aliceToken = loginAlice.body.token;
    expect(aliceToken).toBeTruthy();

    // 3. Get & update profile
    const profileRes = await request(app)
      .get(`/users/${aliceId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.username).toBe('alice');

    const updateProfileRes = await request(app)
      .put(`/users/${aliceId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ displayName: 'Alice Updated', bio: 'Hello local workshop!' });
    expect(updateProfileRes.status).toBe(200);
    expect(updateProfileRes.body.user.bio).toBe('Hello local workshop!');

    // 4. Create & list posts
    const createPostRes = await request(app)
      .post('/posts')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ content: 'First local post!' });
    expect(createPostRes.status).toBe(201);
    const postId = createPostRes.body.post.id;

    const listPostsRes = await request(app)
      .get('/posts?limit=10&sortBy=newest')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(listPostsRes.status).toBe(200);
    expect(listPostsRes.body.posts).toHaveLength(1);
    expect(listPostsRes.body.posts[0].content).toBe('First local post!');

    // 5. Like & unlike post
    const likeRes = await request(app)
      .post(`/posts/${postId}/like`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(likeRes.status).toBe(200);
    expect(likeRes.body.post.likesCount).toBe(1);

    const unlikeRes = await request(app)
      .post(`/posts/${postId}/unlike`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(unlikeRes.status).toBe(200);
    expect(unlikeRes.body.post.likesCount).toBe(0);

    // 6. Follow, check following, unfollow Bob
    const followRes = await request(app)
      .post(`/users/${bobId}/follow`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(followRes.status).toBe(200);

    const checkFollowRes = await request(app)
      .get(`/users/${bobId}/following`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(checkFollowRes.status).toBe(200);
    expect(checkFollowRes.body.following).toBe(true);

    const unfollowRes = await request(app)
      .post(`/users/${bobId}/unfollow`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(unfollowRes.status).toBe(200);
  });
});
