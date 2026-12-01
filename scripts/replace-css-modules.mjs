import fs from 'fs';
import path from 'path';

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.next' && file !== '.git' && file !== 'legacy-css') {
        walk(fullPath);
      }
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('.module.css')) {
        // Replace import styles from '...module.css'; with const styles: Record<string, string> = {};
        const replaced = content.replace(
          /import\s+styles\s+from\s+['"][^'"]+\.module\.css['"];?/g,
          'const styles: Record<string, string> = {};'
        );
        if (replaced !== content) {
          fs.writeFileSync(fullPath, replaced, 'utf8');
          console.log('Replaced in:', fullPath);
        }
      }
    }
  }
}

walk('./src');
console.log('Done replacing css module imports');
