const fs = require('fs');

const targetFiles = ['index.html', 'armory.html', 'armoryTerminal.js'];

targetFiles.forEach(file => {
    let srcPath = fs.existsSync('www/' + file) ? 'www/' + file : (fs.existsSync(file) ? file : null);
    if (!srcPath) return;

    let content = fs.readFileSync(srcPath, 'utf8');

    // 1. Replace dynamic [ULT] and ULT: tags on the 3 secondary firearms with [APEX] / APEX:
    content = content
        .replace(/\[ULT\]\s*Plasma Devastator/gi, '[APEX] Plasma Devastator')
        .replace(/\[ULT\]\s*Singularity Cannon/gi, '[APEX] Singularity Cannon')
        .replace(/\[ULT\]\s*Arc-Lightning Projector/gi, '[APEX] Arc-Lightning Projector')
        .replace(/\[ULT\]\s*Arc Projector/gi, '[APEX] Arc-Lightning Projector')
        .replace(/\[LOCKED\]\s*ULT:\s*Plasma Devastator/gi, '[LOCKED] APEX: Plasma Devastator')
        .replace(/\[LOCKED\]\s*ULT:\s*Singularity\s*&\s*Arc/gi, '[LOCKED] APEX: Singularity & Arc')
        .replace(/ULT:\s*Plasma Devastator/gi, 'APEX: Plasma Devastator')
        .replace(/ULT:\s*Singularity\s*&\s*Arc/gi, 'APEX: Singularity & Arc')
        .replace(/ULT:\s*Singularity Cannon/gi, 'APEX: Singularity Cannon')
        .replace(/ULT:\s*Arc-Lightning Projector/gi, 'APEX: Arc-Lightning Projector');

    // 2. Ensure Drop Pod secondary label reads "Secondary / Apex Firearm"
    content = content
        .replace(/<label>\s*Secondary\s*\/\s*Ultimate\s*<\/label>/gi, '<label>Secondary / Apex Firearm</label>')
        .replace(/<label>\s*Secondary Firearm\s*<\/label>/gi, '<label>Secondary / Apex Firearm</label>');

    // 3. Update Store modal descriptions so APEX = Firearms and ULT = Drones
    content = content
        .replace(/Unlock Permanent Ultimate Weapons for your Loadout/gi, 'Unlock Permanent APEX Firearms & ULT Drones for your Loadout')
        .replace(/\+30,000 CR \+ All Ultimates/gi, '+30,000 CR + All APEX & ULT Gear')
        .replace(/All Ultimate Weapons Equipped \+ 99,999 CR!/gi, 'All APEX Firearms & ULT Drones Equipped + 99,999 CR!')
        .replace(/Ultimate Weapons locked\./gi, 'APEX Firearms & ULT Drones locked.');

    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + file, content, 'utf8');
    fs.writeFileSync(file, content, 'utf8');
    console.log('  Updated: ' + file);

    if (file === 'index.html') {
        const matches = content.match(/.*(?:\[APEX\]|APEX:|\[ULT\]|ULT:|Secondary \/ Apex|Ultimate Weapon \(ULT\)).*/g) || [];
        console.log('  Verified Terminal labels in index.html:');
        matches.forEach(line => console.log('    ' + line.trim()));
    }
});
