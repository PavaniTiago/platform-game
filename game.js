// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800;
canvas.height = 600;

// Game state
let gameState = 'menu'; // menu, playing, levelup, boss, victory, gameover
let currentTheme = 'day';
let currentStage = 1;
let keys = {};

// Player
const player = {
    x: 100,
    y: 400,
    width: 30,
    height: 40,
    velocityX: 0,
    velocityY: 0,
    speed: 5,
    jumpPower: 12,
    onGround: false,
    health: 100,
    maxHealth: 100,
    xp: 0,
    xpToLevel: 100,
    level: 1,
    gold: 0,
    damage: 10,
    attacking: false,
    attackCooldown: 0,
    direction: 1 // 1 = right, -1 = left
};

// Platforms
let platforms = [];

// Enemies
let enemies = [];

// Experience orbs
let xpOrbs = [];

// Particles
let particles = [];

// Boss
let boss = null;

// Colors based on theme
const themes = {
    day: {
        sky: '#87CEEB',
        ground: '#8B4513',
        platform: '#654321',
        player: '#4169E1',
        enemy: '#DC143C',
        xpOrb: '#FFD700',
        boss: '#8B008B'
    },
    night: {
        sky: '#1e1e3e',
        ground: '#3a3a5a',
        platform: '#4a4a6a',
        player: '#87CEEB',
        enemy: '#FF6B6B',
        xpOrb: '#FFD700',
        boss: '#DA70D6'
    }
};

// Event Listeners
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;

    if (e.key === ' ' && player.onGround && gameState === 'playing') {
        player.velocityY = -player.jumpPower;
        player.onGround = false;
    }

    if ((e.key === 'x' || e.key === 'X') && gameState === 'playing' && player.attackCooldown === 0) {
        player.attacking = true;
        player.attackCooldown = 30;
        checkAttackHit();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Menu buttons
document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('day-theme').addEventListener('click', () => setTheme('day'));
document.getElementById('night-theme').addEventListener('click', () => setTheme('night'));
document.getElementById('fight-btn').addEventListener('click', startBossFight);
document.getElementById('next-level-btn').addEventListener('click', nextStage);
document.getElementById('restart-btn').addEventListener('click', restartGame);

// Upgrade buttons
document.querySelectorAll('.upgrade-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const upgrade = e.target.dataset.upgrade;
        applyUpgrade(upgrade);
    });
});

function setTheme(theme) {
    currentTheme = theme;
    document.body.className = theme + '-theme';
    document.querySelectorAll('.theme-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(theme + '-theme').classList.add('active');
}

function startGame() {
    gameState = 'playing';
    document.getElementById('menu-screen').classList.add('hidden');
    resetPlayer();
    generateLevel();
    gameLoop();
}

function resetPlayer() {
    player.x = 100;
    player.y = 400;
    player.velocityX = 0;
    player.velocityY = 0;
    player.health = player.maxHealth;
    player.xp = 0;
    player.level = 1;
    player.gold = 0;
    player.damage = 10;
    player.speed = 5;
    currentStage = 1;
}

function generateLevel() {
    platforms = [];
    enemies = [];
    xpOrbs = [];
    particles = [];
    boss = null;

    // Ground
    platforms.push({ x: 0, y: 550, width: 800, height: 50 });

    // Generate structured platforms with better progression
    const levels = 4; // Number of vertical levels
    const platformsPerLevel = 3;

    for (let level = 0; level < levels; level++) {
        const y = 450 - (level * 100); // Evenly spaced vertically

        for (let i = 0; i < platformsPerLevel; i++) {
            const x = 100 + (i * 250) + (Math.random() * 50 - 25); // Spread horizontally with small variation
            const width = 120 + Math.random() * 60;

            platforms.push({
                x: Math.max(0, Math.min(x, 800 - width)), // Keep within bounds
                y: y,
                width: width,
                height: 20
            });
        }
    }

    // Add some random platforms for variety
    const extraPlatforms = 2 + currentStage;
    for (let i = 0; i < extraPlatforms; i++) {
        platforms.push({
            x: Math.random() * 600,
            y: 200 + Math.random() * 250,
            width: 100 + Math.random() * 80,
            height: 20
        });
    }

    // Generate enemies on platforms (skip ground)
    const enemyCount = 3 + currentStage;
    for (let i = 0; i < enemyCount; i++) {
        const platform = platforms[1 + Math.floor(Math.random() * (platforms.length - 1))]; // Skip ground
        enemies.push({
            x: platform.x + Math.random() * (platform.width - 30),
            y: platform.y - 40,
            width: 30,
            height: 40,
            health: 20 + currentStage * 10,
            maxHealth: 20 + currentStage * 10,
            speed: 1 + currentStage * 0.2,
            direction: Math.random() > 0.5 ? 1 : -1,
            xpValue: 20 + currentStage * 5
        });
    }
}

function generateBoss() {
    const bossData = {
        1: { name: 'Slime Gigante', health: 80, damage: 8, speed: 1 },
        2: { name: 'Cavaleiro Sombrio', health: 120, damage: 10, speed: 1.2 },
        3: { name: 'Dragão Ancião', health: 180, damage: 15, speed: 1.5 },
    };

    const data = bossData[Math.min(currentStage, 3)] || bossData[3];

    boss = {
        x: 600,
        y: 400,
        width: 60,
        height: 80,
        health: data.health,
        maxHealth: data.health,
        damage: data.damage,
        speed: data.speed,
        direction: -1,
        attackCooldown: 0,
        name: data.name
    };
}

function startBossFight() {
    document.getElementById('boss-screen').classList.add('hidden');
    gameState = 'playing';
    platforms = [];
    enemies = [];
    xpOrbs = [];

    // Boss arena - Better platform layout
    platforms.push({ x: 0, y: 550, width: 800, height: 50 }); // Ground
    platforms.push({ x: 50, y: 450, width: 200, height: 20 }); // Lower left
    platforms.push({ x: 550, y: 450, width: 200, height: 20 }); // Lower right
    platforms.push({ x: 300, y: 350, width: 200, height: 20 }); // Middle
    platforms.push({ x: 100, y: 250, width: 150, height: 20 }); // Upper left
    platforms.push({ x: 550, y: 250, width: 150, height: 20 }); // Upper right

    generateBoss();
    player.x = 100;
    player.y = 450;
    player.health = player.maxHealth; // Restore health for boss fight
}

function nextStage() {
    currentStage++;
    document.getElementById('victory-screen').classList.add('hidden');

    // Restore player health when advancing stages
    player.health = player.maxHealth;
    player.x = 100;
    player.y = 400;

    // Check if should show boss
    if (currentStage % 3 === 0) {
        showBossScreen();
    } else {
        gameState = 'playing';
        generateLevel();
    }
}

function showBossScreen() {
    gameState = 'boss';
    const bossNames = ['Slime Gigante', 'Cavaleiro Sombrio', 'Dragão Ancião'];
    const bossName = bossNames[Math.min(Math.floor(currentStage / 3) - 1, 2)];
    document.getElementById('boss-name').textContent = `Você está prestes a enfrentar: ${bossName}!`;
    document.getElementById('boss-screen').classList.remove('hidden');
}

function restartGame() {
    document.getElementById('game-over-screen').classList.add('hidden');
    document.getElementById('menu-screen').classList.remove('hidden');
    gameState = 'menu';
}

function checkLevelUp() {
    if (player.xp >= player.xpToLevel) {
        player.level++;
        player.xp -= player.xpToLevel;
        player.xpToLevel = Math.floor(player.xpToLevel * 1.5);

        gameState = 'levelup';
        document.getElementById('new-level').textContent = player.level;
        document.getElementById('level-up-screen').classList.remove('hidden');
    }
}

function applyUpgrade(type) {
    switch(type) {
        case 'health':
            player.maxHealth += 20;
            player.health = player.maxHealth;
            break;
        case 'damage':
            player.damage += 5;
            break;
        case 'speed':
            player.speed += 0.5;
            break;
    }

    document.getElementById('level-up-screen').classList.add('hidden');

    // Check if all enemies are defeated, if so advance to next stage
    if (enemies.length === 0 && !boss) {
        nextStage();
    } else {
        gameState = 'playing';
    }
}

function checkAttackHit() {
    const attackRange = 50;
    const attackX = player.x + (player.direction === 1 ? player.width : -attackRange);

    // Check enemies
    enemies.forEach((enemy, index) => {
        if (Math.abs(enemy.x - attackX) < attackRange && Math.abs(enemy.y - player.y) < 50) {
            enemy.health -= player.damage;
            createHitParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);

            if (enemy.health <= 0) {
                dropXPOrb(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.xpValue);
                enemies.splice(index, 1);

                // Check if all enemies defeated
                checkStageComplete();
            }
        }
    });

    // Check boss
    if (boss) {
        const bossCenter = boss.x + boss.width / 2;
        const playerCenter = player.x + player.width / 2;

        if (Math.abs(bossCenter - playerCenter) < 80 && Math.abs(boss.y - player.y) < 60) {
            boss.health -= player.damage;
            createHitParticles(boss.x + boss.width / 2, boss.y + boss.height / 2);

            if (boss.health <= 0) {
                defeatBoss();
            }
        }
    }
}

function checkStageComplete() {
    // Only advance if all enemies defeated and no boss present
    if (enemies.length === 0 && !boss && gameState === 'playing') {
        setTimeout(() => {
            nextStage();
        }, 1000); // Small delay to collect remaining XP
    }
}

function dropXPOrb(x, y, value) {
    xpOrbs.push({ x, y, value, width: 15, height: 15 });
}

function createHitParticles(x, y) {
    for (let i = 0; i < 10; i++) {
        particles.push({
            x, y,
            velocityX: (Math.random() - 0.5) * 6,
            velocityY: (Math.random() - 0.5) * 6,
            life: 30,
            maxLife: 30
        });
    }
}

function defeatBoss() {
    const treasureGold = 100 * currentStage;
    const treasureXP = 200 * currentStage;

    player.gold += treasureGold;
    player.xp += treasureXP;

    checkLevelUp();

    gameState = 'victory';

    const treasureItems = document.getElementById('treasure-items');
    treasureItems.innerHTML = `
        <div class="treasure-item">💰 ${treasureGold} Ouro</div>
        <div class="treasure-item">⭐ ${treasureXP} XP</div>
        <div class="treasure-item">🗡️ Item Especial (Armazenado)</div>
    `;

    document.getElementById('victory-screen').classList.remove('hidden');
}

function updatePlayer() {
    // Horizontal movement
    if (keys['ArrowLeft']) {
        player.velocityX = -player.speed;
        player.direction = -1;
    } else if (keys['ArrowRight']) {
        player.velocityX = player.speed;
        player.direction = 1;
    } else {
        player.velocityX = 0;
    }

    // Gravity
    player.velocityY += 0.5;

    // Update position
    player.x += player.velocityX;
    player.y += player.velocityY;

    // Collision with platforms
    player.onGround = false;
    platforms.forEach(platform => {
        if (player.x < platform.x + platform.width &&
            player.x + player.width > platform.x &&
            player.y < platform.y + platform.height &&
            player.y + player.height > platform.y) {

            if (player.velocityY > 0 && player.y + player.height - player.velocityY <= platform.y) {
                player.y = platform.y - player.height;
                player.velocityY = 0;
                player.onGround = true;
            }
        }
    });

    // Screen boundaries
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

    // Fall off screen
    if (player.y > canvas.height) {
        gameOver();
    }

    // Collect XP orbs
    xpOrbs.forEach((orb, index) => {
        if (Math.abs(player.x - orb.x) < 30 && Math.abs(player.y - orb.y) < 30) {
            player.xp += orb.value;
            xpOrbs.splice(index, 1);
            checkLevelUp();
        }
    });

    // Attack cooldown
    if (player.attackCooldown > 0) {
        player.attackCooldown--;
        if (player.attackCooldown === 0) {
            player.attacking = false;
        }
    }
}

function updateEnemies() {
    enemies.forEach(enemy => {
        enemy.x += enemy.speed * enemy.direction;

        // Change direction at edges
        let onPlatform = false;
        platforms.forEach(platform => {
            if (enemy.x + enemy.width > platform.x &&
                enemy.x < platform.x + platform.width &&
                enemy.y + enemy.height >= platform.y &&
                enemy.y + enemy.height <= platform.y + 10) {
                onPlatform = true;
            }
        });

        if (!onPlatform || enemy.x < 0 || enemy.x + enemy.width > canvas.width) {
            enemy.direction *= -1;
        }

        // Check collision with player
        if (Math.abs(player.x - enemy.x) < 30 && Math.abs(player.y - enemy.y) < 40) {
            player.health -= 0.5;
            if (player.health <= 0) {
                gameOver();
            }
        }
    });
}

function updateBoss() {
    if (!boss) return;

    // Follow player
    if (player.x < boss.x) {
        boss.x -= boss.speed;
        boss.direction = -1;
    } else {
        boss.x += boss.speed;
        boss.direction = 1;
    }

    // Attack player
    const bossCenter = boss.x + boss.width / 2;
    const playerCenter = player.x + player.width / 2;

    if (Math.abs(bossCenter - playerCenter) < 50 && Math.abs(boss.y - player.y) < 50) {
        if (boss.attackCooldown === 0) {
            player.health -= boss.damage;
            boss.attackCooldown = 90; // Slower attack rate
            if (player.health <= 0) {
                gameOver();
            }
        }
    }

    if (boss.attackCooldown > 0) {
        boss.attackCooldown--;
    }
}

function updateParticles() {
    particles.forEach((particle, index) => {
        particle.x += particle.velocityX;
        particle.y += particle.velocityY;
        particle.life--;

        if (particle.life <= 0) {
            particles.splice(index, 1);
        }
    });
}

function gameOver() {
    gameState = 'gameover';
    document.getElementById('final-level').textContent = currentStage;
    document.getElementById('final-gold').textContent = player.gold;
    document.getElementById('game-over-screen').classList.remove('hidden');
}

function draw() {
    // Clear canvas
    ctx.fillStyle = themes[currentTheme].sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw platforms
    ctx.fillStyle = themes[currentTheme].platform;
    platforms.forEach(platform => {
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Platform decoration
        ctx.strokeStyle = themes[currentTheme].ground;
        ctx.lineWidth = 2;
        ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);
    });

    // Draw XP orbs
    xpOrbs.forEach(orb => {
        ctx.fillStyle = themes[currentTheme].xpOrb;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.width / 2, 0, Math.PI * 2);
        ctx.fill();

        // Glow effect
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.5)';
        ctx.lineWidth = 3;
        ctx.stroke();
    });

    // Draw enemies
    ctx.fillStyle = themes[currentTheme].enemy;
    enemies.forEach(enemy => {
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);

        // Eyes
        ctx.fillStyle = 'white';
        ctx.fillRect(enemy.x + 8, enemy.y + 10, 5, 5);
        ctx.fillRect(enemy.x + 17, enemy.y + 10, 5, 5);

        // Health bar
        drawHealthBar(enemy.x, enemy.y - 10, enemy.width, enemy.health, enemy.maxHealth);
    });

    // Draw boss
    if (boss) {
        ctx.fillStyle = themes[currentTheme].boss;
        ctx.fillRect(boss.x, boss.y, boss.width, boss.height);

        // Boss details
        ctx.fillStyle = 'red';
        ctx.fillRect(boss.x + 15, boss.y + 20, 10, 10);
        ctx.fillRect(boss.x + 35, boss.y + 20, 10, 10);

        // Boss health bar
        drawHealthBar(boss.x, boss.y - 15, boss.width, boss.health, boss.maxHealth, true);

        // Boss name
        ctx.fillStyle = 'white';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(boss.name, boss.x + boss.width / 2, boss.y - 25);
    }

    // Draw player
    ctx.fillStyle = themes[currentTheme].player;
    ctx.fillRect(player.x, player.y, player.width, player.height);

    // Player eyes
    ctx.fillStyle = 'white';
    const eyeOffset = player.direction === 1 ? 5 : 0;
    ctx.fillRect(player.x + 8 + eyeOffset, player.y + 10, 4, 4);
    ctx.fillRect(player.x + 18 + eyeOffset, player.y + 10, 4, 4);

    // Attack animation
    if (player.attacking) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        const attackX = player.x + (player.direction === 1 ? player.width : -40);
        ctx.fillRect(attackX, player.y + 10, 40, 20);
    }

    // Draw particles
    particles.forEach(particle => {
        const alpha = particle.life / particle.maxLife;
        ctx.fillStyle = `rgba(255, 100, 100, ${alpha})`;
        ctx.fillRect(particle.x, particle.y, 4, 4);
    });

    // Update HUD
    updateHUD();
}

function drawHealthBar(x, y, width, health, maxHealth, isBoss = false) {
    const barHeight = isBoss ? 10 : 5;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(x, y, width, barHeight);

    ctx.fillStyle = health > maxHealth * 0.5 ? '#4CAF50' : health > maxHealth * 0.25 ? '#FFA500' : '#FF4444';
    ctx.fillRect(x, y, (health / maxHealth) * width, barHeight);

    ctx.strokeStyle = 'white';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, barHeight);
}

function updateHUD() {
    document.getElementById('health-bar').style.width = (player.health / player.maxHealth * 100) + '%';
    document.getElementById('health-text').textContent = `${Math.max(0, Math.floor(player.health))}/${player.maxHealth}`;

    document.getElementById('xp-bar').style.width = (player.xp / player.xpToLevel * 100) + '%';
    document.getElementById('xp-text').textContent = `${player.xp}/${player.xpToLevel}`;

    document.getElementById('level').textContent = currentStage;
    document.getElementById('player-level').textContent = player.level;
    document.getElementById('gold').textContent = player.gold;
}

function gameLoop() {
    if (gameState === 'playing') {
        updatePlayer();
        updateEnemies();
        updateBoss();
        updateParticles();
    }

    draw();
    requestAnimationFrame(gameLoop);
}

// Initialize theme
setTheme('day');
