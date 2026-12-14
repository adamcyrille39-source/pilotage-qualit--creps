#!/bin/sh
# Assemble public/index.html à partir des sources de src/
cd "$(dirname "$0")"
{ cat src/p1.html; echo '<script>'; echo '{'; cat src/ind.js src/bench.js src/p2.js src/p3.js src/p4.js src/p5.js src/p6.js; echo '}'; echo '</script>'; echo '</body></html>'; } > public/index.html
node -e "const s=require('fs').readFileSync('public/index.html','utf8');const m=s.match(/<script>\n\{([\s\S]*)\}\n<\/script>/);new Function(m[1]);console.log('index.html OK',s.length)"
