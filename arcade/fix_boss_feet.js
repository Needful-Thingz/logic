const fs = require('fs');

['www/level4.html', 'www/battleroyale.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    // Fix floating Level 4 Boss hitbox so his boots touch the floor tile directly
    c = c.replace(
        /boss\.body\.setSize\(\s*30,\s*65\s*\);\s*boss\.body\.setOffset\(\s*25,\s*15\s*\);/g,
        'boss.body.setSize(30, 48);\n        boss.body.setOffset(25, 16);'
    );

    fs.writeFileSync(file, c, 'utf8');
    fs.writeFileSync(file.replace(/^www\//, ''), c, 'utf8');
    console.log('Grounded Boss physics hitbox in: ' + file);
});
