const fs = require('fs');
const path = require('path');
const pkg = require('../package.json');

const envPath = path.join(__dirname, '../.env.production');
const versionLine = `NEXT_PUBLIC_APP_VERSION=${pkg.version}`;

// Read existing content
let envContent = '';
if (fs.existsSync(envPath)) {
  envContent = fs.readFileSync(envPath, 'utf8');
}

// Check if version line already exists
const versionRegex = /^NEXT_PUBLIC_APP_VERSION=.*$/m;
if (versionRegex.test(envContent)) {
  // Replace the existing version line
  envContent = envContent.replace(versionRegex, versionLine);
} else {
  // Append the version line at the end
  envContent += `\n${versionLine}`;
}

// Write the updated content back
fs.writeFileSync(envPath, envContent.trim() + '\n');
console.log('✅ .env.production updated with NEXT_PUBLIC_APP_VERSION');
