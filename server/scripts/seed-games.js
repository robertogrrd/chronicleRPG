const mongoose = require('mongoose');
const Game = require('../models/Game');
require('dotenv').config();

const supportedGames = [
  {
    name: 'Cyberpunk 2077',
    slug: 'cyberpunk-2077',
    description: 'An open-world, action-adventure story set in Night City, a megalopolis obsessed with power, glamour and body modification.',
    genre: 'Action RPG',
    developer: 'CD Projekt Red',
    publisher: 'CD Projekt',
    releaseDate: new Date('2020-12-10'),
    moddingSupport: 'Full',
    commonPaths: [
      {
        platform: 'Steam',
        path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077',
        isDefault: true
      },
      {
        platform: 'GOG',
        path: 'C:\\Program Files (x86)\\GOG Galaxy\\Games\\Cyberpunk 2077',
        isDefault: false
      },
      {
        platform: 'Epic',
        path: 'C:\\Program Files\\Epic Games\\Cyberpunk2077',
        isDefault: false
      }
    ],
    moddingRequirements: [
      {
        name: 'Cyber Engine Tweaks',
        description: 'Scripting and modding framework for Cyberpunk 2077',
        isRequired: true,
        downloadUrl: 'https://github.com/yamashi/CyberEngineTweaks/releases',
        version: '1.25.0'
      },
      {
        name: 'Red4ext',
        description: 'Script extender for Cyberpunk 2077',
        isRequired: true,
        downloadUrl: 'https://github.com/WolvenKit/Red4ext/releases',
        version: '1.12.0'
      },
      {
        name: 'ArchiveXL',
        description: 'Archive modification tool for custom assets',
        isRequired: false,
        downloadUrl: 'https://github.com/psiberx/cp2077-archive-xl/releases',
        version: '1.5.0'
      }
    ],
    supportedModTypes: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content'],
    moddingInfo: {
      modFolder: 'mods',
      pluginFolder: 'bin\\x64\\plugins',
      scriptFolder: 'r6\\scripts',
      configFile: 'r6\\config\\cyber_engine_tweaks.ini',
      loadOrderFile: 'mods\\loadorder.txt'
    },
    icon: '/images/games/cyberpunk-2077.png',
    banner: '/images/games/cyberpunk-2077-banner.jpg',
    website: 'https://www.cyberpunk.net/',
    steamAppId: '1091500',
    gogId: '1207664661',
    epicId: 'Cyberpunk2077'
  },
  {
    name: 'Baldur\'s Gate 3',
    slug: 'baldurs-gate-3',
    description: 'A next-generation RPG set in the world of Dungeons & Dragons.',
    genre: 'CRPG',
    developer: 'Larian Studios',
    publisher: 'Larian Studios',
    releaseDate: new Date('2023-08-03'),
    moddingSupport: 'Full',
    commonPaths: [
      {
        platform: 'Steam',
        path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Baldurs Gate 3',
        isDefault: true
      },
      {
        platform: 'GOG',
        path: 'C:\\Program Files (x86)\\GOG Galaxy\\Games\\Baldurs Gate 3',
        isDefault: false
      }
    ],
    moddingRequirements: [
      {
        name: 'BG3 Mod Manager',
        description: 'Official mod manager for Baldur\'s Gate 3',
        isRequired: true,
        downloadUrl: 'https://github.com/LaughingLeader/BG3ModManager/releases',
        version: '1.0.0'
      }
    ],
    supportedModTypes: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content'],
    moddingInfo: {
      modFolder: 'Data\\Mods',
      pluginFolder: 'Data\\Public',
      scriptFolder: 'Data\\Scripts',
      configFile: 'Data\\Mods\\modsettings.lsx',
      loadOrderFile: 'Data\\Mods\\loadorder.txt'
    },
    icon: '/images/games/baldurs-gate-3.png',
    banner: '/images/games/baldurs-gate-3-banner.jpg',
    website: 'https://baldursgate3.game/',
    steamAppId: '1086940',
    gogId: '1207664661'
  },
  {
    name: 'The Elder Scrolls V: Skyrim',
    slug: 'skyrim',
    description: 'An action role-playing video game developed by Bethesda Game Studios.',
    genre: 'Action RPG',
    developer: 'Bethesda Game Studios',
    publisher: 'Bethesda Softworks',
    releaseDate: new Date('2011-11-11'),
    moddingSupport: 'Full',
    commonPaths: [
      {
        platform: 'Steam',
        path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Skyrim',
        isDefault: true
      },
      {
        platform: 'Steam',
        path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Skyrim Special Edition',
        isDefault: false
      }
    ],
    moddingRequirements: [
      {
        name: 'SKSE64',
        description: 'Skyrim Script Extender for Special Edition',
        isRequired: true,
        downloadUrl: 'https://skse.silverlock.org/',
        version: '2.2.3'
      },
      {
        name: 'Mod Organizer 2',
        description: 'Advanced mod manager for Bethesda games',
        isRequired: false,
        downloadUrl: 'https://github.com/ModOrganizer2/modorganizer/releases',
        version: '2.4.4'
      }
    ],
    supportedModTypes: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content'],
    moddingInfo: {
      modFolder: 'Data',
      pluginFolder: 'Data',
      scriptFolder: 'Data\\Scripts',
      configFile: 'Data\\Skyrim.ini',
      loadOrderFile: 'Data\\plugins.txt'
    },
    icon: '/images/games/skyrim.png',
    banner: '/images/games/skyrim-banner.jpg',
    website: 'https://elderscrolls.bethesda.net/skyrim',
    steamAppId: '72850',
    gogId: '1207664661'
  },
  {
    name: 'Fallout 4',
    slug: 'fallout-4',
    description: 'An action role-playing game developed by Bethesda Game Studios.',
    genre: 'Action RPG',
    developer: 'Bethesda Game Studios',
    publisher: 'Bethesda Softworks',
    releaseDate: new Date('2015-11-10'),
    moddingSupport: 'Full',
    commonPaths: [
      {
        platform: 'Steam',
        path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Fallout 4',
        isDefault: true
      }
    ],
    moddingRequirements: [
      {
        name: 'F4SE',
        description: 'Fallout 4 Script Extender',
        isRequired: true,
        downloadUrl: 'https://f4se.silverlock.org/',
        version: '0.6.23'
      }
    ],
    supportedModTypes: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content'],
    moddingInfo: {
      modFolder: 'Data',
      pluginFolder: 'Data',
      scriptFolder: 'Data\\Scripts',
      configFile: 'Data\\Fallout4.ini',
      loadOrderFile: 'Data\\plugins.txt'
    },
    icon: '/images/games/fallout-4.png',
    banner: '/images/games/fallout-4-banner.jpg',
    website: 'https://fallout.bethesda.net/',
    steamAppId: '377160',
    gogId: '1207664661'
  },
  {
    name: 'Divinity: Original Sin 2',
    slug: 'divinity-original-sin-2',
    description: 'A tactical RPG that features turn-based combat and a strong emphasis on player choice.',
    genre: 'CRPG',
    developer: 'Larian Studios',
    publisher: 'Larian Studios',
    releaseDate: new Date('2017-09-14'),
    moddingSupport: 'Partial',
    commonPaths: [
      {
        platform: 'Steam',
        path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Divinity Original Sin 2',
        isDefault: true
      }
    ],
    moddingRequirements: [
      {
        name: 'Divinity Mod Manager',
        description: 'Official mod manager for Divinity: Original Sin 2',
        isRequired: true,
        downloadUrl: 'https://github.com/LaughingLeader/DivinityModManager/releases',
        version: '1.0.0'
      }
    ],
    supportedModTypes: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content'],
    moddingInfo: {
      modFolder: 'Data\\Mods',
      pluginFolder: 'Data\\Public',
      scriptFolder: 'Data\\Scripts',
      configFile: 'Data\\Mods\\modsettings.lsx',
      loadOrderFile: 'Data\\Mods\\loadorder.txt'
    },
    icon: '/images/games/divinity-original-sin-2.png',
    banner: '/images/games/divinity-original-sin-2-banner.jpg',
    website: 'https://divinity.game/',
    steamAppId: '435150',
    gogId: '1207664661'
  },
  {
    name: 'Pathfinder: Wrath of the Righteous',
    slug: 'pathfinder-wrath-of-the-righteous',
    description: 'A CRPG based on the Pathfinder tabletop roleplaying game.',
    genre: 'CRPG',
    developer: 'Owlcat Games',
    publisher: 'Owlcat Games',
    releaseDate: new Date('2021-09-02'),
    moddingSupport: 'Partial',
    commonPaths: [
      {
        platform: 'Steam',
        path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Pathfinder Wrath Of The Righteous',
        isDefault: true
      }
    ],
    moddingRequirements: [
      {
        name: 'Unity Mod Manager',
        description: 'Mod manager for Unity-based games',
        isRequired: true,
        downloadUrl: 'https://github.com/newman55/unity-mod-manager/releases',
        version: '0.25.0'
      }
    ],
    supportedModTypes: ['Scripts', 'Assets', 'Textures', 'Models', 'Audio', 'UI', 'Gameplay', 'Content'],
    moddingInfo: {
      modFolder: 'Mods',
      pluginFolder: 'Mods',
      scriptFolder: 'Mods\\Scripts',
      configFile: 'Mods\\config.json',
      loadOrderFile: 'Mods\\loadorder.txt'
    },
    icon: '/images/games/pathfinder-wotr.png',
    banner: '/images/games/pathfinder-wotr-banner.jpg',
    website: 'https://wrath.owlcatgames.com/',
    steamAppId: '1184370',
    gogId: '1207664661'
  }
];

async function seedGames() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chronicle-rpg');
    console.log('Connected to MongoDB');

    // Clear existing games
    await Game.deleteMany({});
    console.log('Cleared existing games');

    // Insert new games
    const insertedGames = await Game.insertMany(supportedGames);
    console.log(`Inserted ${insertedGames.length} games:`);
    
    insertedGames.forEach(game => {
      console.log(`- ${game.name} (${game.slug})`);
    });

    console.log('\nGames seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding games:', error);
    process.exit(1);
  }
}

// Run the seed function
seedGames();
