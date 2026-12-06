const fs = require('fs');
const vm = require('vm');

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Updated & verified: ' + name);
}

// 1. Update Terminal HTML & JS files (index.html, armory.html, armoryTerminal.js)
['index.html', 'armory.html', 'armoryTerminal.js'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let content = fs.readFileSync(p, 'utf8');

    // Standardize Secondary slot label to "Secondary / Apex Firearm"
    content = content
        .replace(/Secondary \/ Ultimate \(Unlock in Store\)/g, 'Secondary / Apex Firearm')
        .replace(/Secondary \/ Ultimate/g, 'Secondary / Apex Firearm')
        .replace(/<label>\s*Secondary Firearm\s*<\/label>/g, '<label>Secondary / Apex Firearm</label>');

    // Replace any leftover ULT / Ultimate prefixes on the 3 exotic guns with APEX
    content = content
        .replace(/\b(?:ULT|Ultimate):\s*Plasma Devastator/gi, 'APEX: Plasma Devastator')
        .replace(/\b(?:ULT|Ultimate):\s*Singularity Cannon/gi, 'APEX: Singularity Cannon')
        .replace(/\b(?:ULT|Ultimate):\s*Singularity\s*&\s*Arc/gi, 'APEX: Singularity & Arc')
        .replace(/\b(?:ULT|Ultimate):\s*Arc-Lightning Projector/gi, 'APEX: Arc-Lightning Projector')
        .replace(/\b(?:ULT|Ultimate):\s*Arc Projector/gi, 'APEX: Arc-Lightning Projector')
        .replace(/Ultimate:\s*Expanding crimson/gi, 'APEX: Expanding crimson')
        .replace(/Ultimate:\s*Gravitational black hole/gi, 'APEX: Gravitational black hole')
        .replace(/Ultimate:\s*Continuous chaining/gi, 'APEX: Continuous chaining')
        .replace(/&amp; Ultimate gear/gi, '&amp; APEX gear')
        .replace(/& Ultimate gear/gi, '& APEX gear')
        .replace(/Ultimate Weapon Scavenging/gi, 'APEX Weapon Scavenging');

    // Ensure plain <option> labels for those 3 guns in the Terminal dropdowns also display "APEX: ..."
    content = content
        .replace(/(<option[^>]*value=["'](?:Plasma_Devastator|PlasmaDevastator|plasma_devastator)["'][^>]*>)\s*(?:APEX:\s*)?Plasma Devastator\s*(<\/option>)/gi, '$1APEX: Plasma Devastator$2')
        .replace(/(<option[^>]*value=["'](?:Singularity_Cannon|SingularityCannon|singularity_cannon)["'][^>]*>)\s*(?:APEX:\s*)?Singularity Cannon\s*(<\/option>)/gi, '$1APEX: Singularity Cannon$2')
        .replace(/(<option[^>]*value=["'](?:Arc_Lightning_Projector|ArcLightningProjector|arc_lightning_projector)["'][^>]*>)\s*(?:APEX:\s*)?Arc-Lightning Projector\s*(<\/option>)/gi, '$1APEX: Arc-Lightning Projector$2');

    // Ensure Drone slot stays clearly labeled "Ultimate Weapon (ULT)"
    content = content
        .replace(/<label>\s*Deployable ULT Unit[^<]*<\/label>/gi, '<label>Ultimate Weapon (ULT)</label>')
        .replace(/<option value="drone_laser"([^>]*)>[^<]*<\/option>/gi, '<option value="drone_laser"$1>ULT: Assault Laser Drone</option>')
        .replace(/<option value="ult_pyro"([^>]*)>[^<]*<\/option>/gi, '<option value="ult_pyro"$1>ULT: Pyro Mortar Drone</option>')
        .replace(/<option value="ult_tesla"([^>]*)>[^<]*<\/option>/gi, '<option value="ult_tesla"$1>ULT: Tesla Arc Drone</option>');

    saveBoth(file, content);
});

// 2. Sync HUD names in gunArmory across all levels & PvP modes so swapped guns display "APEX: ..."
const gameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'pvp1v1.html', 'teambattle.html', 'arena.html'];
gameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    code = code
        .replace(/name:\s*'Plasma Devastator'/g, "name: 'APEX: Plasma Devastator'")
        .replace(/name:\s*'Singularity Cannon'/g, "name: 'APEX: Singularity Cannon'")
        .replace(/name:\s*'Arc-Lightning Projector'/g, "name: 'APEX: Arc-Lightning Projector'")
        .replace(/name:\s*'APEX: Arc Projector'/g, "name: 'APEX: Arc-Lightning Projector'");

    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});

console.log('Terminal and HUD APEX/ULT labeling updated cleanly!');
