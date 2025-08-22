const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class CharacterOptimizer {
  constructor() {
    this.supportedGameTypes = {
      'rpg': ['Skyrim', 'Fallout 4', 'Witcher 3', 'Cyberpunk 2077', 'Baldur\'s Gate 3', 'Divinity: Original Sin 2'],
      'mmo': ['World of Warcraft', 'Final Fantasy XIV', 'Elder Scrolls Online', 'Black Desert Online', 'Lost Ark'],
      'action': ['Dark Souls', 'Elden Ring', 'Monster Hunter', 'Nioh', 'Sekiro'],
      'strategy': ['XCOM 2', 'Fire Emblem', 'Disgaea', 'Final Fantasy Tactics', 'Tactics Ogre'],
      'sandbox': ['Minecraft', 'Terraria', 'Stardew Valley', 'No Man\'s Sky', 'Garry\'s Mod']
    };

    this.statCategories = {
      'combat': ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'],
      'rpg': ['HP', 'MP', 'Attack', 'Defense', 'Magic', 'Speed', 'Luck'],
      'mmo': ['Health', 'Mana', 'Attack Power', 'Spell Power', 'Critical Strike', 'Haste', 'Mastery'],
      'action': ['Vitality', 'Endurance', 'Strength', 'Dexterity', 'Intelligence', 'Faith', 'Arcane'],
      'strategy': ['HP', 'MP', 'Attack', 'Magic', 'Skill', 'Speed', 'Defense', 'Resistance']
    };

    this.gearSlots = {
      'weapon': ['Main Hand', 'Off Hand', 'Two-Handed'],
      'armor': ['Head', 'Chest', 'Hands', 'Legs', 'Feet'],
      'accessories': ['Necklace', 'Ring 1', 'Ring 2', 'Belt', 'Cloak'],
      'special': ['Artifact', 'Relic', 'Legendary Item']
    };
  }

  async optimizeCharacterBuild(description, gameType, gameName, userId) {
    try {
      console.log(`🤖 Character Optimizer: Creating build for ${gameName} (${gameType})`);
      console.log(`📝 User description: ${description}`);

      // Step 1: Analyze the user's description
      const buildAnalysis = await this.analyzeBuildDescription(description, gameType, gameName);
      
      // Step 2: Generate optimized stats
      const optimizedStats = await this.generateOptimizedStats(buildAnalysis);
      
      // Step 3: Generate gear recommendations
      const gearRecommendations = await this.generateGearRecommendations(buildAnalysis, optimizedStats);
      
      // Step 4: Create build summary and strategy
      const buildStrategy = await this.createBuildStrategy(buildAnalysis, optimizedStats, gearRecommendations);
      
      // Step 5: Generate build metadata
      const buildMetadata = await this.createBuildMetadata(buildAnalysis, optimizedStats, gearRecommendations, buildStrategy);

      console.log(`✅ Character Optimizer: Build created successfully`);

      return {
        success: true,
        buildId: buildMetadata.buildId,
        buildName: buildAnalysis.buildName,
        description: buildAnalysis.description,
        gameName: gameName,
        gameType: gameType,
        analysis: buildAnalysis,
        stats: optimizedStats,
        gear: gearRecommendations,
        strategy: buildStrategy,
        metadata: buildMetadata,
        exportUrl: `/api/characters/optimize/export/${buildMetadata.buildId}`
      };

    } catch (error) {
      console.error('❌ Character Optimizer Error:', error);
      throw new Error(`Failed to optimize character build: ${error.message}`);
    }
  }

  async analyzeBuildDescription(description, gameType, gameName) {
    const analysis = {
      buildType: this.determineBuildType(description),
      playstyle: this.analyzePlaystyle(description),
      specialization: this.identifySpecialization(description),
      difficulty: this.assessDifficulty(description),
      focus: this.identifyFocus(description),
      constraints: this.identifyConstraints(description)
    };

    // Generate build name and description
    analysis.buildName = this.generateBuildName(description, gameName);
    analysis.description = this.generateBuildDescription(description, analysis);
    
    return analysis;
  }

  determineBuildType(description) {
    const descLower = description.toLowerCase();
    
    if (descLower.includes('tank') || descLower.includes('defensive') || descLower.includes('survivability')) {
      return 'tank';
    } else if (descLower.includes('dps') || descLower.includes('damage') || descLower.includes('offensive')) {
      return 'dps';
    } else if (descLower.includes('support') || descLower.includes('healer') || descLower.includes('buff')) {
      return 'support';
    } else if (descLower.includes('hybrid') || descLower.includes('balanced') || descLower.includes('versatile')) {
      return 'hybrid';
    } else if (descLower.includes('stealth') || descLower.includes('assassin') || descLower.includes('rogue')) {
      return 'stealth';
    } else {
      return 'balanced';
    }
  }

  analyzePlaystyle(description) {
    const descLower = description.toLowerCase();
    const playstyles = [];
    
    if (descLower.includes('ranged') || descLower.includes('archer') || descLower.includes('mage')) {
      playstyles.push('Ranged');
    }
    if (descLower.includes('melee') || descLower.includes('warrior') || descLower.includes('close combat')) {
      playstyles.push('Melee');
    }
    if (descLower.includes('magic') || descLower.includes('spellcaster') || descLower.includes('wizard')) {
      playstyles.push('Magic');
    }
    if (descLower.includes('physical') || descLower.includes('martial') || descLower.includes('fighter')) {
      playstyles.push('Physical');
    }
    if (descLower.includes('stealth') || descLower.includes('sneak') || descLower.includes('assassin')) {
      playstyles.push('Stealth');
    }
    
    return playstyles.length > 0 ? playstyles : ['Balanced'];
  }

  identifySpecialization(description) {
    const descLower = description.toLowerCase();
    
    if (descLower.includes('fire') || descLower.includes('pyromancer')) {
      return 'Fire Magic';
    } else if (descLower.includes('ice') || descLower.includes('cryomancer')) {
      return 'Ice Magic';
    } else if (descLower.includes('lightning') || descLower.includes('storm')) {
      return 'Lightning Magic';
    } else if (descLower.includes('healing') || descLower.includes('restoration')) {
      return 'Healing';
    } else if (descLower.includes('necromancy') || descLower.includes('death')) {
      return 'Necromancy';
    } else if (descLower.includes('archery') || descLower.includes('bow')) {
      return 'Archery';
    } else if (descLower.includes('sword') || descLower.includes('blade')) {
      return 'Sword Mastery';
    } else if (descLower.includes('shield') || descLower.includes('defender')) {
      return 'Defense';
    } else {
      return 'Generalist';
    }
  }

  assessDifficulty(description) {
    const descLower = description.toLowerCase();
    const wordCount = description.split(' ').length;
    
    if (wordCount > 50 || descLower.includes('complex') || descLower.includes('advanced') || descLower.includes('expert')) {
      return 'expert';
    } else if (wordCount > 25 || descLower.includes('intermediate') || descLower.includes('moderate')) {
      return 'intermediate';
    } else {
      return 'beginner';
    }
  }

  identifyFocus(description) {
    const descLower = description.toLowerCase();
    const focuses = [];
    
    if (descLower.includes('survival') || descLower.includes('tank')) {
      focuses.push('Survivability');
    }
    if (descLower.includes('damage') || descLower.includes('dps')) {
      focuses.push('Damage Output');
    }
    if (descLower.includes('utility') || descLower.includes('versatility')) {
      focuses.push('Utility');
    }
    if (descLower.includes('speed') || descLower.includes('agility')) {
      focuses.push('Speed');
    }
    if (descLower.includes('critical') || descLower.includes('crit')) {
      focuses.push('Critical Hits');
    }
    if (descLower.includes('sustain') || descLower.includes('endurance')) {
      focuses.push('Sustain');
    }
    
    return focuses.length > 0 ? focuses : ['Balanced Performance'];
  }

  identifyConstraints(description) {
    const descLower = description.toLowerCase();
    const constraints = [];
    
    if (descLower.includes('low level') || descLower.includes('early game')) {
      constraints.push('Early Game');
    }
    if (descLower.includes('budget') || descLower.includes('cheap') || descLower.includes('affordable')) {
      constraints.push('Budget Friendly');
    }
    if (descLower.includes('solo') || descLower.includes('single player')) {
      constraints.push('Solo Play');
    }
    if (descLower.includes('group') || descLower.includes('team') || descLower.includes('party')) {
      constraints.push('Group Play');
    }
    if (descLower.includes('pvp') || descLower.includes('versus')) {
      constraints.push('PvP Focused');
    }
    if (descLower.includes('pve') || descLower.includes('dungeon') || descLower.includes('raid')) {
      constraints.push('PvE Focused');
    }
    
    return constraints;
  }

  generateBuildName(description, gameName) {
    const words = description.split(' ').slice(0, 3);
    const buildName = words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    return `${buildName} Build for ${gameName}`;
  }

  generateBuildDescription(description, analysis) {
    return `AI-optimized ${analysis.buildType} build that ${description.toLowerCase()}. This ${analysis.difficulty} build specializes in ${analysis.specialization} with focus on ${analysis.focus.join(', ')}.`;
  }

  async generateOptimizedStats(buildAnalysis) {
    const stats = {};
    const gameType = buildAnalysis.gameType || 'rpg';
    const statList = this.statCategories[gameType] || this.statCategories.rpg;
    
    // Generate base stats based on build type
    statList.forEach(stat => {
      stats[stat] = this.calculateStatValue(stat, buildAnalysis);
    });

    // Add derived stats
    stats['Total Power'] = this.calculateTotalPower(stats, buildAnalysis);
    stats['Build Rating'] = this.calculateBuildRating(stats, buildAnalysis);

    return stats;
  }

  calculateStatValue(statName, buildAnalysis) {
    const statLower = statName.toLowerCase();
    let baseValue = 50; // Base value
    
    // Adjust based on build type
    switch (buildAnalysis.buildType) {
      case 'tank':
        if (statLower.includes('defense') || statLower.includes('constitution') || statLower.includes('hp')) {
          baseValue = 85;
        } else if (statLower.includes('attack') || statLower.includes('damage')) {
          baseValue = 30;
        }
        break;
      case 'dps':
        if (statLower.includes('attack') || statLower.includes('damage') || statLower.includes('strength')) {
          baseValue = 90;
        } else if (statLower.includes('defense') || statLower.includes('hp')) {
          baseValue = 40;
        }
        break;
      case 'support':
        if (statLower.includes('intelligence') || statLower.includes('wisdom') || statLower.includes('mp')) {
          baseValue = 90;
        } else if (statLower.includes('attack') || statLower.includes('defense')) {
          baseValue = 35;
        }
        break;
      case 'hybrid':
        baseValue = 65; // Balanced approach
        break;
      case 'stealth':
        if (statLower.includes('dexterity') || statLower.includes('speed') || statLower.includes('agility')) {
          baseValue = 90;
        } else if (statLower.includes('defense') || statLower.includes('hp')) {
          baseValue = 30;
        }
        break;
    }

    // Add some randomization for variety
    const variation = Math.floor(Math.random() * 20) - 10;
    return Math.max(1, Math.min(100, baseValue + variation));
  }

  calculateTotalPower(stats, buildAnalysis) {
    const relevantStats = Object.values(stats).filter(val => typeof val === 'number');
    const total = relevantStats.reduce((sum, val) => sum + val, 0);
    return Math.round(total / relevantStats.length);
  }

  calculateBuildRating(stats, buildAnalysis) {
    const totalPower = stats['Total Power'];
    let rating = 'C';
    
    if (totalPower >= 80) rating = 'S';
    else if (totalPower >= 70) rating = 'A';
    else if (totalPower >= 60) rating = 'B';
    else if (totalPower >= 50) rating = 'C';
    else if (totalPower >= 40) rating = 'D';
    else rating = 'F';
    
    return rating;
  }

  async generateGearRecommendations(buildAnalysis, optimizedStats) {
    const gear = {};
    
    // Generate gear for each slot
    Object.keys(this.gearSlots).forEach(category => {
      gear[category] = {};
      this.gearSlots[category].forEach(slot => {
        gear[category][slot] = this.generateGearItem(slot, category, buildAnalysis, optimizedStats);
      });
    });

    return gear;
  }

  generateGearItem(slot, category, buildAnalysis, stats) {
    const item = {
      name: this.generateItemName(slot, category, buildAnalysis),
      rarity: this.determineItemRarity(buildAnalysis.difficulty),
      stats: this.generateItemStats(slot, category, buildAnalysis, stats),
      enchantments: this.generateEnchantments(slot, category, buildAnalysis),
      set: this.determineItemSet(buildAnalysis),
      description: this.generateItemDescription(slot, category, buildAnalysis)
    };

    return item;
  }

  generateItemName(slot, category, buildAnalysis) {
    const prefixes = {
      'weapon': ['Enhanced', 'Mighty', 'Swift', 'Precise', 'Brutal'],
      'armor': ['Sturdy', 'Lightweight', 'Reinforced', 'Flexible', 'Protective'],
      'accessories': ['Mystical', 'Ancient', 'Blessed', 'Cursed', 'Legendary'],
      'special': ['Unique', 'One-of-a-Kind', 'Mythical', 'Divine', 'Transcendent']
    };

    const prefix = prefixes[category][Math.floor(Math.random() * prefixes[category].length)];
    return `${prefix} ${slot}`;
  }

  determineItemRarity(difficulty) {
    const rarities = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
    const difficultyIndex = difficulty === 'expert' ? 4 : difficulty === 'intermediate' ? 3 : 2;
    return rarities[difficultyIndex];
  }

  generateItemStats(slot, category, buildAnalysis, stats) {
    const itemStats = {};
    const relevantStats = Object.keys(stats).filter(stat => typeof stats[stat] === 'number');
    
    // Select 2-3 relevant stats for this item
    const numStats = Math.floor(Math.random() * 2) + 2;
    const selectedStats = this.shuffleArray(relevantStats).slice(0, numStats);
    
    selectedStats.forEach(stat => {
      const baseValue = stats[stat];
      const multiplier = category === 'weapon' ? 0.3 : category === 'armor' ? 0.25 : 0.2;
      itemStats[stat] = Math.round(baseValue * multiplier);
    });

    return itemStats;
  }

  generateEnchantments(slot, category, buildAnalysis) {
    const enchantments = [];
    const maxEnchantments = buildAnalysis.difficulty === 'expert' ? 3 : buildAnalysis.difficulty === 'intermediate' ? 2 : 1;
    
    const possibleEnchantments = [
      'Fire Resistance', 'Ice Resistance', 'Lightning Resistance',
      'Increased Damage', 'Critical Strike Chance', 'Attack Speed',
      'Health Regeneration', 'Mana Regeneration', 'Stamina Regeneration',
      'Stealth Bonus', 'Movement Speed', 'Jump Height',
      'Magic Find', 'Experience Gain', 'Gold Find'
    ];

    for (let i = 0; i < maxEnchantments; i++) {
      const enchantment = possibleEnchantments[Math.floor(Math.random() * possibleEnchantments.length)];
      if (!enchantments.includes(enchantment)) {
        enchantments.push(enchantment);
      }
    }

    return enchantments;
  }

  determineItemSet(buildAnalysis) {
    const sets = ['None', 'Warrior\'s Set', 'Mage\'s Set', 'Rogue\'s Set', 'Paladin\'s Set', 'Druid\'s Set'];
    const setChance = buildAnalysis.difficulty === 'expert' ? 0.7 : buildAnalysis.difficulty === 'intermediate' ? 0.5 : 0.3;
    
    return Math.random() < setChance ? sets[Math.floor(Math.random() * (sets.length - 1)) + 1] : 'None';
  }

  generateItemDescription(slot, category, buildAnalysis) {
    return `A ${buildAnalysis.specialization.toLowerCase()} focused ${slot.toLowerCase()} that enhances your ${buildAnalysis.buildType} capabilities.`;
  }

  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  async createBuildStrategy(buildAnalysis, optimizedStats, gearRecommendations) {
    return {
      overview: this.generateBuildOverview(buildAnalysis),
      leveling: this.generateLevelingStrategy(buildAnalysis),
      combat: this.generateCombatStrategy(buildAnalysis),
      gearProgression: this.generateGearProgression(buildAnalysis),
      synergies: this.generateSynergies(buildAnalysis, optimizedStats, gearRecommendations),
      weaknesses: this.identifyWeaknesses(buildAnalysis, optimizedStats),
      counters: this.generateCounterStrategies(buildAnalysis)
    };
  }

  generateBuildOverview(buildAnalysis) {
    return `This ${buildAnalysis.buildType} build focuses on ${buildAnalysis.specialization.toLowerCase()} and excels at ${buildAnalysis.focus.join(', ').toLowerCase()}. It's designed for ${buildAnalysis.difficulty} players who want to ${buildAnalysis.description.toLowerCase()}.`;
  }

  generateLevelingStrategy(buildAnalysis) {
    const strategies = {
      'tank': 'Focus on defensive stats early, build health and armor first, then add utility skills.',
      'dps': 'Prioritize damage-dealing abilities, focus on your primary damage stat, add survivability later.',
      'support': 'Develop healing and buff abilities first, build mana pool, then add utility and defensive skills.',
      'hybrid': 'Balance offensive and defensive development, alternate between damage and survivability.',
      'stealth': 'Invest in stealth and mobility early, build critical strike chance, then add damage output.',
      'balanced': 'Develop a well-rounded character, focusing on your primary role while maintaining flexibility.'
    };

    return strategies[buildAnalysis.buildType] || strategies.balanced;
  }

  generateCombatStrategy(buildAnalysis) {
    const strategies = {
      'tank': 'Use defensive abilities to draw aggro, protect your team, and maintain control of the battlefield.',
      'dps': 'Focus on maximizing damage output, use abilities in optimal rotation, and position for maximum effectiveness.',
      'support': 'Stay behind your team, prioritize healing and buffing, and maintain mana efficiency.',
      'hybrid': 'Adapt your role based on the situation, switch between offensive and defensive stances.',
      'stealth': 'Use stealth to position yourself advantageously, strike from shadows, and escape when needed.',
      'balanced': 'Adapt your strategy based on the encounter, use your versatility to fill gaps in your team.'
    };

    return strategies[buildAnalysis.buildType] || strategies.balanced;
  }

  generateGearProgression(buildAnalysis) {
    return `Start with basic ${buildAnalysis.specialization.toLowerCase()} gear, then upgrade to rare items as you progress. Focus on ${buildAnalysis.focus.join(', ').toLowerCase()} bonuses. End-game gear should maximize your primary stats and provide useful set bonuses.`;
  }

  generateSynergies(buildAnalysis, optimizedStats, gearRecommendations) {
    const synergies = [];
    
    if (buildAnalysis.buildType === 'tank') {
      synergies.push('High defense stats work well with healing abilities');
      synergies.push('Armor sets provide additional defensive bonuses');
      synergies.push('Defensive enchantments stack multiplicatively');
    } else if (buildAnalysis.buildType === 'dps') {
      synergies.push('Critical strike chance multiplies with damage bonuses');
      synergies.push('Attack speed increases overall damage output');
      synergies.push('Damage enchantments provide consistent power scaling');
    } else if (buildAnalysis.buildType === 'support') {
      synergies.push('Mana regeneration enables sustained healing');
      synergies.push('Intelligence increases both healing and mana pool');
      synergies.push('Utility enchantments enhance team support');
    }

    return synergies;
  }

  identifyWeaknesses(buildAnalysis, optimizedStats) {
    const weaknesses = [];
    
    if (buildAnalysis.buildType === 'tank') {
      weaknesses.push('Low damage output may make solo content difficult');
      weaknesses.push('Vulnerable to magic damage if not properly geared');
    } else if (buildAnalysis.buildType === 'dps') {
      weaknesses.push('Low survivability makes positioning critical');
      weaknesses.push('Vulnerable to crowd control effects');
    } else if (buildAnalysis.buildType === 'support') {
      weaknesses.push('Low personal damage output');
      weaknesses.push('Dependent on team for protection');
    }

    return weaknesses;
  }

  generateCounterStrategies(buildAnalysis) {
    const counters = {
      'tank': 'Use crowd control to bypass defenses, focus on magic damage, and kite to avoid close combat.',
      'dps': 'Use defensive abilities, maintain distance, and focus on survivability over damage.',
      'support': 'Target the support first to reduce team effectiveness, use silence effects, and apply pressure.',
      'hybrid': 'Exploit their balanced nature by focusing on their weaker aspects, adapt your strategy.',
      'stealth': 'Use detection abilities, maintain awareness, and force them into open combat.',
      'balanced': 'Focus on their primary weakness, use specialized builds to counter their versatility.'
    };

    return counters[buildAnalysis.buildType] || counters.balanced;
  }

  async createBuildMetadata(buildAnalysis, optimizedStats, gearRecommendations, buildStrategy) {
    const buildId = uuidv4();
    
    return {
      buildId,
      name: buildAnalysis.buildName,
      description: buildAnalysis.description,
      gameType: buildAnalysis.gameType || 'rpg',
      buildType: buildAnalysis.buildType,
      difficulty: buildAnalysis.difficulty,
      specialization: buildAnalysis.specialization,
      playstyle: buildAnalysis.playstyle,
      focus: buildAnalysis.focus,
      constraints: buildAnalysis.constraints,
      totalPower: optimizedStats['Total Power'],
      buildRating: optimizedStats['Build Rating'],
      createdAt: new Date(),
      version: '1.0.0',
      tags: [buildAnalysis.buildType, buildAnalysis.specialization, buildAnalysis.difficulty, 'AI Generated']
    };
  }
}

module.exports = CharacterOptimizer;
