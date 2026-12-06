const fs = require('fs');

const SUPABASE_URL = 'https://zndgwxlnwftschvwwvob.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpuZGd3eGxud2Z0c2Nodnd3dm9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MTg1MzksImV4cCI6MjEwMjM5NDUzOX0.jqXapcoBUOyG0TbE8AX0hKQQu6Pl_b-j2Qb-yrf8t6Q';

function saveBoth(name, content) {
    if (!fs.existsSync('www')) fs.mkdirSync('www');
    fs.writeFileSync('www/' + name, content, 'utf8');
    fs.writeFileSync(name, content, 'utf8');
    console.log('  Saved: ' + name);
}

const hardLockScript = `
<script id="vx-hard-lock-enforcer">
(function() {
    const LOCKED_CATALOG = [
        { key: 'Plasma_Devastator',       match: ['plasma_devastator', 'plasmadevastator', 'plasma devastator'],             name: 'APEX: Plasma Devastator',       cost: 2500, dbCol: 'unlock_plasma_devastator', kind: 'APEX Firearm' },
        { key: 'Arc_Lightning_Projector', match: ['arc_lightning_projector', 'arclightningprojector', 'arc-lightning', 'arc projector'], name: 'APEX: Arc-Lightning Projector', cost: 3000, dbCol: 'unlock_arc_lightning', kind: 'APEX Firearm' },
        { key: 'Singularity_Cannon',      match: ['singularity_cannon', 'singularitycannon', 'singularity cannon'],          name: 'APEX: Singularity Cannon',      cost: 4000, dbCol: 'unlock_singularity_cannon', kind: 'APEX Firearm' },
        { key: 'ult_pyro',                match: ['ult_pyro', 'pyro mortar'],                                                name: 'ULT: Pyro Mortar Drone',        cost: 3500, dbCol: 'unlock_ult_pyro',          kind: 'ULT Drone' },
        { key: 'ult_tesla',               match: ['ult_tesla', 'tesla arc'],                                                 name: 'ULT: Tesla Arc Drone',          cost: 4500, dbCol: 'unlock_ult_tesla',         kind: 'ULT Drone' }
    ];

    function isFounder() {
        return localStorage.getItem('nt_economy_mode') === 'founder';
    }

    function findCatalogItem(valOrText) {
        if (!valOrText) return null;
        const s = String(valOrText).toLowerCase().trim();
        return LOCKED_CATALOG.find(item => item.match.some(m => s === m || s.includes(m))) || null;
    }

    function getUnlockedKeys() {
        if (isFounder()) return LOCKED_CATALOG.map(i => i.key);
        let list = [];
        try {
            const arr = JSON.parse(localStorage.getItem('nt_unlocked_items') || '[]');
            if (Array.isArray(arr)) list = list.concat(arr);
        } catch (e) {}
        try {
            const obj = JSON.parse(localStorage.getItem('nt_ownedWeapons') || '{}');
            if (obj && typeof obj === 'object') {
                Object.keys(obj).forEach(k => { if (obj[k]) list.push(k); });
            }
        } catch (e) {}
        return list;
    }

    function isItemUnlocked(item) {
        if (!item) return true;
        if (isFounder()) return true;
        const unlocked = getUnlockedKeys().map(k => String(k).toLowerCase());
        return item.match.some(m => unlocked.includes(m)) || unlocked.includes(item.key.toLowerCase());
    }

    // Purge legacy founder/owned flags & sanitize saved nt_roster on boot in Public Audit Mode
    if (!isFounder()) {
        localStorage.setItem('nt_economy_mode', 'public');
        localStorage.removeItem('nt_founder_unlocked');
        localStorage.removeItem('nt_founder');
        localStorage.removeItem('nt_ownedWeapons');
        if (!localStorage.getItem('nt_credits') || parseInt(localStorage.getItem('nt_credits'), 10) >= 90000) {
            localStorage.setItem('nt_credits', '100');
        }
        try {
            const roster = JSON.parse(localStorage.getItem('nt_roster') || 'null');
            if (Array.isArray(roster)) {
                const safeGuns = ['Shotgun', 'Sniper', 'Rocket'];
                roster.forEach((pod, idx) => {
                    if (findCatalogItem(pod.gun1)) pod.gun1 = 'Rifle';
                    if (findCatalogItem(pod.gun2)) pod.gun2 = safeGuns[idx] || 'Shotgun';
                    if (findCatalogItem(pod.ultUnit)) pod.ultUnit = 'drone_laser';
                });
                localStorage.setItem('nt_roster', JSON.stringify(roster));
            }
        } catch (e) {}
        if (findCatalogItem(localStorage.getItem('nt_ult_unit'))) {
            localStorage.setItem('nt_ult_unit', 'drone_laser');
        }
    }

    let applyingLocks = false;

    function enforceAllLocks() {
        if (applyingLocks) return;
        applyingLocks = true;
        try {
            // 1. Scan EVERY <select> dropdown in the Terminal and lock unpurchased APEX guns & ULT drones
            document.querySelectorAll('select').forEach(sel => {
                Array.from(sel.options).forEach(opt => {
                    const item = findCatalogItem(opt.value) || findCatalogItem(opt.textContent);
                    if (!item) return;
                    const unlocked = isItemUnlocked(item);
                    opt.disabled = !unlocked;
                    const desiredLabel = unlocked
                        ? item.name
                        : '🔒 [LOCKED - ' + item.cost.toLocaleString() + ' CR] ' + item.name;
                    if (opt.textContent !== desiredLabel) {
                        opt.textContent = desiredLabel;
                    }
                });

                // If currently selected option is locked, revert immediately to an unlocked option
                const curOpt = sel.selectedOptions && sel.selectedOptions[0];
                const curItem = curOpt ? (findCatalogItem(curOpt.value) || findCatalogItem(curOpt.textContent)) : null;
                if (curItem && !isItemUnlocked(curItem)) {
                    const fallbackOpt = Array.from(sel.options).find(o => !o.disabled && !findCatalogItem(o.value));
                    if (fallbackOpt) sel.value = fallbackOpt.value;
                }

                // Attach hard change-blocker so Android WebView cannot select disabled options
                if (!sel.dataset.vxLockBound) {
                    sel.dataset.vxLockBound = '1';
                    sel.addEventListener('change', function() {
                        const chosen = sel.selectedOptions && sel.selectedOptions[0];
                        const chosenItem = chosen ? (findCatalogItem(chosen.value) || findCatalogItem(chosen.textContent)) : null;
                        if (chosenItem && !isItemUnlocked(chosenItem)) {
                            const fallbackOpt = Array.from(sel.options).find(o => !o.disabled && !findCatalogItem(o.value));
                            if (fallbackOpt) sel.value = fallbackOpt.value;
                            alert('🔒 ' + chosenItem.name + ' is LOCKED! Earn ' + chosenItem.cost.toLocaleString() + ' CR in combat and unlock it in the Armory Store.');
                        }
                        if (typeof saveSquadLoadout === 'function') saveSquadLoadout();
                    });
                }
            });

            // 2. Also lock any Store / Vault buttons on the page that show EQUIP / UNLOCKED for unpurchased APEX/ULT items
            document.querySelectorAll('button').forEach(btn => {
                if (btn.dataset.vxVaultBtn === '1') return;
                const txt = (btn.textContent || '').trim();
                const parentTxt = btn.parentElement ? (btn.parentElement.textContent || '') : '';
                const item = findCatalogItem(txt) || findCatalogItem(parentTxt);
                if (!item) return;
                if (!isItemUnlocked(item) && /equip|unlocked|owned|installed/i.test(txt)) {
                    btn.textContent = '🔒 BUY (' + item.cost.toLocaleString() + ' CR)';
                    btn.style.background = '#2a1515';
                    btn.style.color = '#ff6666';
                    btn.style.border = '1px solid #ff4444';
                    btn.onclick = function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        window.vxBuyLockedGear(item.key);
                    };
                }
            });
        } finally {
            applyingLocks = false;
        }
    }

    window.vxBuyLockedGear = async function(itemKey) {
        const item = LOCKED_CATALOG.find(g => g.key === itemKey);
        if (!item || isItemUnlocked(item)) return;
        let credits = parseInt(localStorage.getItem('nt_credits') || '100', 10);
        if (credits < item.cost) {
            alert('INSUFFICIENT CREDITS: ' + item.name + ' costs ' + item.cost.toLocaleString() + ' CR (Balance: ' + credits.toLocaleString() + ' CR).');
            return;
        }
        credits -= item.cost;
        localStorage.setItem('nt_credits', String(credits));
        const unlocked = getUnlockedKeys();
        if (!unlocked.includes(item.key)) unlocked.push(item.key);
        localStorage.setItem('nt_unlocked_items', JSON.stringify(unlocked));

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

        enforceAllLocks();
        alert('UNLOCKED: ' + item.name + ' is now ready in your Drop Pods!');
    };

    // Observe DOM mutations so if refreshArmoryUI() rebuilds any dropdowns or store rows, locks re-apply immediately
    const observer = new MutationObserver(() => enforceAllLocks());
    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    }

    enforceAllLocks();
    document.addEventListener('DOMContentLoaded', enforceAllLocks);
    setTimeout(enforceAllLocks, 200);
    setTimeout(enforceAllLocks, 800);
    setTimeout(enforceAllLocks, 1600);
})();
<\/script>
`;

['index.html', 'armory.html'].forEach(file => {
    let p = fs.existsSync('www/' + file) ? 'www/' + file : file;
    if (!fs.existsSync(p)) return;
    let html = fs.readFileSync(p, 'utf8');

    // Diagnostic log: show all <select> IDs found in index.html
    if (file === 'index.html') {
        const selects = [...html.matchAll(/<select[^>]*>/gi)].map(m => m[0]);
        console.log('  Detected <select> elements in index.html:', selects.join(' | '));
    }

    // Neutralize any remaining auto-founder flags in inline scripts
    html = html
        .replace(/nt_founder_unlocked/g, 'nt_disabled_legacy_founder')
        .replace(/isFounderDevice\s*=\s*true/g, 'isFounderDevice = false')
        .replace(/const\s+isFounder\s*=\s*true/g, 'const isFounder = false')
        .replace(/let\s+isFounder\s*=\s*true/g, 'let isFounder = false');

    // Remove previous lock enforcer versions & inject the new MutationObserver hard lock enforcer
    html = html.replace(/<script id="vx-hard-lock-enforcer">[\s\S]*?<\/script>\s*/g, '');
    html = html.replace(/<script>\s*\(function enforcePublicEconomyLocks\(\)[\s\S]*?<\/script>\s*/g, '');
    html = html.replace(/<\/body>/i, hardLockScript + '\n</body>');

    saveBoth(file, html);
});
