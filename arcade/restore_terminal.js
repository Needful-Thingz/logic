const fs = require('fs');

// 1. Ensure www/arena.html has the Endless Horde (Danger Room Arena) code before we replace index.html
if (fs.existsSync('www/index.html')) {
    const idxContent = fs.readFileSync('www/index.html', 'utf8');
    if (idxContent.includes('Danger Room Arena')) {
        fs.writeFileSync('www/arena.html', idxContent, 'utf8');
        fs.writeFileSync('arena.html', idxContent, 'utf8');
        console.log('Saved Endless Horde mode into www/arena.html');
    }
}

// 2. Patch armoryTerminal.js so Supabase and all mode buttons (Campaign, Drop Zone PvP, Endless Horde) work cleanly
['www/armoryTerminal.js', 'armoryTerminal.js'].forEach(p => {
    if (!fs.existsSync(p)) return;
    let code = fs.readFileSync(p, 'utf8');

    // Align supabase variable if needed
    if (!code.includes('const supabase =') && !code.includes('var supabase =')) {
        code = "const supabase = window.supabaseClient || (window.supabase && typeof supabaseUrl !== 'undefined' ? window.supabase.createClient(supabaseUrl, supabaseKey) : null);\n" + code;
    }

    // Ensure Drop Zone button routes to battleroyale.html if Proving Grounds is clicked or missing
    if (!code.includes('battleroyale.html')) {
        code = code.replace(
            "this.joinMatchmakingQueue()",
            "(window.location.href = 'battleroyale.html')"
        );
    }

    fs.writeFileSync(p, code, 'utf8');
    console.log('Patched ' + p);
});

// 3. Copy armory.html to index.html so the app boots directly into the Armory Terminal
if (fs.existsSync('www/armory.html')) {
    let armoryHtml = fs.readFileSync('www/armory.html', 'utf8');
    fs.writeFileSync('www/index.html', armoryHtml, 'utf8');
    fs.writeFileSync('index.html', armoryHtml, 'utf8');
    console.log('Set Armory Terminal (armory.html) as main boot screen (www/index.html)');
}
