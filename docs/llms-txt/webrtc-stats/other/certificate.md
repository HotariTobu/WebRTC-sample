# RTCCertificateStats

Statistics for DTLS certificates used to secure the connection.

## Dictionary Definition

```webidl
dictionary RTCCertificateStats : RTCStats {
  required DOMString fingerprint;
  required DOMString fingerprintAlgorithm;
  required DOMString base64Certificate;
  DOMString issuerCertificateId;
};
```

## Members

### fingerprint (required)
**Type:** DOMString

The certificate fingerprint as a colon-separated hex string. This is a hash of the certificate's DER encoding.

Example:
```
A1:B2:C3:D4:E5:F6:07:18:29:3A:4B:5C:6D:7E:8F:90:A1:B2:C3:D4:E5:F6:07:18:29:3A:4B:5C:6D:7E:8F:90:A1
```

The fingerprint is used in:
- SDP offer/answer exchange
- Certificate verification
- Debugging and logging

### fingerprintAlgorithm (required)
**Type:** DOMString

The hash algorithm used to generate the fingerprint. Common values:

- `"sha-256"` - SHA-256 (most common, recommended)
- `"sha-384"` - SHA-384
- `"sha-512"` - SHA-512
- `"sha-1"` - SHA-1 (deprecated, avoid)

The algorithm name is case-insensitive and typically lowercase.

### base64Certificate (required)
**Type:** DOMString

The complete certificate in base64-encoded DER format (PEM without headers). This is the full certificate that can be decoded to extract all certificate information.

Example (truncated):
```
MIIBFjCBvaADAgECAgkA7c...
```

To decode:
1. Add PEM headers: `-----BEGIN CERTIFICATE-----`
2. Insert newlines every 64 characters
3. Add PEM footer: `-----END CERTIFICATE-----`
4. Parse with standard certificate tools

### issuerCertificateId
**Type:** DOMString

Reference to another RTCCertificateStats object representing the certificate that issued this one. Used to traverse the certificate chain.

- For self-signed certificates, this may be undefined or reference itself
- For certificates in a chain, this points to the issuing CA certificate
- The root certificate will have no issuer or reference itself

## Inheritance

Inherits from RTCStats, which provides:
- `timestamp` - DOMHighResTimeStamp when statistics were sampled
- `type` - RTCStatsType enumeration value ("certificate")
- `id` - Unique identifier for this stats object

## Usage Examples

### Display Certificate Information

```javascript
if (stats.type === 'certificate') {
  console.log('DTLS Certificate:');
  console.log(`  Fingerprint: ${stats.fingerprint}`);
  console.log(`  Algorithm: ${stats.fingerprintAlgorithm}`);
  console.log(`  Certificate (base64): ${stats.base64Certificate.substring(0, 40)}...`);

  if (stats.issuerCertificateId) {
    console.log(`  Issued by: ${stats.issuerCertificateId}`);
  } else {
    console.log('  Self-signed or root certificate');
  }
}
```

### Verify Fingerprint Algorithm

```javascript
function checkFingerprintSecurity(stats) {
  if (stats.type !== 'certificate') return;

  const algorithm = stats.fingerprintAlgorithm.toLowerCase();

  if (algorithm === 'sha-1') {
    console.warn('Using deprecated SHA-1 fingerprint - upgrade to SHA-256');
    return 'weak';
  } else if (algorithm === 'sha-256') {
    console.log('Using secure SHA-256 fingerprint');
    return 'good';
  } else if (algorithm === 'sha-384' || algorithm === 'sha-512') {
    console.log(`Using strong ${algorithm.toUpperCase()} fingerprint`);
    return 'excellent';
  } else {
    console.warn(`Unknown fingerprint algorithm: ${algorithm}`);
    return 'unknown';
  }
}
```

### Traverse Certificate Chain

```javascript
function traverseCertificateChain(certificateId, statsReport) {
  const chain = [];
  let currentId = certificateId;
  const visited = new Set();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);

    const cert = statsReport.get(currentId);
    if (!cert || cert.type !== 'certificate') break;

    chain.push({
      id: currentId,
      fingerprint: cert.fingerprint,
      algorithm: cert.fingerprintAlgorithm
    });

    // Move to issuer
    if (cert.issuerCertificateId && cert.issuerCertificateId !== currentId) {
      currentId = cert.issuerCertificateId;
    } else {
      break; // Self-signed or end of chain
    }
  }

  return chain;
}

// Usage
const chain = traverseCertificateChain(transport.localCertificateId, statsReport);
console.log('Local certificate chain:');
chain.forEach((cert, index) => {
  const prefix = index === 0 ? 'Leaf' : index === chain.length - 1 ? 'Root' : 'Intermediate';
  console.log(`  ${prefix}: ${cert.fingerprint} (${cert.algorithm})`);
});
```

### Compare Local and Remote Certificates

```javascript
function compareCertificates(statsReport, transportStats) {
  const localCert = statsReport.get(transportStats.localCertificateId);
  const remoteCert = statsReport.get(transportStats.remoteCertificateId);

  if (!localCert || !remoteCert) {
    console.warn('Certificate information not available');
    return;
  }

  console.log('DTLS Certificates:');
  console.log(`  Local:  ${localCert.fingerprint} (${localCert.fingerprintAlgorithm})`);
  console.log(`  Remote: ${remoteCert.fingerprint} (${remoteCert.fingerprintAlgorithm})`);

  if (localCert.fingerprintAlgorithm !== remoteCert.fingerprintAlgorithm) {
    console.warn('Fingerprint algorithms differ between local and remote');
  }
}
```

### Decode Certificate (Conceptual)

```javascript
function formatCertificatePEM(base64Cert) {
  // Insert newlines every 64 characters
  const lines = base64Cert.match(/.{1,64}/g) || [];

  const pem = [
    '-----BEGIN CERTIFICATE-----',
    ...lines,
    '-----END CERTIFICATE-----'
  ].join('\n');

  return pem;
}

// Convert to PEM format for external tools
const pemCert = formatCertificatePEM(stats.base64Certificate);
console.log(pemCert);

// In browser, you could parse with WebCrypto API or third-party libraries
// In Node.js, you could use the 'crypto' module:
// const crypto = require('crypto');
// const cert = new crypto.X509Certificate(Buffer.from(stats.base64Certificate, 'base64'));
// console.log(cert.subject);
// console.log(cert.validFrom, '-', cert.validTo);
```

### Find All Certificates

```javascript
function listAllCertificates(statsReport) {
  const certificates = [];

  statsReport.forEach(stats => {
    if (stats.type === 'certificate') {
      certificates.push({
        id: stats.id,
        fingerprint: stats.fingerprint,
        algorithm: stats.fingerprintAlgorithm,
        hasIssuer: !!stats.issuerCertificateId
      });
    }
  });

  console.log(`Found ${certificates.length} certificate(s):`);
  certificates.forEach((cert, index) => {
    const issuerInfo = cert.hasIssuer ? 'has issuer' : 'self-signed/root';
    console.log(`  ${index + 1}. ${cert.fingerprint.substring(0, 20)}... (${cert.algorithm}, ${issuerInfo})`);
  });

  return certificates;
}
```

### Verify Certificate Matches SDP

```javascript
function verifyCertificateMatchesSDP(certStats, sdpFingerprint) {
  // SDP fingerprint format: "sha-256 A1:B2:C3:..."
  const [sdpAlg, sdpFp] = sdpFingerprint.split(' ');

  const algorithmMatch = certStats.fingerprintAlgorithm.toLowerCase() === sdpAlg.toLowerCase();
  const fingerprintMatch = certStats.fingerprint.toUpperCase() === sdpFp.toUpperCase();

  if (algorithmMatch && fingerprintMatch) {
    console.log('Certificate matches SDP fingerprint');
    return true;
  } else {
    console.error('Certificate does not match SDP fingerprint');
    if (!algorithmMatch) console.error(`  Algorithm mismatch: ${certStats.fingerprintAlgorithm} vs ${sdpAlg}`);
    if (!fingerprintMatch) console.error('  Fingerprint mismatch');
    return false;
  }
}
```

### Monitor Certificate Expiration (Requires Parsing)

```javascript
// Note: This requires parsing the certificate, which isn't built into the stats API
// You'd need a certificate parsing library or WebCrypto API

async function checkCertificateExpiration(base64Certificate) {
  try {
    // Example using WebCrypto (simplified)
    const certDER = Uint8Array.from(atob(base64Certificate), c => c.charCodeAt(0));

    // This is conceptual - actual parsing requires proper ASN.1 decoder
    // In practice, use a library like node-forge, PKI.js, or x509.js

    console.log('Certificate parsing not implemented in this example');
    console.log('Use external library to parse base64Certificate and check validity period');

    // Expected output:
    // console.log(`Valid from: ${cert.notBefore}`);
    // console.log(`Valid until: ${cert.notAfter}`);
    // const daysUntilExpiry = (cert.notAfter - Date.now()) / (1000 * 60 * 60 * 24);
    // if (daysUntilExpiry < 30) {
    //   console.warn(`Certificate expires in ${daysUntilExpiry.toFixed(0)} days`);
    // }

  } catch (error) {
    console.error('Failed to parse certificate:', error);
  }
}
```

## Relationship to Other Stats

RTCCertificateStats is referenced by RTCTransportStats:

- **RTCTransportStats.localCertificateId** → Local DTLS certificate
- **RTCTransportStats.remoteCertificateId** → Remote DTLS certificate

Certificate chain navigation:

- **RTCCertificateStats.issuerCertificateId** → Parent certificate in chain

## Security Considerations

1. **Fingerprint Verification**: The fingerprint in SDP must match the actual certificate fingerprint to prevent man-in-the-middle attacks

2. **Algorithm Strength**: Prefer SHA-256 or stronger algorithms. SHA-1 is deprecated.

3. **Certificate Chain**: Verify the certificate chain is complete and trusted if implementing custom verification

4. **Privacy**: Certificate information can reveal details about the endpoint. Handle with care in multi-tenant or privacy-sensitive scenarios.

## WebRTC Certificate Generation

WebRTC certificates are typically:
- Self-signed
- Generated dynamically when RTCPeerConnection is created
- Valid for a limited time (e.g., 30 days)
- ECDSA or RSA keys

Applications can also provide custom certificates via `RTCCertificate.generateCertificate()`.

## Common Patterns

### Typical Self-Signed Certificate
```javascript
{
  fingerprint: "A1:B2:C3:...",
  fingerprintAlgorithm: "sha-256",
  base64Certificate: "MIIBFjCBva...",
  issuerCertificateId: undefined  // or references self
}
```

### Certificate Chain (Rare in WebRTC)
```javascript
// Leaf certificate
{
  fingerprint: "11:22:33:...",
  fingerprintAlgorithm: "sha-256",
  issuerCertificateId: "intermediate-cert-id"
}

// Intermediate certificate
{
  fingerprint: "AA:BB:CC:...",
  fingerprintAlgorithm: "sha-256",
  issuerCertificateId: "root-cert-id"
}

// Root certificate
{
  fingerprint: "FF:EE:DD:...",
  fingerprintAlgorithm: "sha-256",
  issuerCertificateId: undefined
}
```
