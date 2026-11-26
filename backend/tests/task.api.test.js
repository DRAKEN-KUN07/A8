import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Task } from '../src/models/Task.js';

let mongoServer;
let app;

describe('To-Do List API Integration Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
    app = createApp();
  });

  beforeEach(async () => {
    await Task.deleteMany({});
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('GET /api/health returns service and database status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('POST /api/tasks creates a task and syncs status/completed', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({
        title: '  Write Express API  ',
        description: 'Implement Controller, Service, and Routes layers',
        priority: 'high',
        category: 'Backend',
        dueDate: '2026-12-01T10:00:00.000Z',
      })
      .expect(201);

    assert.equal(res.body.success, true);
    assert.equal(res.body.data.title, 'Write Express API');
    assert.equal(res.body.data.status, 'pending');
    assert.equal(res.body.data.completed, false);
    assert.equal(res.body.data.priority, 'high');
    assert.equal(res.body.data.category, 'Backend');
    assert.ok(res.body.data._id);
    assert.ok(res.body.data.id);
  });

  it('POST /api/tasks rejects invalid or missing fields with 400', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({
        title: '   ',
        status: 'invalid-status',
        priority: 'urgent',
        dueDate: 'not-a-date',
      })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(res.body.errors));
    assert.equal(res.body.errors.length, 4);
  });

  it('GET /api/tasks supports searching, filtering, sorting, and stats', async () => {
    await Task.create([
      {
        title: 'Build MongoDB schema',
        description: 'Define indexes and enums',
        status: 'completed',
        priority: 'high',
        category: 'Backend',
      },
      {
        title: 'Design React layout (v2)',
        description: 'Responsive CSS cards',
        status: 'in-progress',
        priority: 'medium',
        category: 'Frontend',
      },
      {
        title: 'Write Postman tests',
        description: 'Verify CRUD endpoints',
        status: 'pending',
        priority: 'low',
        category: 'QA',
      },
    ]);

    const searchRes = await request(app).get('/api/tasks?search=(v2)').expect(200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].title, 'Design React layout (v2)');
    assert.deepEqual(searchRes.body.meta.stats, {
      total: 3,
      pending: 1,
      inProgress: 1,
      completed: 1,
    });

    const priorityRes = await request(app)
      .get('/api/tasks?sortBy=priority&order=desc')
      .expect(200);
    assert.deepEqual(
      priorityRes.body.data.map((t) => t.priority),
      ['high', 'medium', 'low']
    );

    const statusRes = await request(app).get('/api/tasks?status=in-progress').expect(200);
    assert.equal(statusRes.body.data.length, 1);
    assert.equal(statusRes.body.data[0].status, 'in-progress');
  });

  it('GET /api/tasks/:id returns a task and validates ObjectId / 404', async () => {
    const created = await Task.create({ title: 'Single task lookup' });

    const okRes = await request(app).get(`/api/tasks/${created._id}`).expect(200);
    assert.equal(okRes.body.data.title, 'Single task lookup');

    const badIdRes = await request(app).get('/api/tasks/invalid12345').expect(400);
    assert.equal(badIdRes.body.code, 'INVALID_ID');

    const missingRes = await request(app).get('/api/tasks/507f1f77bcf86cd799439011').expect(404);
    assert.equal(missingRes.body.code, 'TASK_NOT_FOUND');
  });

  it('PUT /api/tasks/:id updates details and rejects empty bodies', async () => {
    const created = await Task.create({ title: 'Original title', priority: 'low' });

    await request(app).put(`/api/tasks/${created._id}`).send({}).expect(400);

    const updated = await request(app)
      .put(`/api/tasks/${created._id}`)
      .send({
        title: 'Updated title',
        description: 'Added details',
        priority: 'high',
        status: 'in-progress',
        category: 'Work',
      })
      .expect(200);

    assert.equal(updated.body.data.title, 'Updated title');
    assert.equal(updated.body.data.description, 'Added details');
    assert.equal(updated.body.data.priority, 'high');
    assert.equal(updated.body.data.status, 'in-progress');
    assert.equal(updated.body.data.completed, false);
  });

  it('PATCH /api/tasks/:id/status toggles status and completed flag consistently', async () => {
    const created = await Task.create({ title: 'Status toggle test' });

    const doneRes = await request(app)
      .patch(`/api/tasks/${created._id}/status`)
      .send({ completed: true })
      .expect(200);
    assert.equal(doneRes.body.data.status, 'completed');
    assert.equal(doneRes.body.data.completed, true);

    const reopenRes = await request(app)
      .patch(`/api/tasks/${created._id}/status`)
      .send({ status: 'in-progress' })
      .expect(200);
    assert.equal(reopenRes.body.data.status, 'in-progress');
    assert.equal(reopenRes.body.data.completed, false);

    await request(app)
      .patch(`/api/tasks/${created._id}/status`)
      .send({ status: 'completed', completed: false })
      .expect(400);
  });

  it('DELETE /api/tasks/:id and DELETE /api/tasks/completed remove tasks cleanly', async () => {
    const t1 = await Task.create({ title: 'Keep me', status: 'pending' });
    const t2 = await Task.create({ title: 'Done 1', status: 'completed' });
    const t3 = await Task.create({ title: 'Delete single', status: 'pending' });

    await request(app).delete(`/api/tasks/${t3._id}`).expect(200);
    await request(app).delete(`/api/tasks/${t3._id}`).expect(404);

    const clearRes = await request(app).delete('/api/tasks/completed').expect(200);
    assert.equal(clearRes.body.data.deletedCount, 1);

    const remaining = await Task.find({});
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0]._id.toString(), t1._id.toString());
    assert.notEqual(remaining[0]._id.toString(), t2._id.toString());
  });

  it('handles malformed JSON and unknown routes gracefully', async () => {
    const jsonRes = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken"')
      .expect(400);
    assert.equal(jsonRes.body.code, 'INVALID_JSON');

    const notFound = await request(app).get('/api/unknown-endpoint').expect(404);
    assert.equal(notFound.body.code, 'ROUTE_NOT_FOUND');
  });
});
