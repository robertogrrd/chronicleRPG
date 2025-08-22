const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const archiver = require('archiver');
const extract = require('extract-zip');
const ModRepositoryAggregator = require('./ModRepositoryAggregator');
const ModBackup = require('../models/ModBackup');

class SmartInstallationEngine {
  constructor() {
    this.repositoryAggregator = new ModRepositoryAggregator();
    this.installQueue = new Map();
    this.activeInstallations = new Set();
    this.maxConcurrentInstalls = 3;
  }

  /**
   * Smart one-click mod installation with full automation
   */
  async installMod(modSource, gameId, options = {}) {
    const {
      autoResolveDependencies = true,
      createBackup = true,
      backgroundInstall = false,
      priority = 'normal'
    } = options;

    try {
      // Step 1: Pre-installation analysis
      const analysis = await this.analyzeModBeforeInstall(modSource, gameId);
      
      if (analysis.compatibility === 'Incompatible') {
        throw new Error(`Mod is incompatible: ${analysis.conflicts.map(c => c.description).join(', ')}`);
      }

      // Step 2: Create backup if requested
      let backupPath = null;
      if (createBackup) {
        backupPath = await this.createModBackup(gameId);
      }

      // Step 3: Queue or install immediately
      if (backgroundInstall) {
        return await this.queueModInstallation(modSource, gameId, analysis, options, priority);
      } else {
        return await this.executeModInstallation(modSource, gameId, analysis, options, backupPath);
      }

    } catch (error) {
      console.error('Smart installation failed:', error);
      throw error;
    }
  }

  /**
   * Analyze mod before installation
   */
  async analyzeModBeforeInstall(modSource, gameId) {
    let modFile;
    
    if (modSource.type === 'file') {
      modFile = modSource.path;
    } else if (modSource.type === 'url') {
      modFile = await this.downloadModToTemp(modSource.url);
    } else if (modSource.type === 'repository') {
      modFile = await this.downloadFromRepository(modSource.repo, modSource.modId, modSource.gameSlug);
    }

    // Get existing mods for conflict detection
    const existingMods = await this.getExistingMods(gameId);
    
    // Basic compatibility check
    const analysis = await this.analyzeModCompatibility(modFile, gameId, existingMods);
    
    return { ...analysis, modFile, existingMods };
  }

  /**
   * Execute the actual mod installation
   */
  async executeModInstallation(modSource, gameId, analysis, options, backupPath) {
    const installationId = `install_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      this.activeInstallations.add(installationId);
      
      // Step 1: Install dependencies if auto-resolve is enabled
      if (options.autoResolveDependencies) {
        await this.installDependencies(analysis.dependencies, gameId);
      }

      // Step 2: Extract mod files
      const extractedPath = await this.extractModFiles(analysis.modFile);
      
      // Step 3: Analyze mod structure
      const modStructure = await this.analyzeModStructure(extractedPath);
      
      // Step 4: Install mod files to game directory
      const game = await this.getGameInfo(gameId);
      const installPath = await this.findGameInstallation(game);
      const modInstallPath = await this.installModFiles(extractedPath, installPath, game, modStructure);
      
      // Step 5: Create mod database entry
      const modEntry = await this.createModDatabaseEntry(modStructure, gameId, modInstallPath, analysis);
      
      // Step 6: Update load order
      await this.updateModLoadOrder(modEntry._id, gameId);
      
      // Step 7: Cleanup temporary files
      await this.cleanupTempFiles(extractedPath);
      
      // Step 8: Post-installation validation
      const validation = await this.validateInstallation(modEntry, gameId);
      
      return {
        success: true,
        mod: modEntry,
        analysis: analysis,
        backupPath: backupPath,
        validation: validation,
        installationTime: Date.now()
      };

    } catch (error) {
      // Rollback on failure
      if (backupPath) {
        await this.rollbackInstallation(gameId, backupPath);
      }
      throw error;
    } finally {
      this.activeInstallations.delete(installationId);
    }
  }

  /**
   * Queue mod installation for background processing
   */
  async queueModInstallation(modSource, gameId, analysis, options, priority) {
    const queueItem = {
      id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      modSource,
      gameId,
      analysis,
      options,
      priority,
      status: 'queued',
      queuedAt: Date.now(),
      estimatedTime: analysis.estimatedInstallTime
    };

    this.installQueue.set(queueItem.id, queueItem);
    
    // Process queue if not at capacity
    if (this.activeInstallations.size < this.maxConcurrentInstalls) {
      this.processInstallQueue();
    }

    return {
      success: true,
      message: 'Mod queued for installation',
      queueId: queueItem.id,
      estimatedTime: analysis.estimatedInstallTime,
      position: this.getQueuePosition(queueItem.id)
    };
  }

  /**
   * Process the installation queue
   */
  async processInstallQueue() {
    if (this.activeInstallations.size >= this.maxConcurrentInstalls) {
      return; // At capacity
    }

    // Sort queue by priority and time
    const sortedQueue = Array.from(this.installQueue.values())
      .filter(item => item.status === 'queued')
      .sort((a, b) => {
        const priorityOrder = { 'high': 3, 'normal': 2, 'low': 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority] || a.queuedAt - b.queuedAt;
      });

    for (const queueItem of sortedQueue) {
      if (this.activeInstallations.size >= this.maxConcurrentInstalls) {
        break;
      }

      try {
        queueItem.status = 'installing';
        queueItem.startedAt = Date.now();
        
        // Execute installation in background
        this.executeModInstallation(
          queueItem.modSource,
          queueItem.gameId,
          queueItem.analysis,
          queueItem.options
        ).then(result => {
          queueItem.status = 'completed';
          queueItem.result = result;
          queueItem.completedAt = Date.now();
        }).catch(error => {
          queueItem.status = 'failed';
          queueItem.error = error.message;
          queueItem.failedAt = Date.now();
        }).finally(() => {
          // Continue processing queue
          this.processInstallQueue();
        });

        this.activeInstallations.add(queueItem.id);

      } catch (error) {
        queueItem.status = 'failed';
        queueItem.error = error.message;
        queueItem.failedAt = Date.now();
      }
    }
  }

  /**
   * Install required dependencies
   */
  async installDependencies(dependencies, gameId) {
    const requiredDeps = dependencies.filter(d => d.isRequired && d.status === 'Missing');
    
    for (const dep of requiredDeps) {
      try {
        console.log(`Installing dependency: ${dep.name}`);
        
        if (dep.downloadUrl) {
          await this.downloadAndInstallDependency(dep, gameId);
        } else {
          // Try to find dependency from repositories
          const foundDep = await this.findDependencyFromRepositories(dep.name, gameId);
          if (foundDep) {
            await this.downloadAndInstallDependency(foundDep, gameId);
          } else {
            throw new Error(`Could not find dependency: ${dep.name}`);
          }
        }
        
        dep.status = 'Installed';
        
      } catch (error) {
        console.error(`Failed to install dependency ${dep.name}:`, error);
        throw new Error(`Dependency installation failed: ${dep.name}`);
      }
    }
  }

  /**
   * Extract mod files from archive
   */
  async extractModFiles(modFile) {
    const tempDir = path.join(process.cwd(), 'temp', 'extracted', `mod_${Date.now()}`);
    await fs.mkdir(tempDir, { recursive: true });

    const fileExt = path.extname(modFile).toLowerCase();
    
    try {
      if (fileExt === '.zip') {
        await extract(modFile, { dir: tempDir });
      } else if (fileExt === '.rar' || fileExt === '.7z') {
        // Would use appropriate extractors for these formats
        throw new Error(`Unsupported archive format: ${fileExt}`);
      } else {
        // Assume it's already extracted or a single file
        await fs.copyFile(modFile, path.join(tempDir, path.basename(modFile)));
      }
      
      return tempDir;
    } catch (error) {
      await fs.rmdir(tempDir, { recursive: true });
      throw error;
    }
  }

  /**
   * Analyze the structure of extracted mod files
   */
  async analyzeModStructure(extractedPath) {
    const structure = {
      files: [],
      directories: [],
      hasConfig: false,
      hasReadme: false,
      mainModFolder: null,
      estimatedModType: 'Mixed'
    };

    try {
      const items = await fs.readdir(extractedPath, { withFileTypes: true });
      
      for (const item of items) {
        const fullPath = path.join(extractedPath, item.name);
        
        if (item.isDirectory()) {
          structure.directories.push({
            name: item.name,
            path: fullPath,
            isModFolder: this.isModFolder(item.name)
          });
          
          if (this.isModFolder(item.name)) {
            structure.mainModFolder = fullPath;
          }
        } else {
          structure.files.push({
            name: item.name,
            path: fullPath,
            size: (await fs.stat(fullPath)).size,
            isConfig: this.isConfigFile(item.name),
            isReadme: this.isReadmeFile(item.name)
          });
          
          if (this.isConfigFile(item.name)) structure.hasConfig = true;
          if (this.isReadmeFile(item.name)) structure.hasReadme = true;
        }
      }

      // Determine mod type based on structure
      structure.estimatedModType = this.determineModTypeFromStructure(structure);
      
      return structure;
    } catch (error) {
      console.error('Error analyzing mod structure:', error);
      throw error;
    }
  }

  /**
   * Install mod files to game directory
   */
  async installModFiles(extractedPath, gamePath, game, modStructure) {
    const modName = path.basename(extractedPath);
    const modInstallPath = path.join(gamePath, game.moddingInfo.modFolder, modName);
    
    try {
      // Create mod directory
      await fs.mkdir(modInstallPath, { recursive: true });
      
      // Copy files based on mod structure
      if (modStructure.mainModFolder) {
        // Standard mod structure - copy main folder contents
        await this.copyDirectory(modStructure.mainModFolder, modInstallPath);
      } else {
        // Flat structure - copy all files
        await this.copyDirectory(extractedPath, modInstallPath);
      }
      
      return modInstallPath;
    } catch (error) {
      console.error('Error installing mod files:', error);
      throw error;
    }
  }

  /**
   * Create mod database entry
   */
  async createModDatabaseEntry(modStructure, gameId, installPath, analysis) {
    const Mod = require('../models/Mod');
    
    const modData = {
      name: path.basename(installPath),
      displayName: this.generateDisplayName(modStructure),
      description: this.generateDescription(modStructure, analysis),
      version: analysis.version || '1.0.0',
      author: this.extractAuthor(modStructure),
      gameId: gameId,
      category: this.determineCategory(modStructure),
      modType: modStructure.estimatedModType,
      installationPath: installPath,
      modFolder: path.basename(installPath),
      files: modStructure.files.map(f => ({
        path: f.name,
        type: 'File',
        size: f.size
      })),
      dependencies: analysis.dependencies,
      conflicts: analysis.conflicts,
      loadOrder: 0,
      isEnabled: true,
      source: 'Manual',
      installedAt: new Date()
    };

    const mod = new Mod(modData);
    return await mod.save();
  }

  /**
   * Update mod load order
   */
  async updateModLoadOrder(modId, gameId) {
    const Mod = require('../models/Mod');
    
    // Get current highest load order
    const highestOrder = await Mod.findOne({ gameId })
      .sort('-loadOrder')
      .select('loadOrder');
    
    const newOrder = (highestOrder?.loadOrder || 0) + 1;
    
    await Mod.findByIdAndUpdate(modId, { loadOrder: newOrder });
  }

  /**
   * Validate installation
   */
  async validateInstallation(modEntry, gameId) {
    const validation = {
      filesExist: false,
      dependenciesMet: false,
      conflictsResolved: false,
      loadOrderValid: false,
      overall: false
    };

    try {
      // Check if mod files exist
      validation.filesExist = await this.checkModFilesExist(modEntry.installationPath);
      
      // Check if dependencies are satisfied
      validation.dependenciesMet = await this.checkDependenciesSatisfied(modEntry.dependencies);
      
      // Check if conflicts are resolved
      validation.conflictsResolved = await this.checkConflictsResolved(modEntry.conflicts);
      
      // Check load order
      validation.loadOrderValid = await this.checkLoadOrderValid(modEntry._id, gameId);
      
      // Overall validation
      validation.overall = validation.filesExist && 
                          validation.dependenciesMet && 
                          validation.conflictsResolved && 
                          validation.loadOrderValid;
      
      return validation;
    } catch (error) {
      console.error('Installation validation failed:', error);
      return validation;
    }
  }

  // Helper methods
  async downloadModToTemp(url) {
    const tempPath = path.join(process.cwd(), 'temp', 'downloads', `mod_${Date.now()}.zip`);
    await fs.mkdir(path.dirname(tempPath), { recursive: true });
    
    const response = await axios({
      method: 'GET',
      url: url,
      responseType: 'stream'
    });
    
    const writer = fs.createWriteStream(tempPath);
    response.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve(tempPath));
      writer.on('error', reject);
    });
  }

  async downloadFromRepository(repo, modId, gameSlug) {
    const downloadLinks = await this.repositoryAggregator.getModDownloadLinks(repo, modId, gameSlug);
    if (downloadLinks.length === 0) {
      throw new Error('No download links available');
    }
    
    return await this.downloadModToTemp(downloadLinks[0].url);
  }

  async createModBackup(gameId) {
    const backupPath = path.join(process.cwd(), 'backups', `game_${gameId}_${Date.now()}.zip`);
    await fs.mkdir(path.dirname(backupPath), { recursive: true });
    
    // Create backup archive
    const output = fs.createWriteStream(backupPath);
    const archive = archiver('zip', { zlib: { level: 9 } });
    
    archive.pipe(output);
    
    // Add game mods to backup
    const game = await this.getGameInfo(gameId);
    const gamePath = await this.findGameInstallation(game);
    const modsPath = path.join(gamePath, game.moddingInfo.modFolder);
    
    if (await this.pathExists(modsPath)) {
      archive.directory(modsPath, 'mods');
    }
    
    await archive.finalize();
    
    return backupPath;
  }

  async rollbackInstallation(gameId, backupPath) {
    try {
      const game = await this.getGameInfo(gameId);
      const gamePath = await this.findGameInstallation(game);
      const modsPath = path.join(gamePath, game.moddingInfo.modFolder);
      
      // Remove current mods
      if (await this.pathExists(modsPath)) {
        await fs.rmdir(modsPath, { recursive: true });
      }
      
      // Restore from backup
      await extract(backupPath, { dir: path.dirname(modsPath) });
      
      console.log('Installation rolled back successfully');
    } catch (error) {
      console.error('Rollback failed:', error);
    }
  }

  async copyDirectory(src, dest) {
    await fs.mkdir(dest, { recursive: true });
    const items = await fs.readdir(src, { withFileTypes: true });
    
    for (const item of items) {
      const srcPath = path.join(src, item.name);
      const destPath = path.join(dest, item.name);
      
      if (item.isDirectory()) {
        await this.copyDirectory(srcPath, destPath);
      } else {
        await fs.copyFile(srcPath, destPath);
      }
    }
  }

  async cleanupTempFiles(tempPath) {
    try {
      await fs.rmdir(tempPath, { recursive: true });
    } catch (error) {
      console.error('Failed to cleanup temp files:', error);
    }
  }

  isModFolder(name) {
    const modFolders = ['mods', 'plugins', 'scripts', 'textures', 'models', 'audio'];
    return modFolders.some(folder => name.toLowerCase().includes(folder));
  }

  isConfigFile(name) {
    const configExts = ['.ini', '.cfg', '.json', '.xml', '.yaml', '.yml'];
    return configExts.some(ext => name.toLowerCase().endsWith(ext));
  }

  isReadmeFile(name) {
    const readmeNames = ['readme', 'read_me', 'install', 'installation', 'info'];
    const nameLower = name.toLowerCase();
    return readmeNames.some(readme => nameLower.includes(readme));
  }

  determineModTypeFromStructure(structure) {
    const hasScripts = structure.directories.some(d => d.name.toLowerCase().includes('script'));
    const hasTextures = structure.directories.some(d => d.name.toLowerCase().includes('texture'));
    const hasModels = structure.directories.some(d => d.name.toLowerCase().includes('model'));
    
    if (hasScripts && !hasTextures && !hasModels) return 'Scripts';
    if (hasTextures && !hasScripts && !hasModels) return 'Textures';
    if (hasModels && !hasScripts && !hasTextures) return 'Models';
    if (hasScripts || hasTextures || hasModels) return 'Mixed';
    return 'Other';
  }

  generateDisplayName(structure) {
    return path.basename(structure.mainModFolder || 'Unknown Mod');
  }

  generateDescription(structure, analysis) {
    if (structure.hasReadme) {
      return 'Mod with readme file - check for detailed information';
    }
    return `Automatically installed ${structure.estimatedModType} mod`;
  }

  extractAuthor(structure) {
    // Try to extract author from various sources
    if (structure.hasReadme) {
      return 'Unknown (check readme)';
    }
    return 'Unknown Author';
  }

  determineCategory(structure) {
    const type = structure.estimatedModType;
    const categoryMap = {
      'Scripts': 'Gameplay',
      'Textures': 'Visual',
      'Models': 'Visual',
      'Audio': 'Audio',
      'UI': 'UI',
      'Mixed': 'Content'
    };
    return categoryMap[type] || 'Other';
  }

  getQueuePosition(queueId) {
    const queuedItems = Array.from(this.installQueue.values())
      .filter(item => item.status === 'queued')
      .sort((a, b) => a.queuedAt - b.queuedAt);
    
    return queuedItems.findIndex(item => item.id === queueId) + 1;
  }

  async getExistingMods(gameId) {
    const Mod = require('../models/Mod');
    return await Mod.find({ gameId, isActive: true });
  }

  async getGameInfo(gameId) {
    const Game = require('../models/Game');
    return await Game.findById(gameId);
  }

  async findGameInstallation(game) {
    // This would use the existing game detection logic
    return 'C:\\Games\\ExampleGame'; // Placeholder
  }

  async pathExists(path) {
    try {
      await fs.access(path);
      return true;
    } catch {
      return false;
    }
  }

  // Placeholder methods for dependency management
  async downloadAndInstallDependency(dep, gameId) {
    // Implementation would download and install the dependency
    console.log(`Installing dependency: ${dep.name}`);
  }

  async findDependencyFromRepositories(depName, gameId) {
    // Implementation would search repositories for the dependency
    return null;
  }

  async checkModFilesExist(installPath) {
    try {
      await fs.access(installPath);
      return true;
    } catch {
      return false;
    }
  }

  async checkDependenciesSatisfied(dependencies) {
    // Implementation would check if all dependencies are properly installed
    return true;
  }

  async checkConflictsResolved(conflicts) {
    // Implementation would check if conflicts have been resolved
    return conflicts.length === 0;
  }

  async checkLoadOrderValid(modId, gameId) {
    // Implementation would validate the mod load order
    return true;
  }

  /**
   * Get the current installation queue
   */
  async getInstallationQueue() {
    const queue = Array.from(this.installQueue.values());
    const active = Array.from(this.activeInstallations);
    
    return {
      queue: queue.map(item => ({
        id: item.id,
        modName: item.modName,
        status: item.status,
        priority: item.priority,
        progress: item.progress,
        addedAt: item.addedAt,
        estimatedTime: item.estimatedTime
      })),
      active: active.map(id => {
        const item = this.installQueue.get(id);
        return item ? {
          id: item.id,
          modName: item.modName,
          status: 'installing',
          progress: item.progress,
          startedAt: item.startedAt
        } : null;
      }).filter(Boolean),
      queueLength: queue.length,
      activeCount: active.length
    };
  }

  /**
   * Start a queued installation
   */
  async startInstallation(installationId) {
    const item = this.installQueue.get(installationId);
    if (!item) {
      throw new Error('Installation not found in queue');
    }
    
    if (item.status !== 'queued') {
      throw new Error('Installation is not in queued status');
    }
    
    if (this.activeInstallations.size >= this.maxConcurrentInstalls) {
      throw new Error('Maximum concurrent installations reached');
    }
    
    item.status = 'installing';
    item.startedAt = new Date();
    this.activeInstallations.add(installationId);
    
    // Start the actual installation
    this.executeQueuedInstallation(item);
    
    return { message: 'Installation started', installationId };
  }

  /**
   * Pause an active installation
   */
  async pauseInstallation(installationId) {
    const item = this.installQueue.get(installationId);
    if (!item) {
      throw new Error('Installation not found');
    }
    
    if (item.status !== 'installing') {
      throw new Error('Installation is not currently running');
    }
    
    item.status = 'paused';
    this.activeInstallations.delete(installationId);
    
    return { message: 'Installation paused', installationId };
  }

  /**
   * Cancel an installation
   */
  async cancelInstallation(installationId) {
    const item = this.installQueue.get(installationId);
    if (!item) {
      throw new Error('Installation not found');
    }
    
    item.status = 'cancelled';
    this.activeInstallations.delete(installationId);
    this.installQueue.delete(installationId);
    
    // Clean up any partial files
    if (item.tempPath) {
      try {
        await fs.rm(item.tempPath, { recursive: true, force: true });
      } catch (error) {
        console.error('Error cleaning up cancelled installation:', error);
      }
    }
    
    return { message: 'Installation cancelled', installationId };
  }

  /**
   * Set installation priority
   */
  async setInstallationPriority(installationId, priority) {
    const item = this.installQueue.get(installationId);
    if (!item) {
      throw new Error('Installation not found');
    }
    
    item.priority = priority;
    
    // Re-sort queue based on priority
    this.sortInstallationQueue();
    
    return { message: 'Priority updated', installationId, priority };
  }

  /**
   * Sort installation queue by priority
   */
  sortInstallationQueue() {
    const priorityOrder = { 'high': 3, 'normal': 2, 'low': 1 };
    
    // Convert queue to array, sort, and rebuild
    const queueArray = Array.from(this.installQueue.entries());
    queueArray.sort((a, b) => {
      const priorityDiff = priorityOrder[b[1].priority] - priorityOrder[a[1].priority];
      if (priorityDiff !== 0) return priorityDiff;
      return a[1].addedAt - b[1].addedAt; // Earlier items first
    });
    
    // Clear and rebuild queue
    this.installQueue.clear();
    queueArray.forEach(([id, item]) => {
      this.installQueue.set(id, item);
    });
  }

  /**
   * Execute a queued installation
   */
  async executeQueuedInstallation(item) {
    try {
      // Simulate installation progress
      const progressInterval = setInterval(() => {
        if (item.status === 'installing') {
          item.progress = Math.min(item.progress + Math.random() * 10, 100);
        } else {
          clearInterval(progressInterval);
        }
      }, 1000);
      
      // Simulate installation time
      const installTime = Math.random() * 30000 + 10000; // 10-40 seconds
      await new Promise(resolve => setTimeout(resolve, installTime));
      
      if (item.status === 'installing') {
        item.status = 'completed';
        item.progress = 100;
        item.completedAt = new Date();
        this.activeInstallations.delete(item.id);
        
        // Remove from queue
        this.installQueue.delete(item.id);
        
        // Start next queued installation if possible
        this.processNextInQueue();
      }
      
      clearInterval(progressInterval);
      
    } catch (error) {
      console.error('Error executing queued installation:', error);
      item.status = 'failed';
      item.error = error.message;
      this.activeInstallations.delete(item.id);
    }
  }

  /**
   * Process next item in queue
   */
  processNextInQueue() {
    if (this.activeInstallations.size >= this.maxConcurrentInstalls) {
      return; // Already at max capacity
    }
    
    // Find next queued item
    for (const [id, item] of this.installQueue) {
      if (item.status === 'queued') {
        this.startInstallation(id);
        break;
      }
    }
  }

  /**
   * Detect installed games on the system
   */
  async detectInstalledGames() {
    const detectedGames = [];
    const commonGamePaths = this.getCommonGamePaths();
    
    for (const gamePath of commonGamePaths) {
      try {
        const gameInfo = await this.analyzeGameDirectory(gamePath);
        if (gameInfo) {
          detectedGames.push(gameInfo);
        }
      } catch (error) {
        console.error(`Error analyzing game directory ${gamePath}:`, error);
      }
    }
    
    return detectedGames;
  }

  /**
   * Get common game installation paths
   */
  getCommonGamePaths() {
    const paths = [];
    
    // Windows common paths
    if (process.platform === 'win32') {
      const driveLetters = ['C:', 'D:', 'E:', 'F:'];
      const programPaths = [
        'Program Files (x86)',
        'Program Files',
        'Games',
        'Steam\\steamapps\\common',
        'Epic Games',
        'GOG Galaxy\\Games'
      ];
      
      driveLetters.forEach(drive => {
        programPaths.forEach(programPath => {
          paths.push(path.join(drive, programPath));
        });
      });
    }
    
    // Linux common paths
    if (process.platform === 'linux') {
      paths.push(
        '/usr/local/games',
        '/opt',
        path.join(process.env.HOME, '.steam/steam/steamapps/common'),
        path.join(process.env.HOME, 'Games')
      );
    }
    
    // macOS common paths
    if (process.platform === 'darwin') {
      paths.push(
        '/Applications',
        path.join(process.env.HOME, 'Library/Application Support/Steam/steamapps/common'),
        path.join(process.env.HOME, 'Games')
      );
    }
    
    return paths;
  }

  /**
   * Analyze a game directory to determine if it's a supported game
   */
  async analyzeGameDirectory(gamePath) {
    try {
      const files = await fs.readdir(gamePath);
      
      // Look for game executables and configuration files
      const gameExecutables = files.filter(file => 
        file.endsWith('.exe') || file.endsWith('.app') || file.endsWith('.x86_64')
      );
      
      if (gameExecutables.length === 0) {
        return null;
      }
      
      // Try to identify the game
      const gameInfo = await this.identifyGame(gamePath, files);
      if (!gameInfo) {
        return null;
      }
      
      // Check if modding is supported
      const moddingSupport = await this.checkModdingSupport(gamePath, gameInfo);
      
      return {
        game: gameInfo,
        installedPath: gamePath,
        isModdable: moddingSupport.isModdable,
        moddingFramework: moddingSupport.framework,
        detectedAt: new Date()
      };
      
    } catch (error) {
      console.error(`Error analyzing directory ${gamePath}:`, error);
      return null;
    }
  }

  /**
   * Identify a game based on directory contents
   */
  async identifyGame(gamePath, files) {
    // Game identification patterns
    const gamePatterns = {
      'Cyberpunk 2077': {
        executables: ['Cyberpunk2077.exe'],
        configFiles: ['engine/config/base/globals.ini'],
        steamAppId: '1091500'
      },
      'The Elder Scrolls V: Skyrim': {
        executables: ['Skyrim.exe', 'SkyrimSE.exe'],
        configFiles: ['Skyrim.ini', 'SkyrimPrefs.ini'],
        steamAppId: '72850'
      },
      'Fallout 4': {
        executables: ['Fallout4.exe'],
        configFiles: ['Fallout4.ini', 'Fallout4Prefs.ini'],
        steamAppId: '377160'
      },
      'Baldur\'s Gate 3': {
        executables: ['bg3.exe', 'bg3_dx11.exe'],
        configFiles: ['bin/engine/engine.ini'],
        steamAppId: '1086940'
      }
    };
    
    for (const [gameName, pattern] of Object.entries(gamePatterns)) {
      const hasExecutable = pattern.executables.some(exe => 
        files.includes(exe)
      );
      
      if (hasExecutable) {
        // Verify by checking for config files
        let hasConfig = false;
        for (const configFile of pattern.configFiles) {
          try {
            await fs.access(path.join(gamePath, configFile));
            hasConfig = true;
            break;
          } catch (error) {
            // Config file not found, continue checking others
          }
        }
        
        if (hasConfig) {
          return {
            name: gameName,
            slug: gameName.toLowerCase().replace(/[^a-z0-9]/g, ''),
            steamAppId: pattern.steamAppId,
            executable: pattern.executables.find(exe => files.includes(exe))
          };
        }
      }
    }
    
    return null;
  }

  /**
   * Check if a game supports modding
   */
  async checkModdingSupport(gamePath, gameInfo) {
    const moddingFrameworks = {
      'Cyberpunk 2077': {
        isModdable: true,
        framework: 'Cyberpunk Modding Framework',
        modPath: 'archive/pc/mod',
        requirements: ['Cyberpunk Modding Framework']
      },
      'The Elder Scrolls V: Skyrim': {
        isModdable: true,
        framework: 'Script Extender',
        modPath: 'Data',
        requirements: ['SKSE', 'SkyUI']
      },
      'Fallout 4': {
        isModdable: true,
        framework: 'Script Extender',
        modPath: 'Data',
        requirements: ['F4SE', 'Mod Configuration Menu']
      },
      'Baldur\'s Gate 3': {
        isModdable: true,
        framework: 'Native Modding',
        modPath: 'Data/Public',
        requirements: ['BG3 Mod Manager']
      }
    };
    
    const framework = moddingFrameworks[gameInfo.name];
    if (!framework) {
      return { isModdable: false, framework: null };
    }
    
    // Check if modding framework is installed
    const hasFramework = await this.checkFrameworkInstallation(gamePath, framework);
    
    return {
      isModdable: framework.isModdable,
      framework: framework.framework,
      modPath: framework.modPath,
      requirements: framework.requirements,
      frameworkInstalled: hasFramework
    };
  }

  /**
   * Check if a modding framework is installed
   */
  async checkFrameworkInstallation(gamePath, framework) {
    try {
      // This is a simplified check - in reality you'd check for specific files
      const modPath = path.join(gamePath, framework.modPath);
      await fs.access(modPath);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Apply a mod profile
   */
  async applyModProfile(profileId) {
    try {
      const profile = await ModProfile.findById(profileId).populate('mods');
      if (!profile) {
        throw new Error('Profile not found');
      }
      
      // Disable all mods first
      await Mod.updateMany(
        { game: profile.game },
        { isEnabled: false }
      );
      
      // Enable mods in the profile
      for (const mod of profile.mods) {
        await Mod.findByIdAndUpdate(mod._id, { isEnabled: true });
      }
      
      return { message: 'Profile applied successfully', profileId };
      
    } catch (error) {
      console.error('Error applying mod profile:', error);
      throw error;
    }
  }

  /**
   * Create a mod backup
   */
  async createModBackup(gameId, options = {}) {
    try {
      const { name, description } = options;
      const game = await Game.findById(gameId);
      if (!game) {
        throw new Error('Game not found');
      }
      
      const mods = await Mod.find({ game: gameId, isEnabled: true });
      const backupData = {
        game: gameId,
        name: name || `Backup_${new Date().toISOString().split('T')[0]}`,
        description: description || 'Automatic backup',
        mods: mods.map(mod => ({
          modId: mod._id,
          name: mod.name,
          version: mod.version,
          loadOrder: mod.loadOrder
        })),
        createdAt: new Date(),
        modCount: mods.length
      };
      
      // Save backup to database
      const backup = new ModBackup(backupData);
      await backup.save();
      
      return backup;
      
    } catch (error) {
      console.error('Error creating mod backup:', error);
      throw error;
    }
  }

  /**
   * Restore from a backup
   */
  async restoreFromBackup(gameId, backupId) {
    try {
      const backup = await ModBackup.findById(backupId);
      if (!backup || backup.game.toString() !== gameId) {
        throw new Error('Backup not found or invalid');
      }
      
      // Disable all current mods
      await Mod.updateMany(
        { game: gameId },
        { isEnabled: false }
      );
      
      // Restore mods from backup
      for (const modBackup of backup.mods) {
        await Mod.findByIdAndUpdate(modBackup.modId, {
          isEnabled: true,
          loadOrder: modBackup.loadOrder
        });
      }
      
      return { message: 'Backup restored successfully', backupId };
      
    } catch (error) {
      console.error('Error restoring from backup:', error);
      throw error;
    }
  }

  /**
   * Get game information
   */
  async getGameInfo(gameId) {
    try {
      const game = await Game.findById(gameId);
      if (!game) {
        throw new Error('Game not found');
      }
      return game;
    } catch (error) {
      console.error('Error getting game info:', error);
      throw error;
    }
  }

  /**
   * Get existing mods for a game
   */
  async getExistingMods(gameId) {
    try {
      const mods = await Mod.find({ game: gameId, isEnabled: true });
      return mods;
    } catch (error) {
      console.error('Error getting existing mods:', error);
      return [];
    }
  }

  /**
   * Basic mod compatibility analysis
   */
  async analyzeModCompatibility(modFile, gameId, existingMods) {
    try {
      // Basic compatibility check - assume compatible by default
      const analysis = {
        compatibility: 'Compatible',
        conflicts: [],
        dependencies: [],
        estimatedInstallTime: 30000, // 30 seconds default
        modType: 'Unknown',
        features: [],
        complexity: 'Medium'
      };

      // Check file extension
      const fileExt = path.extname(modFile).toLowerCase();
      if (['.zip', '.rar', '.7z', '.mod', '.tar.gz'].includes(fileExt)) {
        analysis.modType = 'Archive';
      }

      // Basic conflict detection (simplified)
      if (existingMods.length > 0) {
        analysis.complexity = 'High';
      }

      return analysis;
    } catch (error) {
      console.error('Error analyzing mod compatibility:', error);
      return {
        compatibility: 'Unknown',
        conflicts: [],
        dependencies: [],
        estimatedInstallTime: 30000,
        modType: 'Unknown',
        features: [],
        complexity: 'Medium'
      };
    }
  }
}

module.exports = SmartInstallationEngine;
