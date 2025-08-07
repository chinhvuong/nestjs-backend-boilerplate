# Authentication Mechanism Guide

## 🎯 **Overview**

This guide explains the **authentication mechanism** - how the system verifies user identity, manages sessions, and secures API access. Understanding these concepts is crucial for building secure applications and troubleshooting authentication issues.

## 🏗️ **Authentication Architecture**

The system uses a **dual-token authentication mechanism**:

### **Token Types**
- **Access Token**: Short-lived (5 minutes) for API access
- **Refresh Token**: Long-lived (7 days) for token renewal

### **Security Layers**
- **Session Management**: Tracks active sessions with device information
- **Redis Cache**: Invalidates tokens when user data changes
- **Role-Based Access**: Controls what users can access
- **Device Tracking**: Monitors login patterns for security

## 🔄 **How Authentication Works**

### **1. User Authentication Process**

```mermaid
graph TD
    A[User enters credentials] --> B[Find user by email]
    B --> C{User exists?}
    C -->|No| D[Return user not found error]
    C -->|Yes| E[Compare password with bcrypt]
    E --> F{Password valid?}
    F -->|No| G[Return invalid credentials error]
    F -->|Yes| H[Create new session with device info]
    H --> I[Generate access token with user data]
    H --> J[Generate refresh token with session ID]
    I --> K[Hash refresh token with bcrypt]
    J --> K
    K --> L[Save session with refresh token hash]
    L --> M[Return tokens and user profile]
    D --> N[Authentication failed]
    G --> N
    M --> O[Login successful]
```

### **2. Token Validation Process**

```mermaid
graph TD
    A[Client sends request with token] --> B[Extract Bearer token from header]
    B --> C[Verify JWT signature with secret]
    C --> D{Signature valid?}
    D -->|No| E[Return 401 Unauthorized]
    D -->|Yes| F[Check token expiration]
    F --> G{Token expired?}
    G -->|Yes| E
    G -->|No| H[Extract user ID from payload]
    H --> I[Check Redis cache for invalidation]
    I --> J{Token invalidated?}
    J -->|Yes| E
    J -->|No| K[Use JWT payload as req.user]
    K --> L[Allow request with user data]
```

### **3. Token Refresh Process**

```mermaid
graph TD
    A[Access token expires] --> B[Client sends refresh token]
    B --> C[Verify refresh token signature]
    C --> D{Signature valid?}
    D -->|No| E[Return 401 Unauthorized]
    D -->|Yes| F[Extract user ID and session ID]
    F --> G[Find user by ID]
    G --> H{User exists?}
    H -->|No| E
    H -->|Yes| I[Find session by ID]
    I --> J{Session exists?}
    J -->|No| E
    J -->|Yes| K[Compare refresh token with stored hash]
    K --> L{Hash matches?}
    L -->|No| M[REPLAY DETECTED!]
    M --> N[Delete ALL user sessions]
    N --> O[Force re-login]
    L -->|Yes| P[Generate new access & refresh tokens]
    P --> Q[Update session with new refresh token hash]
    Q --> R[Clear Redis invalidation cache]
    R --> S[Return new tokens]
```

## 🔐 **Core Authentication Concepts**

### **1. JWT (JSON Web Tokens)**

JWT tokens are the foundation of the authentication mechanism:

#### **Token Structure**
```typescript
// Access Token Payload
{
  "id": "user-123",
  "email": "user@example.com", 
  "name": "John Doe",
  "role": "USER",
  "iat": 1640995200,  // Issued at
  "exp": 1640995500   // Expires at (5 minutes later)
}

// Refresh Token Payload  
{
  "id": "user-123",
  "sessionId": "session-456",
  "iat": 1640995200,
  "exp": 1641600000   // 7 days later
}
```

#### **Why Dual Tokens?**
- **Access Token**: Short-lived for security (5 minutes)
- **Refresh Token**: Long-lived for convenience (7 days)
- **Separation of Concerns**: Different security requirements

#### **Performance Optimization: Direct JWT Payload**
```typescript
// Instead of database query on every request
// The system uses JWT payload directly as req.user
interface JwtPayload {
  id: string;
  email: string;
  name: string;
  role: USER_ROLE;
  avatar?: string;
}

// Benefits:
// ✅ No database query on every API request
// ✅ Faster response times
// ✅ Reduced database load
// ✅ Stateless authentication
```

### **2. Session Management**

Sessions track user login state and provide security controls:

#### **Session Purpose**
- **Track Active Logins**: Know which devices are logged in
- **Device Information**: Store user agent, IP, device fingerprint
- **Token Validation**: Verify refresh tokens against stored hashes
- **Security Monitoring**: Detect suspicious login patterns

#### **Session Lifecycle**
```typescript
// Session Creation (Login)
{
  userId: "user-123",
  refreshTokenHash: "hashed-refresh-token",
  isActive: true,
  lastActive: "2024-01-01T10:00:00Z",
  deviceInfo: {
    userAgent: "Mozilla/5.0...",
    ip: "192.168.1.100",
    deviceId: "device-abc123",
    fingerprint: "browser-fingerprint"
  }
}

// Session Invalidation (Logout/Security Event)
{
  isActive: false,
  lastActive: "2024-01-01T10:30:00Z"
}
```

### **3. Token Invalidation Mechanism**

The system uses Redis cache for immediate token invalidation:

#### **Why Redis Cache?**
- **Immediate Effect**: No waiting for token expiration
- **Lightweight**: Fast key-value lookups
- **Automatic Cleanup**: Keys expire with token lifetime

#### **Invalidation Scenarios**
```typescript
// When user changes password
redis.set(`access-token-payload-expired:${userId}`, 'true', 'EX', 300);

// When user role changes  
redis.set(`access-token-payload-expired:${userId}`, 'true', 'EX', 300);

// When user is deleted
redis.set(`access-token-payload-expired:${userId}`, 'true', 'EX', 300);
```

#### **Validation Process**
```typescript
// During token validation
const isExpired = await redis.get(`access-token-payload-expired:${userId}`);
if (isExpired) {
  throw new UnauthorizedException('Token invalidated');
}
```

### **4. Refresh Token Security: One-Time Use**

#### **Critical Security Feature**
Refresh tokens are **single-use only** to prevent token theft:

```typescript
// Refresh token validation process
async refresh(refreshTokenDto: RefreshTokenBodyDto) {
  // 1. Verify refresh token signature
  const decoded = this.jwtService.verify<RefreshTokenPayload>(refreshTokenDto.refreshToken);
  
  // 2. Find session by ID
  const session = await this.sessionRepository.findOne({ where: { id: decoded.sessionId }});
  
  // 3. Validate refresh token hash
  const isValidHash = await bcrypt.compare(refreshTokenDto.refreshToken, session.refreshTokenHash);
  
  if (!isValidHash) {
    // 🔒 SECURITY ALERT: Refresh token replay detected!
    // Delete ALL user sessions and force re-login
    await this.sessionRepository.deactivateAllUserSessions(user.id);
    throw AuthErrors.invalidCredentials();
  }
  
  // 4. Generate new tokens
  const result = await this.generateTokens(user, session);
  
  // 5. Update session with NEW refresh token hash
  session.refreshTokenHash = await bcrypt.hash(result.refreshToken, 10);
  await this.sessionRepository.save(session);
}
```

#### **Security Benefits**
- **Prevents Token Replay**: Each refresh token can only be used once
- **Detects Token Theft**: If same token is used twice, it's likely stolen
- **Automatic Session Cleanup**: Compromised sessions are immediately invalidated
- **Force Re-authentication**: Users must re-login after security breach

### **5. Password Security**

The system uses industry-standard password security:

#### **bcrypt Hashing**
```typescript
// Password Hashing (Registration/Password Change)
const hashedPassword = await bcrypt.hash(password, 10);
// Salt rounds: 10 (good balance of security vs performance)

// Password Verification (Login)
const isValid = await bcrypt.compare(password, hashedPassword);
```

#### **Security Features**
- **Salt**: Each password gets a unique random salt
- **Cost Factor**: 10 rounds of hashing (configurable)
- **Timing Attack Protection**: Constant-time comparison
- **No Plain Text Storage**: Passwords never stored in plain text

### **6. Role-Based Access Control (RBAC)**

The system implements role-based permissions:

#### **User Roles**
```typescript
enum USER_ROLE {
  ADMIN = 'ADMIN',    // Full system access
  USER = 'USER',      // Standard user access
  MODERATOR = 'MODERATOR'  // Limited admin access
}
```

#### **Permission Checking**
```typescript
// Route Protection
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(USER_ROLE.ADMIN)
async adminOnlyEndpoint() { }

// Conditional Logic
if (user.role === USER_ROLE.ADMIN) {
  // Admin-specific logic
}
```

#### **Security Benefits**
- **Principle of Least Privilege**: Users get minimum required access
- **Granular Control**: Different roles for different access levels
- **Audit Trail**: Track who accessed what resources

## 🛡️ **Security Mechanisms**

### **1. Performance Optimization: Stateless Authentication**

#### **Direct JWT Payload Usage**
```typescript
// Traditional approach (database query on every request)
async validateToken(token: string) {
  const decoded = jwt.verify(token, secret);
  const user = await userRepository.findById(decoded.id); // ❌ Database query
  return user;
}

// Our approach (no database query)
async validateToken(token: string) {
  const decoded = jwt.verify(token, secret);
  return decoded; // ✅ Direct JWT payload
}
```

#### **Benefits**
- **🚀 Faster Response Times**: No database queries on API requests
- **📉 Reduced Database Load**: Less stress on database
- **⚡ Better Scalability**: Stateless authentication
- **💰 Cost Effective**: Fewer database operations

### **2. Token Security**

#### **Access Token Security**
- **Short Lifespan**: 5 minutes prevents long-term exposure
- **Stateless**: No server-side storage required
- **Signed**: Cryptographically signed to prevent tampering
- **Immediate Invalidation**: Redis cache for instant revocation

#### **Refresh Token Security**
- **Long Lifespan**: 7 days for user convenience
- **Session-Bound**: Tied to specific login session
- **Hash Storage**: Stored as bcrypt hash, not plain text
- **Device Tracking**: Linked to specific device information
- **🔒 One-Time Use**: Each refresh token can only be used once

### **3. Attack Prevention**

#### **Common Attacks Mitigated**
- **Token Theft**: Short-lived access tokens limit exposure
- **Replay Attacks**: Timestamp validation prevents reuse
- **Refresh Token Replay**: One-time use prevents token reuse
- **Man-in-the-Middle**: HTTPS + signed tokens
- **Brute Force**: Rate limiting + bcrypt slow hashing
- **Session Hijacking**: Device fingerprinting + IP tracking

#### **Security Headers**
```typescript
// Recommended security headers
{
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block'
}
```

## 🔄 **Authentication Lifecycle**

### **1. User Registration**
```mermaid
graph LR
    A[User submits registration] --> B[Validate email uniqueness]
    B --> C[Hash password with bcrypt]
    C --> D[Create user account]
    D --> E[Set default role: USER]
    E --> F[Clear any existing invalid tokens]
```

### **2. User Login**
```mermaid
graph LR
    A[User submits credentials] --> B[Find user by email]
    B --> C[Compare password with bcrypt]
    C --> D[Create new session]
    D --> E[Generate access & refresh tokens]
    E --> F[Store refresh token hash]
    F --> G[Return tokens to client]
```

### **3. API Access**
```mermaid
graph LR
    A[Client sends request] --> B[Extract Bearer token]
    B --> C[Verify JWT signature]
    C --> D[Check token expiration]
    D --> E[Check Redis invalidation]
    E --> F[Extract user data]
    F --> G[Allow/deny request]
```

### **4. Token Refresh**
```mermaid
graph LR
    A[Access token expires] --> B[Client sends refresh token]
    B --> C[Verify refresh token]
    C --> D[Find session by ID]
    D --> E[Validate session hash]
    E --> F[Generate new tokens]
    F --> G[Update session]
    G --> H[Clear invalidation cache]
```

## ⚙️ **Configuration & Tuning**

### **Token Lifetimes**
```env
# Access Token: 5 minutes (300 seconds)
ACCESS_TOKEN_EXPIRATION_TIME_IN_SECONDS=300

# Refresh Token: 7 days (604800 seconds)  
REFRESH_TOKEN_EXPIRATION_TIME_IN_SECONDS=604800
```

### **Security Tuning**
```env
# bcrypt salt rounds (higher = more secure, slower)
BCRYPT_SALT_ROUNDS=10

# Rate limiting for auth endpoints
AUTH_RATE_LIMIT=5  # requests per minute
```

### **Why These Values?**
- **5-minute access tokens**: Balance between security and user experience
- **7-day refresh tokens**: Convenient for users, secure with session binding
- **10 bcrypt rounds**: Industry standard, good security/performance balance

## 🚨 **Common Authentication Scenarios**

### **1. Token Expiration**
```mermaid
graph LR
    A[Access token expires] --> B[Client gets 401 error]
    B --> C[Client sends refresh token]
    C --> D[Server validates refresh token]
    D --> E[Server issues new tokens]
    E --> F[Client continues with new access token]
```

### **2. Invalid Token**
```mermaid
graph LR
    A[Client sends invalid token] --> B[Server validates JWT]
    B --> C[Token fails validation]
    C --> D[Server returns 401 Unauthorized]
    D --> E[Client must re-authenticate]
```

### **3. Token Invalidation**
```mermaid
graph LR
    A[User changes password] --> B[Server sets Redis flag]
    B --> C[Client makes API request]
    C --> D[Server checks Redis cache]
    D --> E[Token marked as invalid]
    E --> F[Server returns 401 Unauthorized]
```

### **4. Refresh Token Replay Detection**
```mermaid
graph LR
    A[Refresh token used] --> B[Validate token hash]
    B --> C{Hash matches?}
    C -->|Yes| D[Generate new tokens]
    C -->|No| E[REPLAY DETECTED!]
    E --> F[Delete ALL user sessions]
    F --> G[Force user to re-login]
    D --> H[Update session with new hash]
```

### **5. Session Compromise**
```mermaid
graph LR
    A[Suspicious activity detected] --> B[Server invalidates all sessions]
    B --> C[All refresh tokens become invalid]
    C --> D[Users must re-login]
    D --> E[New sessions created]
```

## 🔍 **Troubleshooting Authentication Issues**

### **Common Problems & Solutions**

#### **1. "Token Expired" Errors**
- **Cause**: Access token has expired (5 minutes)
- **Solution**: Use refresh token to get new access token
- **Prevention**: Implement automatic token refresh

#### **2. "Invalid Token" Errors**
- **Cause**: Token signature invalid or tampered
- **Solution**: User must re-login
- **Prevention**: Secure token storage, HTTPS only

#### **3. "Token Invalidated" Errors**
- **Cause**: User changed password or role
- **Solution**: User must re-login
- **Prevention**: Inform users about token invalidation

#### **4. "Session Not Found" Errors**
- **Cause**: Refresh token doesn't match stored session
- **Solution**: User must re-login
- **Prevention**: Secure session management

#### **5. "Refresh Token Replay Detected" Errors**
- **Cause**: Same refresh token used multiple times (potential theft)
- **Solution**: All sessions deleted, user must re-login
- **Prevention**: One-time use refresh tokens, secure token storage

### **Debugging Steps**
1. **Check token expiration**: Verify `exp` claim in JWT
2. **Verify token signature**: Ensure secret keys match
3. **Check Redis cache**: Look for invalidation flags
4. **Validate session**: Confirm session exists and is active
5. **Check device info**: Verify device fingerprint matches
6. **Check refresh token hash**: Verify token hasn't been used before
7. **Monitor session logs**: Look for replay detection events

## 🎯 **Best Practices for Authentication**

### **1. Client-Side Token Management**
- **Store access tokens in memory** (not localStorage)
- **Use httpOnly cookies** for refresh tokens
- **Implement automatic token refresh** before expiration
- **Handle 401 errors gracefully** with re-authentication

### **2. Security Considerations**
- **Always use HTTPS** in production
- **Implement rate limiting** on auth endpoints
- **Log authentication events** for monitoring
- **Use secure session management**

### **3. User Experience**
- **Provide clear error messages** for auth failures
- **Implement progressive enhancement** for token refresh
- **Consider offline scenarios** and token caching
- **Offer "Remember Me" functionality** with longer refresh tokens

### **4. Monitoring & Alerting**
- **Track failed login attempts** for security monitoring
- **Monitor token refresh patterns** for anomalies
- **Alert on suspicious activity** (multiple failed logins, unusual locations)
- **Log session creation/deletion** for audit trails

## 📚 **Further Reading**

### **Related Documentation**
- **[Module Structure Guide](MODULE_STRUCTURE_GUIDE.md)** - Understanding module organization
- **[Development Guide](DEVELOPMENT.md)** - Setting up and working with the codebase
- **[Convention Guide](CONVENTION.md)** - Coding standards and patterns

### **External Resources**
- **[JWT.io](https://jwt.io/)** - JWT token debugger and documentation
- **[OWASP Authentication](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/04-Authentication_Testing/)** - Security testing guidelines
- **[bcrypt](https://en.wikipedia.org/wiki/Bcrypt)** - Password hashing algorithm details

## 🔒 **Advanced Security Mechanisms (Optional)**

For applications requiring **maximum security**, consider implementing these additional mechanisms:

### **1. Device Fingerprinting**

#### **Enhanced Device Tracking**
```typescript
interface DeviceFingerprint {
  userAgent: string;
  screenResolution: string;
  timezone: string;
  language: string;
  platform: string;
  hardwareConcurrency: number;
  deviceMemory: number;
  canvasFingerprint: string;
  webglFingerprint: string;
  audioFingerprint: string;
}
```

#### **Implementation Benefits**
- **Unique Device Identification**: Each device gets a unique fingerprint
- **Suspicious Activity Detection**: Detect logins from unknown devices
- **Session Validation**: Verify device matches original login
- **Geolocation Tracking**: Monitor login locations

### **2. New Device Detection**

#### **Automatic Detection System**
```typescript
// During login process
async detectNewDevice(userId: string, deviceFingerprint: DeviceFingerprint) {
  const existingDevices = await this.sessionRepository.findUserDevices(userId);
  const isNewDevice = !existingDevices.some(device => 
    this.compareFingerprints(device.fingerprint, deviceFingerprint)
  );
  
  if (isNewDevice) {
    // Send email/SMS notification
    await this.notificationService.sendNewDeviceAlert(userId, deviceFingerprint);
    
    // Require additional verification
    return { requiresVerification: true, verificationType: 'email' };
  }
  
  return { requiresVerification: false };
}
```

#### **Security Features**
- **Email/SMS Alerts**: Notify user of new device login
- **Additional Verification**: Require 2FA for new devices
- **Device Approval**: Allow users to approve/deny new devices
- **Suspicious Location Detection**: Alert on unusual login locations

### **3. Device Limit Management**

#### **Configurable Device Limits**
```typescript
interface DeviceLimitConfig {
  maxDevicesPerUser: number;        // e.g., 5 devices
  maxConcurrentSessions: number;    // e.g., 3 active sessions
  sessionTimeoutMinutes: number;    // e.g., 30 minutes inactive
  forceLogoutOnLimit: boolean;      // Force logout oldest session
}
```

#### **Implementation Examples**
```typescript
// Check device limits before login
async checkDeviceLimits(userId: string) {
  const activeSessions = await this.sessionRepository.countActiveSessions(userId);
  
  if (activeSessions >= this.config.maxDevicesPerUser) {
    if (this.config.forceLogoutOnLimit) {
      // Logout oldest session
      await this.sessionRepository.logoutOldestSession(userId);
    } else {
      throw new Error('Maximum devices reached');
    }
  }
}

// Session timeout management
async checkSessionTimeout(sessionId: string) {
  const session = await this.sessionRepository.findById(sessionId);
  const inactiveTime = Date.now() - session.lastActive.getTime();
  
  if (inactiveTime > this.config.sessionTimeoutMinutes * 60 * 1000) {
    await this.sessionRepository.deactivateSession(sessionId);
    throw new Error('Session expired due to inactivity');
  }
}
```

### **4. Enhanced Session Security**

#### **Session Monitoring**
```typescript
interface SessionSecurity {
  ipWhitelist: string[];           // Allowed IP addresses
  geolocationRestrictions: string[]; // Allowed countries
  timeRestrictions: {              // Allowed login hours
    startHour: number;
    endHour: number;
    timezone: string;
  };
  suspiciousActivityThreshold: number; // Failed attempts before lockout
}
```

#### **Real-time Security Checks**
```typescript
// During API requests
async validateSessionSecurity(sessionId: string, requestIp: string) {
  const session = await this.sessionRepository.findById(sessionId);
  
  // IP validation
  if (session.security.ipWhitelist.length > 0) {
    if (!session.security.ipWhitelist.includes(requestIp)) {
      await this.securityService.logSuspiciousActivity(sessionId, 'IP_MISMATCH');
      throw new Error('Access denied from this IP');
    }
  }
  
  // Geolocation check
  const location = await this.geolocationService.getLocation(requestIp);
  if (!session.security.geolocationRestrictions.includes(location.country)) {
    await this.securityService.logSuspiciousActivity(sessionId, 'LOCATION_MISMATCH');
    throw new Error('Access denied from this location');
  }
  
  // Time restriction check
  const currentTime = new Date();
  if (!this.isWithinTimeRestrictions(currentTime, session.security.timeRestrictions)) {
    await this.securityService.logSuspiciousActivity(sessionId, 'TIME_RESTRICTION');
    throw new Error('Access denied at this time');
  }
}
```

### **5. Multi-Factor Authentication (MFA)**

#### **MFA Implementation**
```typescript
interface MFAConfig {
  enabled: boolean;
  methods: ('email' | 'sms' | 'totp' | 'webauthn')[];
  requiredForNewDevices: boolean;
  requiredForSensitiveOperations: boolean;
}

// MFA verification flow
async verifyMFA(userId: string, method: string, code: string) {
  const mfaSession = await this.mfaRepository.findActiveSession(userId);
  
  if (!mfaSession || mfaSession.expiresAt < new Date()) {
    throw new Error('MFA session expired');
  }
  
  const isValid = await this.mfaService.verifyCode(method, code, mfaSession);
  
  if (isValid) {
    await this.mfaRepository.completeSession(mfaSession.id);
    return { verified: true };
  } else {
    await this.securityService.logFailedMFA(userId, method);
    throw new Error('Invalid MFA code');
  }
}
```

### **6. Security Monitoring & Alerting**

#### **Real-time Security Dashboard**
```typescript
interface SecurityMetrics {
  failedLoginAttempts: number;
  suspiciousActivities: number;
  newDeviceLogins: number;
  sessionTimeouts: number;
  mfaFailures: number;
  geolocationViolations: number;
}

// Security monitoring
async monitorSecurityActivity() {
  const metrics = await this.securityService.getMetrics();
  
  // Alert on suspicious patterns
  if (metrics.failedLoginAttempts > 10) {
    await this.alertService.sendSecurityAlert('HIGH_FAILED_LOGINS');
  }
  
  if (metrics.suspiciousActivities > 5) {
    await this.alertService.sendSecurityAlert('SUSPICIOUS_ACTIVITY_SPIKE');
  }
  
  // Generate security reports
  await this.reportService.generateSecurityReport(metrics);
}
```

### **7. Implementation Considerations**

#### **Performance Impact**
- **Device Fingerprinting**: Adds ~100-200ms to login process
- **Geolocation Checks**: Requires external API calls
- **Session Monitoring**: Adds overhead to API requests
- **MFA Verification**: Additional step in authentication flow

#### **User Experience**
- **Progressive Enhancement**: Start with basic security, add features gradually
- **User Education**: Explain security features to users
- **Graceful Degradation**: Handle security failures gracefully
- **Clear Communication**: Inform users about security measures

#### **Configuration Options**
```typescript
interface SecurityConfig {
  // Basic security (current implementation)
  basic: {
    jwtExpiration: number;
    refreshTokenExpiration: number;
    bcryptRounds: number;
  };
  
  // Enhanced security (optional)
  enhanced: {
    deviceFingerprinting: boolean;
    newDeviceDetection: boolean;
    deviceLimits: boolean;
    geolocationRestrictions: boolean;
    mfa: boolean;
    sessionMonitoring: boolean;
  };
}
```

---

**These advanced security mechanisms provide enterprise-grade protection for applications requiring maximum security. Implement them based on your specific security requirements and user experience needs.**

---

**This authentication mechanism provides enterprise-grade security with comprehensive session management, role-based access control, and robust error handling. Understanding these concepts is essential for building secure applications and troubleshooting authentication issues.** 