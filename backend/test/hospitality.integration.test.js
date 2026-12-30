import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomBytes } from 'node:crypto';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Writes only to an explicitly selected, isolated verification database and temporary storage.
test('MySQL catalogue, credentialed CORS, upload publication and page revisions', {
  skip: process.env.RUN_DB_TESTS !== '1' || process.env.RUN_CMS_TESTS !== '1',
}, async () => {
  const target = new URL(process.env.DATABASE_URL);
  assert.equal(target.hostname, '127.0.0.1');
  assert.match(target.pathname, /^\/gulsaga_verify_[a-z0-9_]+$/);
  process.env.STORAGE_TYPE = 'local';
  process.env.STORAGE_DIRECTORY = await mkdtemp(join(tmpdir(), 'gulsaga-cms-'));
  process.env.NODE_ENV = 'development';
  const { createApp } = await import('../src/app.js');
  const { db } = await import('../src/db.js');
  const { default: request } = await import('supertest');
  const { default: bcrypt } = await import('bcryptjs');
  const app = createApp();
  const agent = request.agent(app);
  try {
    await agent.options('/api/auth/csrf').set('Origin', 'http://127.0.0.1:8090')
      .set('Access-Control-Request-Method', 'PUT')
      .expect('access-control-allow-credentials', 'true')
      .expect('access-control-allow-origin', 'http://127.0.0.1:8090').expect(204);
    await agent.options('/api/auth/csrf').set('Origin', 'http://localhost:8091').expect(403);
    await agent.get('/api/public/partner-properties').expect(200);
    const { collections } = (await agent.get('/api/public/hospitality').expect(200)).body;
    for (const key of ['resorts', 'destinations', 'plans', 'plan_features', 'benefits',
      'steps', 'faqs', 'stats', 'testimonials', 'themes', 'contact_channels', 'site_links',
      'network_partners', 'experience_catalog']) assert.ok(Array.isArray(collections[key]), key);

    const password = randomBytes(20).toString('hex');
    const email = randomBytes(12).toString('hex') + '@example.invalid';
    await db.adminUser.create({ data: {
      email, name: 'CMS verification', passwordHash: await bcrypt.hash(password, 5),
      role: 'SUPER_ADMIN', permissions: [],
    } });
    await agent.post('/api/admin/site-media').expect(403);
    const csrf = (await agent.get('/api/auth/csrf').expect(200)).body.token;
    await agent.post('/api/admin/site-media').set('X-CSRF-Token', csrf).expect(401);
    const login = await agent.post('/api/auth/admin/login').set('X-CSRF-Token', csrf)
      .send({ email, password }).expect(200);
    await agent.get('/api/auth/admin/me').expect(200);
    const auth = 'Bearer ' + login.body.token;
    await request(app).get('/api/admin/dashboard/overview').set('Authorization', auth).expect(200);
    const source = new URL('../../src/assets/destinations/juna-mahal.webp', import.meta.url);
    const { fileURLToPath } = await import('node:url');
    const image = fileURLToPath(source);
    const draft = (await agent.post('/api/admin/uploads').set('X-CSRF-Token', login.body.csrfToken)
      .attach('image', image).expect(201)).body;
    const path = '/api/public/media/' + draft.id;
    await request(app).get(path).expect(404);
    await agent.patch('/api/admin/media/' + draft.id).set('Authorization', auth)
      .send({ published: true }).expect(200);
    await request(app).get(path).expect('Content-Type', /image\/webp/).expect(200);
    const upload = (await agent.post('/api/admin/site-media').set('Authorization', auth)
      .attach('file', image).expect(201)).body;
    await request(app).get(upload.url).expect('Cross-Origin-Resource-Policy', 'cross-origin').expect(200);
    const data = { hero: { image: { name: 'CMS verification', type: 'image', src: upload.url } } };
    const write = await agent.put('/api/admin/site-content/home').set('Authorization', auth)
      .send({ data }).expect(200);
    const fresh = (await request(app).get('/api/public/site-content').expect(200)).body.content.home;
    assert.deepEqual(fresh, { data, version: write.body.version });
    const history = await agent.get('/api/admin/site-content/home/revisions').expect(200);
    assert.equal(history.body.rows[0].version, fresh.version);
  } finally {
    await db.$disconnect();
  }
});
