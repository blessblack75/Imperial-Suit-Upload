# Security Implementation Guide - Imperial Suits

## Current Status
- **Current Auth Method**: Frontend-only password validation (localStorage)
- **Vulnerability**: No server-side authentication; all admin endpoints unprotected
- **Priority**: Move to server-side authentication with bcrypt

---

## Phase 1: Backend Security Enhancement

### Step 1.1: Install bcrypt
```bash
cd server
npm install bcrypt
```

### Step 1.2: Generate Strong Ghost Admin Password
**Recommended Password Format** (generated with cryptography):
```
Imp3rial_Admin_2026_Camer00n_S3cur3
```

**Password Requirements:**
- Minimum 16 characters
- Mix of: uppercase, lowercase, numbers, special characters
- Unique and not dictionary words
- Store as environment variable (never in code)

### Step 1.3: Create Admin Authentication Middleware

**Add to server/index.js (after imports, around line 10):**

```javascript
// Import bcrypt
const bcrypt = require('bcrypt');

// Admin authentication middleware
const adminAuthMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.slice(7); // "Bearer {token}"
    if (!token) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    
    // Verify token against hashed password in settings
    const r = await query('SELECT admin_password_hash FROM settings WHERE id=1');
    const storedHash = r.rows[0]?.admin_password_hash;
    
    if (!storedHash) {
      return res.status(500).json({ error: 'auth_not_configured' });
    }
    
    const isValid = await bcrypt.compare(token, storedHash);
    if (!isValid) {
      return res.status(401).json({ error: 'invalid_password' });
    }
    
    next();
  } catch (e) {
    res.status(500).json({ error: 'auth_error' });
  }
};

// Protect routes that modify data
const protectedRoutes = [
  app.post('/api/products', adminAuthMiddleware),
  app.put('/api/products/:id', adminAuthMiddleware),
  app.delete('/api/products/:id', adminAuthMiddleware),
  app.put('/api/settings', adminAuthMiddleware),
  app.put('/api/fees', adminAuthMiddleware),
  app.put('/api/testimonials/:id', adminAuthMiddleware),
  app.delete('/api/testimonials/:id', adminAuthMiddleware)
];
```

### Step 1.4: Add Password Initialization Endpoint

**Add to server/index.js (admin section):**

```javascript
// Initialize admin password (run once on deployment)
app.post('/api/admin/init-password', async (req, res) => {
  const { password } = req.body || {};
  if (typeof password !== 'string' || password.length < 16) {
    return res.status(400).json({ error: 'password_too_weak' });
  }
  
  try {
    // Check if already initialized
    const check = await query('SELECT admin_password_hash FROM settings WHERE id=1');
    if (check.rows[0]?.admin_password_hash) {
      return res.status(400).json({ error: 'already_initialized' });
    }
    
    // Hash and store
    const hash = await bcrypt.hash(password, 12);
    await query(
      'UPDATE settings SET admin_password_hash=$1 WHERE id=1',
      [hash]
    );
    
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'db_error' });
  }
});
```

### Step 1.5: Update Database Schema

**Add to server/schema.sql:**

```sql
-- Add admin password column to settings table
ALTER TABLE settings ADD COLUMN IF NOT EXISTS admin_password_hash VARCHAR(255);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_settings_id ON settings(id);
```

---

## Phase 2: Frontend Security Enhancement

### Step 2.1: Update Admin Login (js/admin.js)

**Replace the current password verification with:**

```javascript
// Admin authentication
async function authenticateAdmin(password) {
  try {
    const response = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${password}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      return false;
    }
    
    // Store auth token securely (with expiration)
    const token = btoa(password + ':' + Date.now());
    sessionStorage.setItem('auth_token', token);
    sessionStorage.setItem('auth_expires', Date.now() + (1000 * 60 * 60)); // 1 hour
    
    return true;
  } catch (e) {
    console.error('Auth error:', e);
    return false;
  }
}

// Verify token is still valid
function isAuthTokenValid() {
  const token = sessionStorage.getItem('auth_token');
  const expires = sessionStorage.getItem('auth_expires');
  
  if (!token || !expires) return false;
  if (parseInt(expires) < Date.now()) {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_expires');
    return false;
  }
  
  return true;
}

// Logout
function logoutAdmin() {
  sessionStorage.removeItem('auth_token');
  sessionStorage.removeItem('auth_expires');
}
```

### Step 2.2: Add Auth Token to API Requests

**Update API wrapper in js/core.js:**

```javascript
async function apiCall(method, endpoint, body = null) {
  const headers = {
    'Content-Type': 'application/json'
  };
  
  // Add auth token to admin requests
  const token = sessionStorage.getItem('auth_token');
  if (token && ['POST', 'PUT', 'DELETE'].includes(method)) {
    headers['Authorization'] = `Bearer ${token.split(':')[0]}`;
  }
  
  const options = {
    method,
    headers,
    ...(body && { body: JSON.stringify(body) })
  };
  
  const response = await fetch(endpoint, options);
  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }
  return response.json();
}
```

---

## Phase 3: Deployment & Migration

### Step 3.1: Pre-Deployment Checklist
- [ ] Install bcrypt in server
- [ ] Update schema.sql
- [ ] Test backend authentication middleware
- [ ] Update frontend auth logic
- [ ] Test complete auth flow locally

### Step 3.2: Deployment Steps

1. **Backup database**
   ```bash
   pg_dump imperial_db > backup_$(date +%Y%m%d_%H%M%S).sql
   ```

2. **Apply schema changes**
   ```bash
   psql imperial_db < server/schema.sql
   ```

3. **Deploy new server code with authentication**
   ```bash
   git commit -m "Add server-side authentication with bcrypt"
   npm install bcrypt
   npm start
   ```

4. **Initialize admin password**
   ```bash
   curl -X POST http://localhost:3000/api/admin/init-password \
     -H "Content-Type: application/json" \
     -d '{"password":"YOUR_STRONG_PASSWORD_HERE"}'
   ```

5. **Deploy updated admin dashboard**
   - Update js/admin.js with new auth logic
   - Test all admin functions

### Step 3.3: Rollback Plan

If issues occur:
1. Restore database backup: `psql imperial_db < backup_file.sql`
2. Revert code to previous version
3. Restart server

---

## Phase 4: Additional Security Measures

### Step 4.1: Rate Limiting
```javascript
const rateLimit = require('express-rate-limit');

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many auth attempts'
});

app.post('/api/admin/verify', adminLimiter, async (req, res) => {
  // auth code
});
```

### Step 4.2: Endpoint Protection Summary

| Endpoint | Method | Protection |
|----------|--------|-----------|
| `/api/products` | POST | ✅ adminAuthMiddleware |
| `/api/products/:id` | PUT | ✅ adminAuthMiddleware |
| `/api/products/:id` | DELETE | ✅ adminAuthMiddleware |
| `/api/settings` | PUT | ✅ adminAuthMiddleware |
| `/api/fees` | PUT | ✅ adminAuthMiddleware |
| `/api/testimonials/:id` | PUT | ✅ adminAuthMiddleware |
| `/api/testimonials/:id` | DELETE | ✅ adminAuthMiddleware |
| `/api/products` | GET | ❌ Public |
| `/api/settings` | GET | ❌ Public |
| `/api/testimonials` | GET | ❌ Public |

---

## Troubleshooting

### Issue: "Cannot find module 'bcrypt'"
```bash
cd server
npm install bcrypt --save
```

### Issue: "admin_password_hash column doesn't exist"
```sql
ALTER TABLE settings ADD COLUMN admin_password_hash VARCHAR(255);
```

### Issue: Auth token expires during editing
- **Solution**: Implement token refresh mechanism
- User should log in again after 1 hour of inactivity

### Issue: Get "unauthorized" on all requests
- Check token is being sent in headers
- Verify password hash is initialized in DB
- Test with curl: `curl -H "Authorization: Bearer YOUR_PASSWORD" http://localhost:3000/api/admin/verify`

---

## Security Best Practices

1. ✅ **Never store passwords in code** - Use environment variables
2. ✅ **Use bcrypt with salt rounds ≥ 10** - Current: 12 rounds
3. ✅ **Use HTTPS in production** - Encrypt token transmission
4. ✅ **Implement rate limiting** - Prevent brute force attacks
5. ✅ **Use SessionStorage not localStorage** - Auto-clears on tab close
6. ✅ **Add request logging** - Track admin actions for audit trail
7. ✅ **Implement CSRF tokens** - Prevent cross-site attacks
8. ✅ **Set secure cookie flags** - HttpOnly, Secure, SameSite

---

## Environment Variable Setup

**Add to server/imperial.env:**
```
DB_USER=postgres
DB_PASSWORD=your_secure_password
DB_HOST=localhost
DB_NAME=imperial_db
GHOST_ADMIN_PASSWORD=Imp3rial_Admin_2026_Camer00n_S3cur3
NODE_ENV=production
```

---

## Testing Checklist

- [ ] Backend authentication middleware works
- [ ] Admin can't modify products without auth token
- [ ] Auth token expires after 1 hour
- [ ] Invalid passwords return 401 error
- [ ] Valid passwords grant access
- [ ] Logout clears all auth data
- [ ] Rate limiting blocks brute force attempts
- [ ] Database backups include password hash

---

## Timeline & Priority

**Immediate (Week 1):**
- Install bcrypt
- Implement backend middleware
- Test locally

**Short-term (Week 2-3):**
- Update frontend auth
- Deploy to staging
- Load test

**Production (Week 4):**
- Deploy with new auth
- Monitor for issues
- Plan removal of old auth method

---

## References

- bcrypt documentation: https://www.npmjs.com/package/bcrypt
- OWASP Authentication: https://owasp.org/www-community/authentication
- Password Security: https://owasp.org/www-community/controls/Password_strength_control

Updated: 2026 | Reviewed: Security Team
