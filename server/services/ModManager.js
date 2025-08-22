const fs = require('fs').promises;
const path = require('path');
const archiver = require('archiver');
const extract = require('extract-zip');
const Game = require('../models/Game');
const Mod = require('../models/Mod');
const ModProfile = require('../models/ModProfile');
const ModIntelligence = require('./ModIntelligence');
const ModRepositoryAggregator = require('./ModRepositoryAggregator');
const SmartInstallationEngine = require('./SmartInstallationEngine');

class ModManager {
  constructor() {
    this.supportedFormats = ['.zip', '.rar', '.7z', '.tar.gz'];
    this.tempDir = path.join(process.cwd(), 'temp', 'mods');
    this.intelligence = new ModIntelligence();
    this.repositoryAggregator = new ModRepositoryAggregator();
    this.smartInstaller = new SmartInstallationEngine();
  }

  /**
   * Detect installed games on the system
   */
  async detectInstalledGames() {
    const games = await Game.find({ isActive: true });
    const detectedGames = [];

    for (const game of games) {
      const installedPath = await this.findGameInstallation(game);
      if (installedPath) {
        detectedGames.push({
          game,
          installedPath,
          isModdable: await this.checkModdingSupport(game, installedPath)
        });
      }
    }

    return detectedGames;
  }

  /**
   * Find game installation path
   */
  async findGameInstallation(game) {
    for (const commonPath of game.commonPaths) {
      try {
        const fullPath = commonPath.path;
        if (await this.validateGamePath(fullPath, game)) {
          return fullPath;
        }
      } catch (error) {
        console.log(`Path not found: ${commonPath.path}`);
      }
    }
    return null;
  }

  /**
   * Validate game installation path
   */
  async validateGamePath(gamePath, game) {
    try {
      // Check if path exists
      const stats = await fs.stat(gamePath);
      if (!stats.isDirectory()) return false;

      // Check for game executable or key files
      const requiredFiles = this.getRequiredFiles(game);
      for (const file of requiredFiles) {
        const filePath = path.join(gamePath, file);
        try {
          await fs.access(filePath);
        } catch {
          return false;
        }
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get required files for game validation
   */
  getRequiredFiles(game) {
    const baseFiles = ['mods'];
    
    if (game.moddingInfo.pluginFolder) {
      baseFiles.push(game.moddingInfo.pluginFolder);
    }
    
    if (game.moddingInfo.scriptFolder) {
      baseFiles.push(game.moddingInfo.scriptFolder);
    }

    return baseFiles;
  }

  /**
   * Check if game supports modding
   */
  async checkModdingSupport(game, gamePath) {
    try {
      const modsPath = path.join(gamePath, game.moddingInfo.modFolder);
      await fs.access(modsPath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Install a mod using smart installation engine
   */
  async installMod(modFile, gameId, options = {}) {
    try {
      // Use smart installation engine for intelligent mod installation
      const modSource = { type: 'file', path: modFile };
      return await this.smartInstaller.installMod(modSource, gameId, options);
    } catch (error) {
      throw new Error(`Mod installation failed: ${error.message}`);
    }
  }

  /**
   * Smart mod installation with full analysis
   */
  async installModSmart(modSource, gameId, options = {}) {
    try {
      // Pre-installation compatibility analysis
      const analysis = await this.intelligence.analyzeModCompatibility(
        modSource.path || modSource.url, 
        gameId
      );

      // Show analysis results to user
      if (analysis.compatibility === 'Incompatible') {
        throw new Error(`Mod is incompatible: ${analysis.conflicts.map(c => c.description).join(', ')}`);
      }

      // Install with smart engine
      return await this.smartInstaller.installMod(modSource, gameId, {
        ...options,
        autoResolveDependencies: true,
        createBackup: true
      });
    } catch (error) {
      throw new Error(`Smart mod installation failed: ${error.message}`);
    }
  }

  /**
   * Search for mods across all repositories
   */
  async searchMods(query, gameSlug, options = {}) {
    try {
      return await this.repositoryAggregator.searchMods(query, gameSlug, options);
    } catch (error) {
      console.error('Mod search failed:', error);
      throw error;
    }
  }

  /**
   * Get mod recommendations based on installed mods
   */
  async getModRecommendations(gameId) {
    try {
      const installedMods = await this.getModsForGame(gameId);
      const game = await Game.findById(gameId);
      if (!game) throw new Error('Game not found');

      return await this.repositoryAggregator.getModRecommendations(installedMods, game.slug);
      } catch (error) {
      console.error('Failed to get mod recommendations:', error);
      throw error;
    }
  }

  /**
   * Get trending mods for a game
   */
  async getTrendingMods(gameSlug, timeRange = 'week') {
    try {
      return await this.repositoryAggregator.getTrendingMods(gameSlug, timeRange);
    } catch (error) {
      console.error('Failed to get trending mods:', error);
      throw error;
    }
  }

  /**
   * Install mod from repository
   */
  async installModFromRepository(repo, modId, gameSlug, gameId, options = {}) {
    try {
      const modSource = {
        type: 'repository',
        repo,
        modId,
        gameSlug
      };

      return await this.smartInstaller.installMod(modSource, gameId, options);
    } catch (error) {
      throw new Error(`Repository mod installation failed: ${error.message}`);
    }
  }

  /**
   * Legacy mod installation method (kept for backward compatibility)
   */
  async installModLegacy(modFile, gameId, options = {}) {
    try {
      const game = await Game.findById(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      // Create temp directory
      await this.ensureTempDir();

      // Extract mod file
      const extractedPath = await this.extractMod(modFile);

      // Analyze mod structure
      const modInfo = await this.analyzeMod(extractedPath, game);

      // Check dependencies
      const missingDeps = await this.checkDependencies(modInfo.dependencies, gameId);
      if (missingDeps.length > 0 && !options.ignoreDependencies) {
        throw new Error(`Missing dependencies: ${missingDeps.map(d => d.name).join(', ')}`);
      }

      // Install mod files
      const installPath = await this.installModFiles(extractedPath, game, modInfo);

      // Create mod record
      const mod = new Mod({
        name: modInfo.name,
        displayName: modInfo.displayName || modInfo.name,
        description: modInfo.description || '',
        version: modInfo.version || '1.0.0',
        author: modInfo.author || 'Unknown',
        gameId: gameId,
        category: modInfo.category || 'Other',
        modType: modInfo.modType || 'Mixed',
        installationPath: installPath,
        modFolder: path.basename(installPath),
        files: modInfo.files,
        dependencies: modInfo.dependencies,
        source: options.source || 'Manual',
        sourceUrl: options.sourceUrl
      });

      await mod.save();

      // Cleanup temp files
      await this.cleanupTemp(extractedPath);

      return mod;
    } catch (error) {
      throw new Error(`Mod installation failed: ${error.message}`);
    }
  }

  /**
   * Extract mod archive
   */
  async extractMod(modFile) {
    const tempPath = path.join(this.tempDir, `mod_${Date.now()}`);
    await fs.mkdir(tempPath, { recursive: true });

    if (path.extname(modFile).toLowerCase() === '.zip') {
      await extract(modFile, { dir: tempPath });
    } else {
      // Handle other formats (rar, 7z, etc.)
      throw new Error('Only ZIP files are currently supported');
    }

    return tempPath;
  }

  /**
   * Analyze mod structure and extract metadata
   */
  async analyzeMod(modPath, game) {
    const files = await this.scanDirectory(modPath);
    
    // Try to find mod metadata files
    const metadata = await this.extractMetadata(modPath, files);
    
    return {
      name: metadata.name || path.basename(modPath),
      displayName: metadata.displayName,
      description: metadata.description,
      version: metadata.version,
      author: metadata.author,
      category: metadata.category,
      modType: this.determineModType(files),
      dependencies: metadata.dependencies || [],
      files: files
    };
  }

  /**
   * Scan directory recursively
   */
  async scanDirectory(dirPath, basePath = '') {
    const items = await fs.readdir(dirPath);
    const files = [];

    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const relativePath = path.join(basePath, item);
      const stats = await fs.stat(fullPath);

      if (stats.isDirectory()) {
        files.push({
          path: relativePath,
          type: 'Directory',
          size: 0,
          lastModified: stats.mtime
        });

        // Recursively scan subdirectories
        const subFiles = await this.scanDirectory(fullPath, relativePath);
        files.push(...subFiles);
      } else {
        files.push({
          path: relativePath,
          type: 'File',
          size: stats.size,
          lastModified: stats.mtime
        });
      }
    }

    return files;
  }

  /**
   * Extract metadata from mod files
   */
  async extractMetadata(modPath, files) {
    const metadata = {};

    // Look for common metadata files
    const metadataFiles = ['mod.json', 'metadata.json', 'info.json', 'modinfo.txt'];
    
    for (const metaFile of metadataFiles) {
      const metaPath = path.join(modPath, metaFile);
      try {
        const content = await fs.readFile(metaPath, 'utf8');
        const parsed = JSON.parse(content);
        Object.assign(metadata, parsed);
        break;
      } catch (error) {
        // Continue to next metadata file
      }
    }

    return metadata;
  }

  /**
   * Determine mod type based on files
   */
  determineModType(files) {
    const fileExtensions = files
      .filter(f => f.type === 'File')
      .map(f => path.extname(f.path).toLowerCase());

    if (fileExtensions.some(ext => ['.js', '.ts', '.lua'].includes(ext))) {
      return 'Scripts';
    } else if (fileExtensions.some(ext => ['.dds', '.png', '.jpg', '.jpeg'].includes(ext))) {
      return 'Textures';
    } else if (fileExtensions.some(ext => ['.fbx', '.obj', '.3ds'].includes(ext))) {
      return 'Models';
    } else if (fileExtensions.some(ext => ['.wav', '.mp3', '.ogg'].includes(ext))) {
      return 'Audio';
    } else {
      return 'Mixed';
    }
  }

  /**
   * Check mod dependencies
   */
  async checkDependencies(dependencies, gameId) {
    const missing = [];
    
    for (const dep of dependencies) {
      const existingMod = await Mod.findOne({
        gameId: gameId,
        name: dep.name,
        isActive: true
      });

      if (!existingMod) {
        missing.push(dep);
      }
    }

    return missing;
  }

  /**
   * Install mod files to game directory
   */
  async installModFiles(modPath, game, modInfo) {
    const gamePath = await this.findGameInstallation(game);
    const modsDir = path.join(gamePath, game.moddingInfo.modFolder);
    
    // Create mods directory if it doesn't exist
    await fs.mkdir(modsDir, { recursive: true });

    // Determine mod folder name
    const modFolderName = modInfo.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const installPath = path.join(modsDir, modFolderName);

    // Remove existing installation if it exists
    try {
      await fs.rm(installPath, { recursive: true, force: true });
    } catch (error) {
      // Directory doesn't exist, which is fine
    }

    // Copy mod files
    await this.copyDirectory(modPath, installPath);

    return installPath;
  }

  /**
   * Copy directory recursively
   */
  async copyDirectory(src, dest) {
    await fs.mkdir(dest, { recursive: true });
    const items = await fs.readdir(src);

    for (const item of items) {
      const srcPath = path.join(src, item);
      const destPath = path.join(dest, item);
      const stats = await fs.stat(srcPath);

      if (stats.isDirectory()) {
        await this.copyDirectory(srcPath, destPath);
      } else {
        await fs.copyFile(srcPath, destPath);
      }
    }
  }

  /**
   * Ensure temp directory exists
   */
  async ensureTempDir() {
    try {
      await fs.access(this.tempDir);
    } catch {
      await fs.mkdir(this.tempDir, { recursive: true });
    }
  }

  /**
   * Clean up temporary files
   */
  async cleanupTemp(tempPath) {
    try {
      await fs.rm(tempPath, { recursive: true, force: true });
    } catch (error) {
      console.error('Failed to cleanup temp files:', error);
    }
  }

  /**
   * Enable/disable a mod
   */
  async toggleMod(modId, enabled) {
    const mod = await Mod.findById(modId);
    if (!mod) {
      throw new Error('Mod not found');
    }

    mod.isEnabled = enabled;
    await mod.save();

    return mod;
  }

  /**
   * Get mods for a game
   */
  async getModsForGame(gameId, userId = null) {
    const query = { gameId, isActive: true };
    
    if (userId) {
      query.userId = userId;
    }

    return await Mod.find(query).populate('gameId').sort('loadOrder');
  }

  /**
   * Create a mod profile
   */
  async createModProfile(name, gameId, userId, mods = []) {
    const profile = new ModProfile({
      name,
      gameId,
      userId,
      mods: mods.map((mod, index) => ({
        modId: mod._id || mod,
        isEnabled: true,
        loadOrder: index
      }))
    });

    await profile.save();
    return profile;
  }

  /**
   * Switch to a mod profile
   */
  async switchToProfile(profileId, userId) {
    const profile = await ModProfile.findOne({ _id: profileId, userId });
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Disable all current mods
    await Mod.updateMany(
      { gameId: profile.gameId, userId },
      { isEnabled: false }
    );

    // Enable mods in profile
    for (const modConfig of profile.mods) {
      if (modConfig.isEnabled) {
        await Mod.findByIdAndUpdate(modConfig.modId, {
          isEnabled: true,
          loadOrder: modConfig.loadOrder
        });
      }
    }

    // Update profile last used
    profile.lastUsed = new Date();
    await profile.save();

    return profile;
  }
}

module.exports = ModManager;
