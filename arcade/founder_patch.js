const fs = require('fs');

['www/index.html', 'index.html', 'www/armory.html', 'armory.html'].forEach(file => {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');

    // 1. Add 5-tap listener on the Armory Title H1
    c = c.replace(
        '<h1>VANGUARD ARMORY TERMINAL</h1>',
        '<h1 id="armory-title" onclick="handleTitleTap()" style="cursor:pointer;">VANGUARD ARMORY TERMINAL</h1>'
    );

    // 2. Add oninput listener on the Squad Code box for NTBOSS and NTRESET
    c = c.replace(
        'id="squad-code" type="text"',
        'id="squad-code" type="text" oninput="checkFounderCode(this)"'
    );

    // 3. Inject Founder Master Key functions
    const founderLogic = `
        let titleTapCount = 0;
        let titleTapTimer = null;

        function grantFounderArsenal() {
            const allGear = ['Heavy_Pack', 'Plasma_Devastator', 'Apex_Pack'];
            localStorage.setItem('nt_unlocked_gear', JSON.stringify(allGear));
            localStorage.setItem('nt_credits', '99999');
            refreshArmoryUI();
            document.getElementById('p1-secondary').value = 'Plasma_Devastator';
            document.getElementById('p2-secondary').value = 'Singularity_Cannon';
            document.getElementById('p3-secondary').value = 'Arc_Lightning_Projector';
            document.getElementById('p1-melee').value = 'Whip';
            document.getElementById('p3-melee').value = 'Sword';
            saveSquadLoadout();
            alert('FOUNDER ACCESS GRANTED: All Ultimate Weapons Equipped + 99,999 CR Unlocked!');
        }

        function handleTitleTap() {
            titleTapCount++;
            clearTimeout(titleTapTimer);
            if (titleTapCount >= 5) {
                titleTapCount = 0;
                grantFounderArsenal();
            } else {
                titleTapTimer = setTimeout(() => { titleTapCount = 0; }, 1500);
            }
        }

        function checkFounderCode(inputEl) {
            const val = (inputEl.value || '').trim().toUpperCase();
            if (val === 'NTBOSS') {
                inputEl.value = 'PUBLIC';
                grantFounderArsenal();
            } else if (val === 'NTRESET') {
                inputEl.value = 'PUBLIC';
                localStorage.setItem('nt_unlocked_gear', '[]');
                localStorage.setItem('nt_credits', '100');
                refreshArmoryUI();
                saveSquadLoadout();
                alert('NEW PLAYER MODE: Credits reset to 100 CR & Ultimate Weapons locked.');
            }
        }
        refreshArmoryUI();`;

    if (!c.includes('grantFounderArsenal')) {
        c = c.replace('refreshArmoryUI();', founderLogic);
    }

    // 4. Ensure saved secondary weapon choices persist when returning to the Armory
    const restoreSavedLoadout = `
        const existingRoster = JSON.parse(localStorage.getItem('nt_roster') || 'null');
        if (existingRoster && existingRoster.length === 3) {
            [1, 2, 3].forEach(i => {
                const r = existingRoster[i - 1];
                if (r.name) document.getElementById('p' + i + '-class').value = r.name;
                if (r.gun1) document.getElementById('p' + i + '-primary').value = r.gun1;
                if (r.gun2) document.getElementById('p' + i + '-secondary').value = r.gun2;
                if (r.melee) document.getElementById('p' + i + '-melee').value = r.melee;
            });
        }`;

    if (!c.includes('existingRoster')) {
        c = c.replace('function openStoreModal()', restoreSavedLoadout + '\n        function openStoreModal()');
    }

    fs.writeFileSync(file, c, 'utf8');
    console.log('Injected Founder Master Key (5-tap title or NTBOSS) into: ' + file);
});
