const mongoose = require('mongoose');
const Mod = require('../models/Mod');
const Game = require('../models/Game');
require('dotenv').config();

async function seedMods() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chronicle-rpg');
    console.log('Connected to MongoDB');

    // Get the first game for reference
    const cyberpunkGame = await Game.findOne({ slug: 'cyberpunk-2077' });
    const skyrimGame = await Game.findOne({ slug: 'skyrim' });
    const bg3Game = await Game.findOne({ slug: 'baldurs-gate-3' });
    const falloutGame = await Game.findOne({ slug: 'fallout-4' });

    if (!cyberpunkGame || !skyrimGame || !bg3Game || !falloutGame) {
      console.error('Required games not found. Please run seed-games.js first.');
      process.exit(1);
    }

    const sampleMods = [
      {
        name: 'cyberpunk-enhanced-graphics',
        displayName: 'Cyberpunk Enhanced Graphics',
        description: 'High-quality texture pack and lighting improvements for Cyberpunk 2077',
        version: '2.1.0',
        author: 'GraphicsMaster',
        gameId: cyberpunkGame._id,
        category: 'Visual',
        modType: 'Textures',
        installationPath: '/mods/cyberpunk-enhanced-graphics',
        modFolder: 'cyberpunk-enhanced-graphics',
        files: [
          {
            path: 'textures/enhanced_lighting.dds',
            type: 'File',
            size: 1024000,
            lastModified: new Date()
          }
        ],
        dependencies: [],
        isEnabled: true,
        source: 'Nexus Mods',
        sourceUrl: 'https://www.nexusmods.com/cyberpunk2077/mods/1234',
        rating: 4.8,
        createdAt: new Date()
      },
      {
        name: 'skyrim-realistic-weather',
        displayName: 'Skyrim Realistic Weather',
        description: 'Dynamic weather system with realistic precipitation and atmospheric effects',
        version: '1.5.2',
        author: 'WeatherWizard',
        gameId: skyrimGame._id,
        category: 'Gameplay',
        modType: 'Scripts',
        installationPath: '/mods/skyrim-realistic-weather',
        modFolder: 'skyrim-realistic-weather',
        files: [
          {
            path: 'scripts/weather_system.pex',
            type: 'File',
            size: 512000,
            lastModified: new Date()
          }
        ],
        dependencies: [
          {
            name: 'SKSE64',
            version: '2.2.3',
            isRequired: true,
            isInstalled: false
          }
        ],
        isEnabled: true,
        source: 'Nexus Mods',
        sourceUrl: 'https://www.nexusmods.com/skyrim/mods/5678',
        rating: 4.6,
        createdAt: new Date()
      },
      {
        name: 'bg3-companion-ai',
        displayName: 'Baldur\'s Gate 3 Companion AI',
        description: 'Improved companion AI behavior and decision making',
        version: '1.2.1',
        author: 'AIEnhancer',
        gameId: bg3Game._id,
        category: 'Gameplay',
        modType: 'Scripts',
        installationPath: '/mods/bg3-companion-ai',
        modFolder: 'bg3-companion-ai',
        files: [
          {
            path: 'scripts/companion_ai.lua',
            type: 'File',
            size: 256000,
            lastModified: new Date()
          }
        ],
        dependencies: [
          {
            name: 'BG3 Mod Manager',
            version: '1.0.0',
            isRequired: true,
            isInstalled: false
          }
        ],
        isEnabled: true,
        source: 'Steam Workshop',
        sourceUrl: 'https://steamcommunity.com/sharedfiles/filedetails/?id=9012',
        rating: 4.7,
        createdAt: new Date()
      },
      {
        name: 'fallout4-settlement-builder',
        displayName: 'Fallout 4 Settlement Builder',
        description: 'Enhanced settlement building with new structures and automation',
        version: '3.0.0',
        author: 'BuilderPro',
        gameId: falloutGame._id,
        category: 'Content',
        modType: 'Mixed',
        installationPath: '/mods/fallout4-settlement-builder',
        modFolder: 'fallout4-settlement-builder',
        files: [
          {
            path: 'meshes/settlement_structures.nif',
            type: 'File',
            size: 1536000,
            lastModified: new Date()
          }
        ],
        dependencies: [
          {
            name: 'F4SE',
            version: '0.6.23',
            isRequired: true,
            isInstalled: false
          }
        ],
        isEnabled: true,
        source: 'Nexus Mods',
        sourceUrl: 'https://www.nexusmods.com/fallout4/mods/3456',
        rating: 4.9,
        createdAt: new Date()
      }
    ];

    // Clear existing mods
    await Mod.deleteMany({});
    console.log('Cleared existing mods');

    // Insert new mods
    const insertedMods = await Mod.insertMany(sampleMods);
    console.log(`Inserted ${insertedMods.length} mods:`);
    
    insertedMods.forEach(mod => {
      console.log(`- ${mod.displayName} (${mod.name})`);
    });

    console.log('\nMods seeded successfully!');
    console.log('Note: Mod profiles require a user ID and will be created when users register');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding mods:', error);
    process.exit(1);
  }
}

// Run the seed function
seedMods();
