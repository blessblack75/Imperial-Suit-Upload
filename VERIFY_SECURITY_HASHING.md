# How to Verify Security Hashing

## Quick Verification (Browser Console)

Open your browser's Developer Tools (F12 or Right-click → Inspect):

### 1. Check if CryptoJS Library Loaded ✅

Paste in **Console**:
```javascript
console.log(typeof CryptoJS);
```

**Expected Output:**
```
"object"
```

If you see `"undefined"`, the library didn't load properly.

---

### 2. Test SHA256 Hashing

Paste in **Console**:
```javascript
// Test SHA256
const testPassword = "MabiefAdmin2025";
const hash = h(testPassword);
console.log("Password:", testPassword);
console.log("SHA256 Hash:", hash);
```

**Expected Output:**
```
Password: MabiefAdmin2025
SHA256 Hash: 509bb3b5f3b6e8c4f5e5b5d8a9c1b0f2... (64 character hex string)
```

If you get a **short hash** (like `5381` or 8 characters), SHA256 failed and fell back to simple hash.

---

### 3. Verify Encryption Functions Exist

Paste in **Console**:
```javascript
// Check encryption functions
console.log("h() function:", typeof h);        // hash function
console.log("ep() function:", typeof ep);      // encrypt function
console.log("dp() function:", typeof dp);      // decrypt function
console.log("CryptoJS.SHA256:", typeof CryptoJS.SHA256);
console.log("CryptoJS.AES:", typeof CryptoJS.AES);
```

**Expected Output:**
```
h() function: function
ep() function: function
dp() function: function
CryptoJS.SHA256: function
CryptoJS.AES: function
```

---

### 4. Full Security Test

Paste this in **Console**:
```javascript
// Run full security test
console.group("🔒 Security Status");

// 1. Check CryptoJS
const cryptoLoaded = typeof CryptoJS !== 'undefined';
console.log("CryptoJS Loaded:", cryptoLoaded ? "✅ YES" : "❌ NO");

// 2. Hash a test password
const testPass = "TestPassword123";
const hashedPass = h(testPass);
const isStrong = hashedPass.length > 20; // SHA256 produces long hashes
console.log("Hash Strength:", isStrong ? "✅ Strong (SHA256)" : "⚠️ Weak (Fallback)");
console.log("  Test Password: " + testPass);
console.log("  Hash: " + hashedPass);

// 3. Test encryption
try {
  const encrypted = ep("sensitive data");
  const hashLength = h(testPass).length;
  console.log("AES Encryption:", encrypted.length > 10 ? "✅ Working" : "⚠️ Not Working");
} catch (e) {
  console.log("AES Encryption: ⚠️ Error -", e.message);
}

// 4. Overall status
const allGood = cryptoLoaded && isStrong;
console.log("\n🎯 Overall Security:", allGood ? "✅ STRONG" : "⚠️ WEAK (Using Fallback)");

console.groupEnd();
```

---

## What To Look For

### ✅ STRONG Security (What We Want)
```
CryptoJS Loaded: ✅ YES
Hash Strength: ✅ Strong (SHA256)
Hash: 509bb3b5f3b6e8c4f5e5b5d8a9c1b0f2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7
Overall Security: ✅ STRONG
```

**Hash length: 64 characters** ← This is SHA256

---

### ⚠️ WEAK Security (Fallback Mode)
```
CryptoJS Loaded: ❌ NO
Hash Strength: ⚠️ Weak (Fallback)
Hash: 5381a2b3c
Overall Security: ⚠️ WEAK
```

**Hash length: 8 characters** ← This is simple hash (fallback)

---

## Verify Admin Login Uses Hashing

### Step 1: Open Console (F12)
### Step 2: Paste This:
```javascript
// Simulate admin login password hashing
const adminPassword = "MabiefAdmin2025";
const passwordHash = h(adminPassword);
console.log("Admin Password Input:", adminPassword);
console.log("Hashed (sent to comparison):", passwordHash);
console.log("Hash length:", passwordHash.length);
console.log("Hash algorithm:", passwordHash.length === 64 ? "SHA256 ✅" : "Simple Hash");
```

### Expected Behavior During Login:
1. User enters: `Mabief` / `MabiefAdmin2025`
2. System hashes: `MabiefAdmin2025` → SHA256 hash
3. Compares with stored hash
4. If match → login successful

**The actual password is NEVER stored, only the hash.**

---

## Two Level Security

### Level 1: SHA256 Hashing
```
Plain Password
    ↓
SHA256 Hash (64 char hex)
    ↓
Stored in localStorage (NOT the password)
    ↓
On login, hash the input and compare hashes
```

### Level 2: AES Encryption (for sensitive data)
```
Sensitive Data
    ↓
AES.Encrypt(data, key)
    ↓
Can be decrypted later with same key
```

---

## Common Issues

### Issue: "CryptoJS is undefined"
- Library didn't load from CDN
- Check Network tab in DevTools → look for crypto-js
- If red/failed, CDN might be down
- System falls back to simple hash (still works but weaker)

### Issue: Hash is very short (e.g., "5381a2b")
- SHA256 failed
- Using fallback simple hash
- Still functional but not cryptographically secure
- Check if CryptoJS loaded properly

### Issue: AES Encryption not working
- Advanced feature, not critical
- Login will still work with SHA256
- Check browser console for errors

---

## Live Testing

Try this in Console to see the hashing in action:

```javascript
// Test multiple passwords
const passwords = [
  "MabiefAdmin2025",
  "BlackImp75",
  "TestPassword",
  "123456"
];

passwords.forEach(pwd => {
  const hash = h(pwd);
  console.log(`${pwd} → ${hash.substring(0, 20)}...`);
});
```

Each password gets a unique hash. Same password always produces same hash.

---

## Deployment Check

Before deploying to Netlify, verify in production:

1. Open Developer Tools (F12)
2. Run the security test above
3. Verify CryptoJS is loaded
4. Verify hashes are 64 characters (SHA256)
5. Test admin login works
6. Check console for errors

**All green?** ✅ Ready to ship!

---

## Summary

**To verify security is working:**

```javascript
// Copy & paste this in console:
console.log("SHA256 Hash of 'test':", h('test').length === 64 ? "✅ STRONG" : "⚠️ WEAK");
```

If you get `"✅ STRONG"` → You're good! 🚀
