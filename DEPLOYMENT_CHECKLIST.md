# Imperial Suits - Deployment Checklist

**Project:** Imperial Suits E-Commerce Platform  
**Target Deployment:** Production  
**Estimated Duration:** 4-6 hours  
**Checklist Date:** 2026

---

## Pre-Deployment Phase (48 hours before)

### Infrastructure Readiness
- [ ] Production database instance provisioned
- [ ] Database backups configured and tested
- [ ] Server/hosting environment prepared (min 2GB RAM, 4 cores)
- [ ] SSL/HTTPS certificate obtained and installed
- [ ] Domain DNS configured (A records pointing to server IP)
- [ ] Firewall rules configured (80, 443 open; 5432 restricted)

### Code Readiness
- [ ] All code reviewed and approved
- [ ] No console.log() statements left in production code
- [ ] Environment variables documented
- [ ] Secrets not committed to git
- [ ] Latest dependencies installed (`npm install`)
- [ ] No hardcoded passwords/API keys anywhere

### Database Readiness
- [ ] Database backup taken and verified
  ```bash
  pg_dump imperial_db > backup_$(date +%Y%m%d_%H%M%S).sql
  gzip backup_*.sql
  # Verify backup is restorable
  ```
- [ ] Schema migration script tested locally
- [ ] Migration rollback procedure documented
- [ ] Database credentials secured in .env file

### Team Readiness
- [ ] Deployment steps documented
- [ ] Rollback procedures documented
- [ ] Team members notified of deployment window
- [ ] Monitoring/alerting configured
- [ ] Incident response plan ready
- [ ] Customer support briefed (if applicable)

---

## Staging Deployment Phase (Day Before)

### 1. Staging Environment Setup
```bash
# SSH into staging server
ssh admin@staging.imperial-suits.cm

# Create app directory
mkdir -p /opt/imperial-suits
cd /opt/imperial-suits

# Clone repository (if using git)
git clone https://github.com/yourorg/imperial-suits.git
cd imperial-suits

# Or copy files if not using git
scp -r . admin@staging.imperial-suits.cm:/opt/imperial-suits
```

### 2. Node Dependencies
```bash
cd server
npm install --production
npm install bcrypt cors helmet  # New packages
ls node_modules | grep -E "bcrypt|cors|helmet"  # Verify installed
```

### 3. Environment Configuration
```bash
# Create .env file on staging
cat > server/.env << EOF
NODE_ENV=staging
DB_HOST=staging-db.imperial-suits.cm
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=imperial_db
GHOST_ADMIN_PASSWORD=${STRONG_PASSWORD}
PORT=3000
CORS_ORIGIN=https://staging.imperial-suits.cm
SESSION_SECRET=$(openssl rand -hex 32)
EOF

# Verify file
cat server/.env  # REMOVE THIS LINE AFTER VIEWING
```

### 4. Database Migration (Staging)
```bash
# Connect to staging database
psql -h staging-db.imperial-suits.cm -U postgres -d imperial_db

# Run migration script
\i DATABASE_MIGRATION.sql

# Verify migration
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'settings' AND column_name = 'admin_password_hash';
```

### 5. Initialize Admin Password (Staging)
```bash
# Start server
npm start &

# In another terminal, initialize password
curl -X POST http://localhost:3000/api/admin/init-password \
  -H "Content-Type: application/json" \
  -d '{"password":"'${STRONG_PASSWORD}'"}'

# Expected response:
# {"success": true}
```

### 6. Staging Tests
```bash
# Test 1: Verify authentication required
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Test"}' 
# Should return: {"error":"unauthorized"}
✅ PASS / ❌ FAIL

# Test 2: Verify authentication works
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer ${STRONG_PASSWORD}" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product","price":45000}'
# Should return product data
✅ PASS / ❌ FAIL

# Test 3: Verify public endpoints still work
curl http://localhost:3000/api/products
# Should return list of products
✅ PASS / ❌ FAIL

# Test 4: Test GET requests work (no auth needed)
curl http://localhost:3000/api/settings
# Should return settings
✅ PASS / ❌ FAIL

# Test 5: Load test
for i in {1..100}; do
  curl -s http://localhost:3000/api/products > /dev/null
  echo "Request $i"
done
# Should complete without errors
✅ PASS / ❌ FAIL
```

### 7. Mobile Testing (Staging)
- [ ] Test admin dashboard on iPhone 12
- [ ] Test admin dashboard on Samsung Galaxy S20
- [ ] Test admin dashboard on iPad
- [ ] Verify all buttons clickable (mobile sizing)
- [ ] Verify forms work on mobile
- [ ] Test WhatsApp link functionality

### 8. Staging Sign-Off
- [ ] All tests passed
- [ ] Security headers verified
- [ ] No console errors in browser
- [ ] Performance acceptable
- [ ] Backup/restore tested
- [ ] Team lead approves

---

## Production Deployment Phase (Deployment Day)

### Timeline: 3 AM - 9 AM (Off-peak hours)

### Step 1: Final Backup (T-0:30)
```bash
# SSH to production database
ssh admin@db.imperial-suits.cm

# Create final backup
pg_dump imperial_db | gzip > /backups/imperial_db_pre_deploy_$(date +%Y%m%d_%H%M%S).sql

# Verify backup size
ls -lh /backups/imperial_db_pre_deploy_*.sql

# Copy to safe location (off-server)
scp /backups/imperial_db_pre_deploy_*.sql backup@backup-server:/secure/backups/
```

**_CONFIRM BACKUP SUCCESSFUL BEFORE PROCEEDING_**

### Step 2: Stop Current Service (T-0:20)
```bash
# SSH to production app server
ssh admin@app.imperial-suits.cm

# Stop current application
pm2 stop imperial-suits
# or
systemctl stop imperial-suits-app

# Verify it's stopped
pm2 list
# Should show "stopped"
```

### Step 3: Deploy New Code (T-0:15)
```bash
cd /opt/imperial-suits

# Update code from git
git pull origin main
# or copy new files
scp -r ./server admin@app.imperial-suits.cm:/opt/imperial-suits/server

# Install dependencies
cd server
npm install --production
npm install bcrypt cors helmet
```

### Step 4: Database Migration (T-0:10)
```bash
# Connect to production database
psql -h db.imperial-suits.cm -U postgres -d imperial_db

# Run migration
\i DATABASE_MIGRATION.sql

# Verify success
\d settings
# Should show admin_password_hash column
```

### Step 5: Verify Admin Password Set (T-0:05)
```bash
# Still in psql
SELECT admin_password_hash FROM settings WHERE id = 1;

# If NULL, need to initialize (should have been done in migration)
-- This will be set by the init endpoint
```

### Step 6: Start New Service (T+0:00)
```bash
# Start application
pm2 start imperial-suits
# or
systemctl start imperial-suits-app

# Verify it's running
pm2 logs imperial-suits
# Should see: "Server running on port 3000"

# Wait 30 seconds for startup
sleep 30
```

### Step 7: Initialize Admin Password (T+0:05)
```bash
# Initialize the admin password that's in .env
curl -X POST https://api.imperial-suits.cm/api/admin/init-password \
  -H "Content-Type: application/json" \
  -d '{"password":"'${PRODUCTION_ADMIN_PASSWORD}'"}'

# Expected: {"success": true}
```

### Step 8: Smoke Tests (T+0:10)
```bash
# Test 1: Homepage loads
curl -s https://imperial-suits.cm | grep -q "Mabief" && echo "✅ PASS" || echo "❌ FAIL"

# Test 2: Products API accessible (public)
curl -s https://api.imperial-suits.cm/api/products | jq '.length' > 0 && echo "✅ PASS" || echo "❌ FAIL"

# Test 3: Admin protected
curl -s -X POST https://api.imperial-suits.cm/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"test"}' | grep -q "unauthorized" && echo "✅ PASS" || echo "❌ FAIL"

# Test 4: Admin with auth works
curl -s -X GET https://api.imperial-suits.cm/api/products \
  -H "Authorization: Bearer ${PRODUCTION_ADMIN_PASSWORD}" | jq '.length' > 0 && echo "✅ PASS" || echo "❌ FAIL"

# Test 5: Database connection OK
curl -s https://api.imperial-suits.cm/api/settings | jq '.store_name' && echo "✅ PASS" || echo "❌ FAIL"
```

### Step 9: User Acceptance Testing (T+0:15)
- [ ] Load https://imperial-suits.cm in browser
- [ ] Admin dashboard loads
- [ ] Admin login works with new password
- [ ] Can add a test product
- [ ] Can edit settings
- [ ] Can view testimonials
- [ ] Can check delivery fees
- [ ] WhatsApp integration works
- [ ] No JavaScript errors in console
- [ ] Mobile view works

### Step 10: Monitor & Alert (T+0:30 onwards)
```bash
# Watch logs in real-time
pm2 monit

# Or continuous log tail
pm2 logs imperial-suits --lines 100 --follow

# Check error rate
curl -s https://api.imperial-suits.cm/api/health

# Monitor database connections
psql -h db.imperial-suits.cm -U postgres -d imperial_db -c \
  "SELECT COUNT(*) FROM pg_stat_activity WHERE datname='imperial_db';"
```

---

## Post-Deployment Phase (First 24 hours)

### Immediate (0-1 hour)
- [ ] Monitor error logs for any issues
- [ ] Check database performance
- [ ] Verify backups are working
- [ ] Confirm email notifications working (if configured)
- [ ] Spot-check 10-15 random admin actions

### Short-term (1-6 hours)
- [ ] Monitor server CPU, memory, disk
- [ ] Check database query performance
- [ ] Verify cron jobs running (if any)
- [ ] Team using system - get feedback

### Daily (Throughout first week)
- [ ] Review error logs daily
- [ ] Check database backup integrity
- [ ] Monitor for security alerts
- [ ] Performance trends
- [ ] User feedback/issues

---

## Rollback Procedures

### Quick Rollback (If Critical Issue - <1 hour)

```bash
# 1. Stop current version
pm2 stop imperial-suits

# 2. Restore previous code (if using git)
git revert HEAD
npm install

# 3. Restart with old code
pm2 start imperial-suits

# 4. Monitor
pm2 logs imperial-suits
```

### Full Rollback (Database + Code)

```bash
# 1. Stop service
pm2 stop imperial-suits

# 2. Restore database backup
psql -h db.imperial-suits.cm -U postgres -d imperial_db \
  < /backups/imperial_db_pre_deploy_20260101_030000.sql

# 3. Revert code
git checkout HEAD~1
npm install

# 4. Restart
pm2 start imperial-suits

# 5. Verify
curl -s https://api.imperial-suits.cm/api/products | jq '.length'
```

### Rollback Checklist
- [ ] Service stopped cleanly
- [ ] Database restored successfully
- [ ] Code reverted
- [ ] Service restarted
- [ ] Smoke tests passed
- [ ] Users notified
- [ ] Incident documented

---

## Success Criteria

### Must Have (100% Required)
- ✅ All smoke tests pass
- ✅ No critical errors in logs
- ✅ Authentication is working
- ✅ Database backups functional
- ✅ HTTPS/SSL working
- ✅ Admin dashboard accessible

### Should Have (Required for complete success)
- ✅ Mobile dashboard works
- ✅ All API endpoints responding
- ✅ Performance metrics acceptable
- ✅ Security headers present
- ✅ No JavaScript console errors

### Nice to Have
- ✅ Automated monitoring alerts configured
- ✅ Performance monitoring dashboards
- ✅ Audit logs recording actions
- ✅ Daily backup automation confirmed

---

## Key Contacts & Escalation

| Role | Contact | Backup | Notes |
|------|---------|--------|-------|
| DevOps Lead | [Name] | [Number] | Handles server issues |
| Database Admin | [Name] | [Number] | Handles database issues |
| App Developer | [Name] | [Number] | Handles code issues |
| Security Lead | [Name] | [Number] | Security concerns |
| Manager | [Name] | [Number] | Final approvals |

---

## Post-Deployment Monitoring

### Daily Checks (First Week)
- [ ] Review error logs
- [ ] Check backup completion
- [ ] Monitor database size
- [ ] Check API response times
- [ ] User reported issues

### Weekly Checks  
- [ ] Security log review
- [ ] Performance trends
- [ ] Database optimization
- [ ] Backup restoration test
- [ ] Dependency updates available?

### Monthly Checks
- [ ] Full security audit
- [ ] Disaster recovery test
- [ ] Database maintenance
- [ ] Performance optimization
- [ ] Documentation review

---

## Deployment Certificate

**By signing below, I confirm:**

1. Pre-deployment checklist completed
2. Staging tests passed
3. Database backup verified
4. Rollback procedure tested
5. All team members informed
6. Monitoring configured
7. Incident response plan ready

```
Date: _______________
Deployed By: _______________
Approved By: _______________
QA Signed Off: _______________
```

---

## Documentation References

📄 **Related Documents:**
- [SECURITY_IMPLEMENTATION_GUIDE.md](SECURITY_IMPLEMENTATION_GUIDE.md)
- [STATUS_REPORT_AND_IMPLEMENTATION_PLAN.md](STATUS_REPORT_AND_IMPLEMENTATION_PLAN.md)
- [DATABASE_MIGRATION.sql](DATABASE_MIGRATION.sql)
- [MOBILE_RESPONSIVE_REFACTOR_SUMMARY.md](MOBILE_RESPONSIVE_REFACTOR_SUMMARY.md)

---

## Common Issues & Solutions

### Issue: "Connection refused" on database
```bash
# Check database is running
pg_isready -h db.imperial-suits.cm

# Check credentials
psql -h db.imperial-suits.cm -U postgres -d imperial_db

# Restart database
systemctl restart postgresql
```

### Issue: "Module not found: bcrypt"
```bash
cd server
npm install bcrypt --save
npm ls bcrypt  # Verify installed
```

### Issue: "Cannot find module: pg"
```bash
cd server
npm install
npm ls pg
```

### Issue: Admin dashboard shows 401 errors
```bash
# Check authentication middleware
grep -n "adminAuthMiddleware" server/index.js

# Verify database has password hash
psql -c "SELECT admin_password_hash FROM settings WHERE id=1;" -d imperial_db
```

### Issue: CORS errors on frontend
```bash
# Check CORS headers set
curl -I https://api.imperial-suits.cm/api/products | grep -i access-control

# Verify origin in .env
grep CORS_ORIGIN server/.env
```

---

## Final Notes

- **Keep this checklist for future deployments**
- **Update with lessons learned** after deployment
- **Automate manual steps** where possible
- **Document any deviations** from this plan
- **Schedule post-mortem** if any issues occurred

---

**Document Version:** 1.0  
**Last Updated:** 2026  
**Status:** ✅ Ready for Use
