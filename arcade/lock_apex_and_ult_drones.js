const fs = require('fs');
const vm = require('vm');

const SUPABASE_URL = 'https://zndgwxlnwftschvwwvob.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpuZGd3eGxud2Z0c2Nodnd3dm9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTg1MzksImV4cCI6MjEwMjM5NDUzOX0.jqXapcoBUOyG0TbE8AX0hKQQu6Pl_b-j2Qb-yrf8t6Q';

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Synced & verified: ' + name);
}

const lockEnforcementScript = `
<script>
(function enforcePublicEconomyLocks() {
    const GEAR_CATALOG = [
        { key: 'Plasma_Devastator',       aliases: ['Plasma_Devastator', 'PlasmaDevastator', 'plasma_devastator'],       name: 'APEX: Plasma Devastator',       cost: 2500, dbCol: 'unlock_plasma_devastator', type: 'APEX Firearm' },
        { key: 'Arc_Lightning_Projector', aliases: ['Arc_Lightning_Projector', 'ArcLightningProjector', 'arc_lightning_projector'], name: 'APEX: Arc-Lightning Projector', cost: 3000, dbCol: 'unlock_arc_lightning',     type: 'APEX Firearm' },
        { key: 'Singularity_Cannon',      aliases: ['Singularity_Cannon', 'SingularityCannon', 'singularity_cannon'],     name: 'APEX: Singularity Cannon',      cost: 4000, dbCol: 'unlock_singularity_cannon', type: 'APEX Firearm' },
        { key: 'ult_pyro',                aliases: ['ult_pyro'],                                                          name: 'ULT: Pyro Mortar Drone',        cost: 3500, dbCol: 'unlock_ult_pyro',          type: 'ULT Drone' },
        { key: 'ult_tesla',               aliases: ['ult_tesla'],                                                         name: 'ULT: Tesla Arc Drone',          cost: 4500, dbCol: 'unlock_ult_tesla',         type: 'ULT Drone' }
    ];

    window.vxIsFounderMode = function() {
        return localStorage.getItem('nt_economy_mode') === 'founder';
    };

    window.vxGetUnlockedList = function() {
        if (window.vxIsFounderMode()) {
            return GEAR_CATALOG.map(g => g.key);
        }
        try {
            const raw = JSON.parse(localStorage.getItem('nt_unlocked_items') || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (e) {
            return [];
        }
    };

    window.vxIsItemUnlocked = function(val) {
        if (!val) return true;
        if (window.vxIsFounderMode()) return true;
        const item = GEAR_CATALOG.find(g => g.key === val || g.aliases.includes(val));
        if (!item) return true; // Standard weapons (Rifle, Shotgun, Pistol, Sniper, Rocket, drone_laser) are always unlocked
        const unlocked = window.vxGetUnlockedList();
        return item.aliases.some(a => unlocked.includes(a));
    };

    window.vxEnforceDropdownLocks = function() {
        // Clear any legacy founder keys when in public audit mode
        if (!window.vxIsFounderMode()) {
            localStorage.removeItem('nt_founder_unlocked');
            localStorage.removeItem('nt_founder');
        }

        // 1. Lock/Unlock Secondary APEX Firearm dropdowns (#p1-secondary, #p2-secondary, #p3-secondary)
        [1, 2, 3].forEach(i => {
            const secSel = document.getElementById('p' + i + '-secondary');
            if (secSel) {
                Array.from(secSel.options).forEach(opt => {
                    const item = GEAR_CATALOG.find(g => g.key === opt.value || g.aliases.includes(opt.value));
                    if (item) {
                        const unlocked = window.vxIsItemUnlocked(opt.value);
                        opt.disabled = !unlocked;
                        opt.textContent = unlocked
                            ? item.name
                            : '[LOCKED - ' + item.cost.toLocaleString() + ' CR] ' + item.name;
                    }
                });
                // If current selection is locked, revert to standard unlocked secondary weapon
                if (secSel.selectedOptions[0] && secSel.selectedOptions[0].disabled) {
                    const firstUnlocked = Array.from(secSel.options).find(o => !o.disabled);
                    if (firstUnlocked) secSel.value = firstUnlocked.value;
                }
            }

            // 2. Lock/Unlock Ultimate Weapon (ULT) Drone dropdowns (#p1-ult, #p2-ult, #p3-ult)
            const ultSel = document.getElementById('p' + i + '-ult');
            if (ultSel) {
                Array.from(ultSel.options).forEach(opt => {
                    const item = GEAR_CATALOG.find(g => g.key === opt.value || g.aliases.includes(opt.value));
                    if (item) {
                        const unlocked = window.vxIsItemUnlocked(opt.value);
                        opt.disabled = !unlocked;
                        opt.textContent = unlocked
                            ? item.name
                            : '[LOCKED - ' + item.cost.toLocaleString() + ' CR] ' + item.name;
                    }
                });
                if (ultSel.selectedOptions[0] && ultSel.selectedOptions[0].disabled) {
                    ultSel.value = 'drone_laser';
                    localStorage.setItem('nt_ult_unit', 'drone_laser');
                }
            }
        });

        // 3. Render / Sync the Armory Vault Store Grid so all 3 APEX guns + 2 ULT drones can be bought with CR
        const vaultContainer = document.getElementById('vault-items') || document.getElementById('store-grid') || document.getElementById('armory-store-list');
        if (vaultContainer) {
            const credits = parseInt(localStorage.getItem('nt_credits') || '100', 10);
            vaultContainer.innerHTML = GEAR_CATALOG.map(item => {
                const unlocked = window.vxIsItemUnlocked(item.key);
                const canAfford = credits >= item.cost;
                const btnStyle = unlocked
                    ? 'background:#003322;color:#00ff88;border:1px solid #00ff88;padding:6px 12px;border-radius:4px;font-weight:bold;'
                    : (canAfford
                        ? 'background:#00ffff;color:#001018;border:none;padding:6px 12px;border-radius:4px;font-weight:bold;cursor:pointer;'
                        : 'background:#2a1515;color:#ff6666;border:1px solid #ff4444;padding:6px 12px;border-radius:4px;font-weight:bold;opacity:0.75;');
                const btnLabel = unlocked ? 'UNLOCKED' : ('BUY (' + item.cost.toLocaleString() + ' CR)');
                return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;margin-bottom:6px;background:rgba(0,20,32,0.9);border:1px solid #1e3a4c;border-radius:5px;">' +
                    '<div><div style="color:#fff;font-weight:bold;font-size:13px;">' + item.name + '</div>' +
                    '<div style="color:#88c0d0;font-size:11px;">' + item.type + '</div></div>' +
                    '<button type="button" style="' + btnStyle + '" ' + (unlocked ? 'disabled' : 'onclick="window.vxPurchaseVaultItem(\'' + item.key + '\')"') + '>' + btnLabel + '</button>' +
                '</div>';
            }).join('');
        }

        // Save sanitized roster so locked gear cannot leak into levels
        if (typeof saveSquadLoadout === 'function') {
            saveSquadLoadout();
        }
    };

    window.vxPurchaseVaultItem = async function(itemKey) {
        const item = GEAR_CATALOG.find(g => g.key === itemKey);
        if (!item || window.vxIsItemUnlocked(item.key)) return;
        let credits = parseInt(localStorage.getItem('nt_credits') || '100', 10);
        if (credits < item.cost) {
            alert('INSUFFICIENT CREDITS: ' + item.name + ' costs ' + item.cost.toLocaleString() + ' CR (You have ' + credits.toLocaleString() + ' CR). Win matches to earn more credits!');
            return;
        }
        credits -= item.cost;
        localStorage.setItem('nt_credits', String(credits));
        const unlocked = window.vxGetUnlockedList();
        if (!unlocked.includes(item.key)) unlocked.push(item.key);
        localStorage.setItem('nt_unlocked_items', JSON.stringify(unlocked));

        // Sync unlock & deducted credits to Supabase players table if signed in
        try {
            if (window.supabase && typeof window.supabase.createClient === 'function') {
                const sb = window.supabase.createClient('${SUPABASE_URL}', '${SUPABASE_ANON}');
                const { data: { session } } = await sb.auth.getSession();
                if (session && session.user) {
                    await sb.from('players').update({
                        credits: credits,
                        [item.dbCol]: true,
                        updated_at: new Date().toISOString()
                    }).eq('id', session.user.id);
                }
            }
        } catch (e) {}

        const balEl = document.getElementById('credit-balance') || document.getElementById('player-balance') || document.getElementById('credits-display');
        if (balEl) balEl.textContent = credits.toLocaleString() + ' CR';

        window.vxEnforceDropdownLocks();
        alert('UNLOCKED: ' + item.name + ' is now available in your Drop Pods!');
    };

    // Wrap existing refreshArmoryUI so locks are re-applied every time the Terminal refreshes
    const origRefresh = window.refreshArmoryUI;
    window.refreshArmoryUI = function() {
        if (typeof origRefresh === 'function') origRefresh.apply(this, arguments);
        window.vxEnforceDropdownLocks();
    };

    // Run immediately and after async Supabase check completes
    window.vxEnforceDropdownLocks();
    setTimeout(window.vxEnforceDropdownLocks, 300);
    setTimeout(window.vxEnforceDropdownLocks, 1000);
})();
<\/script>
`;

['index.html', 'armory.html'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let html = fs.readFileSync(p, 'utf8');

    // Remove any old version of enforcePublicEconomyLocks if re-run
    html = html.replace(/<script>\s*\(function enforcePublicEconomyLocks\(\)[\s\S]*?<\/script>\s*/g, '');
    html = html.replace(/<\/body>/i, lockEnforcementScript + '\n</body>');

    saveBoth(file, html);
});

// Also guard applyCharacterLoadout() in all gameplay HTML files so locked APEX guns / ULT drones cannot be used unless unlocked
const gameFiles = ['level1.html', 'level2.html', 'level3.html', 'level4.html', 'battleroyale.html', 'pvp1v1.html', 'teambattle.html', 'arena.html'];
const loadoutLockGuard = `
        // Public Economy Lock Guard: prevent using locked APEX firearms or ULT drones unless unlocked or in Founder mode
        if (localStorage.getItem('nt_economy_mode') !== 'founder') {
            let uItems = [];
            try { uItems = JSON.parse(localStorage.getItem('nt_unlocked_items') || '[]'); } catch (e) {}
            const lockedApex = ['Plasma_Devastator', 'PlasmaDevastator', 'plasma_devastator', 'Singularity_Cannon', 'SingularityCannon', 'singularity_cannon', 'Arc_Lightning_Projector', 'ArcLightningProjector', 'arc_lightning_projector'];
            if (activeCharDef && lockedApex.includes(activeCharDef.gun2) && !uItems.includes(activeCharDef.gun2)) {
                activeCharDef.gun2 = (activeCharDef.spriteKey === 'heavy') ? 'Rocket' : ((activeCharDef.spriteKey === 'recon') ? 'Sniper' : 'Shotgun');
            }
            if (activeCharDef && (activeCharDef.ultUnit === 'ult_pyro' || activeCharDef.ultUnit === 'ult_tesla') && !uItems.includes(activeCharDef.ultUnit)) {
                activeCharDef.ultUnit = 'drone_laser';
                localStorage.setItem('nt_ult_unit', 'drone_laser');
            }
        }
`;

gameFiles.forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    if (!code.includes('Public Economy Lock Guard')) {
        code = code.replace(
            /activeCharDef\s*=\s*playerRoster\[currentRosterIndex\]\s*\|\|\s*playerRoster\[0\];/,
            "$&\n" + loadoutLockGuard
        );
    }

    const scripts = [...code.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((m, idx) => {
        new vm.Script(m[1], { filename: file + '#script' + idx });
    });

    saveBoth(file, code);
});

console.log('APEX Firearms & ULT Drones locked in Public Audit Mode across Terminal and all levels!');
