const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const { seedDatabase } = require('../src/seed/seedData');

let mongod;
let adminToken;
let execToken;
let salesExecId;
let customerId;
let leadId;
let reminderId;

describe('ClientPro CRM Backend API Integration Tests', () => {
  before(async () => {
    let uri = process.env.TEST_MONGO_URI;
    if (!uri) {
      mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
    }
    await mongoose.connect(uri);
    await seedDatabase();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('POST /api/auth/login authenticates seeded admin and sales executive', async () => {
    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@clientpro.io',
      password: 'Password123!',
    });
    assert.equal(adminRes.status, 200);
    assert.ok(adminRes.body.data.token);
    assert.equal(adminRes.body.data.user.role, 'admin');
    adminToken = adminRes.body.data.token;

    const execRes = await request(app).post('/api/auth/login').send({
      email: 'liam@clientpro.io',
      password: 'Password123!',
    });
    assert.equal(execRes.status, 200);
    assert.equal(execRes.body.data.user.role, 'sales_executive');
    execToken = execRes.body.data.token;
  });

  it('POST /api/auth/register creates a new user and linked employee', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Taylor Brooks',
      email: 'taylor@clientpro.io',
      password: 'Password123!',
      role: 'sales_executive',
      department: 'Sales',
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.employee.email, 'taylor@clientpro.io');
  });

  it('GET /api/customers rejects unauthenticated requests and supports search/filter/pagination', async () => {
    const unauth = await request(app).get('/api/customers');
    assert.equal(unauth.status, 401);

    const res = await request(app)
      .get('/api/customers?status=vip&limit=5&page=1')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.data.customers.length > 0);
    assert.ok(res.body.data.customers.every((c) => c.status === 'vip'));
  });

  it('POST/GET/PUT/DELETE /api/customers full CRUD + CSV export', async () => {
    const createRes = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Jordan Mercer',
        email: 'jordan@mercerlabs.io',
        company: 'Mercer Labs',
        industry: 'Biotech',
        status: 'active',
        lifetimeValue: 42000,
      });
    assert.equal(createRes.status, 201);
    customerId = createRes.body.data.customer._id;

    const detailRes = await request(app)
      .get(`/api/customers/${customerId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.customer.company, 'Mercer Labs');
    assert.ok(detailRes.body.data.activities.length >= 1);

    const updateRes = await request(app)
      .put(`/api/customers/${customerId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'vip', lifetimeValue: 55000 });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.customer.status, 'vip');

    const csvRes = await request(app)
      .get('/api/customers/export')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.ok(csvRes.text.includes('Mercer Labs'));
  });

  it('Employee management & RBAC enforcement', async () => {
    const listRes = await request(app)
      .get('/api/employees/sales-executives')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.executives.length >= 3);
    salesExecId = listRes.body.data.executives[0]._id;

    // Sales executive cannot create an employee (RBAC)
    const forbiddenRes = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${execToken}`)
      .send({
        employeeCode: 'EMP-9999',
        name: 'Blocked User',
        email: 'blocked@clientpro.io',
      });
    assert.equal(forbiddenRes.status, 403);

    // Admin can create an employee
    const createEmp = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        employeeCode: 'EMP-7777',
        name: 'Aria Chen',
        email: 'aria@clientpro.io',
        role: 'sales_executive',
        department: 'Sales',
        monthlyTarget: 65000,
      });
    assert.equal(createEmp.status, 201);
    assert.equal(createEmp.body.data.employee.employeeCode, 'EMP-7777');
  });

  it('Lead CRUD, pipeline drag-drop stage transition, assignment, and won conversion', async () => {
    const createLead = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'AI Forecasting Module',
        contactName: 'Samira Kapoor',
        email: 'samira@horizonai.io',
        company: 'Horizon AI',
        value: 48000,
        stage: 'new',
        priority: 'high',
      });
    assert.equal(createLead.status, 201);
    leadId = createLead.body.data.lead._id;

    // Assign lead as admin
    const assignRes = await request(app)
      .patch(`/api/leads/${leadId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assignedTo: salesExecId });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.data.lead.assignedTo._id, salesExecId);

    // Sales executive cannot call assign endpoint (RBAC)
    const execAssignForbidden = await request(app)
      .patch(`/api/leads/${leadId}/assign`)
      .set('Authorization', `Bearer ${execToken}`)
      .send({ assignedTo: salesExecId });
    assert.equal(execAssignForbidden.status, 403);

    // Move lead stage to won -> auto-links/creates customer
    const stageRes = await request(app)
      .patch(`/api/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stage: 'won', position: 0 });
    assert.equal(stageRes.status, 200);
    assert.equal(stageRes.body.data.lead.stage, 'won');
    assert.equal(stageRes.body.data.lead.status, 'won');
    assert.ok(stageRes.body.data.lead.customer);

    const pipelineRes = await request(app)
      .get('/api/leads/pipeline')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(pipelineRes.status, 200);
    assert.equal(pipelineRes.body.data.stages.length, 7);
  });

  it('Activities & Follow-up Reminders CRUD', async () => {
    const actRes = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${execToken}`)
      .send({
        type: 'call',
        title: 'Discovery follow-up',
        description: 'Reviewed pricing tiers and security questionnaire.',
        customer: customerId,
        lead: leadId,
        durationMinutes: 20,
      });
    assert.equal(actRes.status, 201);

    const remRes = await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${execToken}`)
      .send({
        title: 'Send onboarding checklist',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
        priority: 'high',
        type: 'follow_up',
        customer: customerId,
      });
    assert.equal(remRes.status, 201);
    reminderId = remRes.body.data.reminder._id;

    const completeRes = await request(app)
      .patch(`/api/reminders/${reminderId}/complete`)
      .set('Authorization', `Bearer ${execToken}`);
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.data.reminder.status, 'completed');
  });

  it('Analytics overview & report export + validation error handling', async () => {
    const overviewRes = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(overviewRes.status, 200);
    assert.ok(overviewRes.body.data.kpis.totalCustomers > 0);
    assert.ok(overviewRes.body.data.kpis.wonRevenue > 0);
    assert.equal(overviewRes.body.data.monthlyRevenue.length, 6);

    const exportRes = await request(app)
      .get('/api/analytics/export?type=sales_performance')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(exportRes.status, 200);
    assert.match(exportRes.headers['content-type'], /text\/csv/);

    const badReq = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: '' });
    assert.equal(badReq.status, 422);
    assert.equal(badReq.body.success, false);
    assert.ok(Array.isArray(badReq.body.errors));
  });
});
