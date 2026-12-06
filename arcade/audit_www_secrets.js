const fs = require('fs');
const path = require('path');

const wwwDir = path.join(process.cwd(), 'www');
let issues = [];
let anonTokensFound = 0;

function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            walk(full);
        } else if (/\.(html|js|json|css|txt|md)$/i.test(entry.name)) {
            const text = fs.readFileSync(full, 'utf8');
            const rel = path.relative(wwwDir, full);

            // Check for OpenAI secret keys
            const openAiMatches = text.match(/sk-(?:proj-)?[a-zA-Z0-9_-]{20,}/g);
            if (openAiMatches) {
                issues.push(rel + ': Found OpenAI secret key pattern (' + openAiMatches[0].slice(0, 10) + '...)');
            }

            // Decode every JWT (eyJ...) and verify role !== service_role
            const jwts = text.match(/eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g) || [];
            jwts.forEach(tok => {
                try {
                    const payloadB64 = tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
                    const payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString('utf8'));
                    if (payload.role === 'service_role') {
                        issues.push(rel + ': CRITICAL - Supabase service_role secret key found!');
                    } else if (payload.role === 'anon') {
                        anonTokensFound++;
                    }
                } catch (e) {}
            });
        }
    }
}

walk(wwwDir);
console.log('  Verified public Supabase anon tokens in www/: ' + anonTokensFound);
if (issues.length > 0) {
    console.log('  SECURITY ISSUES DETECTED:');
    issues.forEach(i => console.log('   - ' + i));
    process.exitCode = 1;
} else {
    console.log('  PASS: Zero OpenAI keys or Supabase service_role secrets found in www/!');
}
