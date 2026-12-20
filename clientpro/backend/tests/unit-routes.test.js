const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../src/app');
const User = require('../src/models/User');
const Employee = require('../src/models/Employee');
const customerService = require('../src/services/customerService');
const leadService = require('../src/services/leadService');
const employeeService = require('../src/services/employeeService');
const activityService = require('../src/services/activityService');
const reminderService = require('../src/services/reminderService');
const analyticsService = require('../src/services/analyticsService');
const { generateToken, verifyToken } = require('../src/utils/tokenUtils');
const { toCsv } = require('../src/utils/csvExporter');
const { buildPaginationAndSort, escapeRegex } = require('../src/utils/queryHelpers');
const { errorHandler } = require('../src/middleware/errorMiddleware');

const VALID_ID = '507f1f77bcf86cd799439011';

describe('ClientPro Backend Unit, Middleware, Validation & Route Contract Tests', () => {
  afterEach((t) => {
    // Restore any stubbed methods if test uses mock
  });

  it('Utilities: tokenUtils, csvExporter, and queryHelpers work accurately', () => {
    const token = generateToken(VALID_ID, 'admin');
    const decoded = verifyToken(token);
    assert.equal(decoded.id, VALID_ID);
    assert.equal(decoded.role, 'admin');

    const csv = toCsv(
      [{ name: 'Acme, "Inc"', nested: { owner: 'Alice' } }],
      [
        { label: 'Company', key: 'name' },
        { label: 'Owner', key: 'nested.owner' },
      ]
    );
    assert.equal(csv, 'Company,Owner\r\n"Acme, ""Inc""",Alice');

    const pag = buildPaginationAndSort({ page: '2', limit: '25', sortBy: 'name', sortOrder: 'asc' }, ['name']);
    assert.equal(pag.page, 2);
    assert.equal(pag.limit, 25);
    assert.equal(pag.skip, 25);
    assert.deepEqual(pag.sortObj, { name: 1 });
    assert.equal(escapeRegex('a+b(c)'), 'a\\+b\\(c\\)');
  });

  it('Error middleware maps Mongoose and JWT errors to proper HTTP statuses', () => {
    const makeRes = () => {
      const res = { statusCode: 200, body: null };
      res.status = (code) => {
        res.statusCode = code;
        return res;
      };
      res.json = (data) => {
        res.body = data;
        return res;
      };
      return res;
    };

    const res1 = makeRes();
    errorHandler({ name: 'CastError', path: 'id', value: 'bad' }, {}, res1, () => {});
    assert.equal(res1.statusCode, 400);

    const res2 = makeRes();
    errorHandler({ code: 11000, keyValue: { email: 'a@b.com' } }, {}, res2, () => {});
    assert.equal(res2.statusCode, 409);

    const res3 = makeRes();
    errorHandler({ name: 'JsonWebTokenError' }, {}, res3, () => {});
    assert.equal(res3.statusCode, 401);
  });

  it('GET /api/health returns 200 and unknown routes return 404', async () => {
    const health = await request(app).get('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const missing = await request(app).get('/api/nonexistent-endpoint');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);
  });

  it('Protected routes enforce JWT auth (401) and role-based access control (403)', async (t) => {
    const unauth = await request(app).get('/api/customers');
    assert.equal(unauth.status, 401);

    const badToken = await request(app)
      .get('/api/customers')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badToken.status, 401);

    t.mock.method(User, 'findById', async () => ({
      _id: VALID_ID,
      name: 'Exec User',
      email: 'exec@clientpro.io',
      role: 'sales_executive',
      isActive: true,
    }));
    t.mock.method(Employee, 'findOne', () => ({
      lean: async () => ({ _id: VALID_ID, name: 'Exec User' }),
    }));

    const execToken = generateToken(VALID_ID, 'sales_executive');

    // sales_executive forbidden from creating employee or deleting customer or assigning lead
    const empForbidden = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${execToken}`)
      .send({ employeeCode: 'E1', name: 'Test', email: 't@t.com' });
    assert.equal(empForbidden.status, 403);

    const assignForbidden = await request(app)
      .patch(`/api/leads/${VALID_ID}/assign`)
      .set('Authorization', `Bearer ${execToken}`)
      .send({ assignedTo: VALID_ID });
    assert.equal(assignForbidden.status, 403);

    const deleteCustForbidden = await request(app)
      .delete(`/api/customers/${VALID_ID}`)
      .set('Authorization', `Bearer ${execToken}`);
    assert.equal(deleteCustForbidden.status, 403);
  });

  it('Validation middleware returns 422 with structured field errors on bad payloads', async (t) => {
    t.mock.method(User, 'findById', async () => ({
      _id: VALID_ID,
      name: 'Admin User',
      email: 'admin@clientpro.io',
      role: 'admin',
      isActive: true,
    }));
    t.mock.method(Employee, 'findOne', () => ({
      lean: async () => ({ _id: VALID_ID, name: 'Admin User' }),
    }));

    const adminToken = generateToken(VALID_ID, 'admin');

    const badRegister = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'not-an-email', password: '123' });
    assert.equal(badRegister.status, 422);
    assert.ok(badRegister.body.errors.length >= 3);

    const badCustomer = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: '', email: 'bad', company: '' });
    assert.equal(badCustomer.status, 422);

    const badLead = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Deal', stage: 'invalid_stage' });
    assert.equal(badLead.status, 422);

    const badReminder = await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Call', dueDate: 'not-a-date' });
    assert.equal(badReminder.status, 422);
  });

  it('All primary CRM endpoints route cleanly through controllers and services', async (t) => {
    t.mock.method(User, 'findById', async () => ({
      _id: VALID_ID,
      name: 'Admin User',
      email: 'admin@clientpro.io',
      role: 'admin',
      isActive: true,
    }));
    t.mock.method(Employee, 'findOne', () => ({
      lean: async () => ({ _id: VALID_ID, name: 'Admin User' }),
    }));

    const adminToken = generateToken(VALID_ID, 'admin');

    t.mock.method(customerService, 'listCustomers', async () => ({
      customers: [{ _id: VALID_ID, name: 'Marcus Vance', company: 'Nexus' }],
      industries: ['Cloud'],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    }));
    t.mock.method(leadService, 'getPipelineBoard', async () => ({
      stages: [{ stage: 'new', count: 1, totalValue: 10000, leads: [] }],
    }));
    t.mock.method(leadService, 'updateLeadStage', async () => ({
      _id: VALID_ID,
      stage: 'proposal',
      status: 'in_progress',
    }));
    t.mock.method(employeeService, 'getSalesExecutives', async () => [
      { _id: VALID_ID, name: 'Liam Carter' },
    ]);
    t.mock.method(activityService, 'listActivities', async () => ({
      activities: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    }));
    t.mock.method(reminderService, 'listReminders', async () => ({
      reminders: [],
      summary: { overdueCount: 0, pendingCount: 0 },
      pagination: { page: 1, limit: 15, total: 0, totalPages: 1 },
    }));
    t.mock.method(analyticsService, 'getOverview', async () => ({
      kpis: { totalCustomers: 8, totalLeads: 11, wonRevenue: 260000 },
      pipelineByStage: [],
      leadsBySource: [],
      monthlyRevenue: [],
      topExecutives: [],
      recentActivities: [],
      upcomingReminders: [],
    }));
    t.mock.method(analyticsService, 'exportReportCsv', async () => 'Col1,Col2\r\nVal1,Val2');

    const [cRes, pRes, stRes, eRes, aRes, rRes, anRes, csvRes] = await Promise.all([
      request(app).get('/api/customers').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/leads/pipeline').set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .patch(`/api/leads/${VALID_ID}/stage`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stage: 'proposal', position: 0 }),
      request(app).get('/api/employees/sales-executives').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/activities').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/reminders').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/analytics/overview').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/analytics/export?type=sales_performance').set('Authorization', `Bearer ${adminToken}`),
    ]);

    assert.equal(cRes.status, 200);
    assert.equal(pRes.status, 200);
    assert.equal(stRes.status, 200);
    assert.equal(eRes.status, 200);
    assert.equal(aRes.status, 200);
    assert.equal(rRes.status, 200);
    assert.equal(anRes.status, 200);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
  });
});
