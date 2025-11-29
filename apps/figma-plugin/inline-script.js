const fs = require('fs');
const path = require('path');

// Read the generated HTML and JavaScript files
const htmlPath = path.join(__dirname, 'dist', 'ui.html');
const jsPath = path.join(__dirname, 'dist', 'ui.js');

console.log('Post-build: Inlining JavaScript into HTML...');

try {
  // Read files
  let htmlContent = fs.readFileSync(htmlPath, 'utf8');
  const jsContent = fs.readFileSync(jsPath, 'utf8');

  // Replace the external script tag with inline script
  const inlineScript = `<script>${jsContent}</script>`;
  
  // Remove external script reference and replace with inline
  htmlContent = htmlContent.replace(/<script src="ui\.js"><\/script>/, inlineScript);

  // Write back the modified HTML
  fs.writeFileSync(htmlPath, htmlContent);

  console.log('✅ Successfully inlined JavaScript into HTML');
  console.log(`HTML size: ${htmlContent.length} bytes`);
  console.log(`JS content size: ${jsContent.length} bytes`);

} catch (error) {
  console.error('❌ Error inlining JavaScript:', error);
  process.exit(1);
}