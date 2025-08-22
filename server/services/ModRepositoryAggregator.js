const axios = require('axios');
const Game = require('../models/Game');

class ModRepositoryAggregator {
  constructor() {
    this.repositories = {
      nexus: {
        name: 'Nexus Mods',
        baseUrl: 'https://api.nexusmods.com/v1',
        apiKey: process.env.NEXUS_API_KEY,
        enabled: true
      },
      steam: {
        name: 'Steam Workshop',
        baseUrl: 'https://api.steampowered.com',
        apiKey: process.env.STEAM_API_KEY,
        enabled: true
      },
      moddb: {
        name: 'ModDB',
        baseUrl: 'https://moddb.com/api',
        enabled: true
      },
      github: {
        name: 'GitHub',
        baseUrl: 'https://api.github.com',
        apiKey: process.env.GITHUB_API_KEY,
        enabled: true
      }
    };
    
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  /**
   * Search for mods across all repositories
   */
  async searchMods(query, gameSlug, options = {}) {
    const {
      page = 1,
      limit = 20,
      category = null,
      sortBy = 'relevance',
      nsfw = false
    } = options;

    try {
      const searchPromises = [];
      const enabledRepos = Object.entries(this.repositories)
        .filter(([key, repo]) => repo.enabled)
        .map(([key, repo]) => ({ key, ...repo }));

      // Search each enabled repository
      for (const repo of enabledRepos) {
        searchPromises.push(
          this.searchRepository(repo, query, gameSlug, options)
            .catch(error => {
              console.error(`Error searching ${repo.name}:`, error);
              return { results: [], total: 0, repository: repo.key };
            })
        );
      }

      const results = await Promise.all(searchPromises);
      
      // Combine and deduplicate results
      const combinedResults = this.combineSearchResults(results, query);
      
      // Apply filtering and sorting
      const filteredResults = this.filterAndSortResults(combinedResults, {
        category,
        nsfw,
        sortBy
      });

      // Apply pagination
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedResults = filteredResults.slice(startIndex, endIndex);

      return {
        results: paginatedResults,
        total: filteredResults.length,
        page,
        limit,
        totalPages: Math.ceil(filteredResults.length / limit),
        repositories: enabledRepos.map(repo => repo.key)
      };

    } catch (error) {
      console.error('Error in cross-repository search:', error);
      throw error;
    }
  }

  /**
   * Search a specific repository
   */
  async searchRepository(repo, query, gameSlug, options) {
    switch (repo.key) {
      case 'nexus':
        return this.searchNexusMods(repo, query, gameSlug, options);
      case 'steam':
        return this.searchSteamWorkshop(repo, query, gameSlug, options);
      case 'moddb':
        return this.searchModDB(repo, query, gameSlug, options);
      case 'github':
        return this.searchGitHub(repo, query, gameSlug, options);
      default:
        return { results: [], total: 0, repository: repo.key };
    }
  }

  /**
   * Search Nexus Mods
   */
  async searchNexusMods(repo, query, gameSlug, options) {
    if (!repo.apiKey) {
      return { results: [], total: 0, repository: repo.key };
    }

    try {
      const gameId = await this.getNexusGameId(gameSlug);
      if (!gameId) {
        return { results: [], total: 0, repository: repo.key };
      }

      const response = await axios.get(`${repo.baseUrl}/games/${gameId}/mods`, {
        headers: { 'apikey': repo.apiKey },
        params: {
          q: query,
          limit: options.limit || 50,
          offset: (options.page - 1) * (options.limit || 50)
        }
      });

      const results = response.data.results.map(mod => ({
        id: mod.mod_id,
        name: mod.name,
        description: mod.summary,
        author: mod.author,
        downloads: mod.downloads,
        rating: mod.rating,
        image: mod.picture_url,
        repository: 'nexus',
        repositoryUrl: `https://www.nexusmods.com/${gameSlug}/mods/${mod.mod_id}`,
        category: mod.category_name,
        version: mod.version,
        fileSize: mod.file_size,
        uploadDate: mod.uploaded_time,
        lastUpdated: mod.updated_time
      }));

      return {
        results,
        total: response.data.total,
        repository: repo.key
      };

    } catch (error) {
      console.error('Nexus Mods search error:', error);
      return { results: [], total: 0, repository: repo.key };
    }
  }

  /**
   * Search Steam Workshop
   */
  async searchSteamWorkshop(repo, query, gameSlug, options) {
    try {
      const appId = await this.getSteamAppId(gameSlug);
      if (!appId) {
        return { results: [], total: 0, repository: repo.key };
      }

      const response = await axios.get(`${repo.baseUrl}/ISteamWorkshop/QueryFiles/v1`, {
        params: {
          appid: appId,
          search_text: query,
          numperpage: options.limit || 50,
          page: options.page || 1,
          query_type: 1, // Search by text
          filetype: 0, // All file types
          sort_method: 'relevance'
        }
      });

      if (!response.data.response || !response.data.response.publishedfiledetails) {
        return { results: [], total: 0, repository: repo.key };
      }

      const results = response.data.response.publishedfiledetails.map(mod => ({
        id: mod.publishedfileid,
        name: mod.title,
        description: mod.description,
        author: mod.creator,
        downloads: mod.subscriptions || 0,
        rating: mod.vote_data?.score || 0,
        image: mod.preview_url,
        repository: 'steam',
        repositoryUrl: `https://steamcommunity.com/sharedfiles/filedetails/?id=${mod.publishedfileid}`,
        category: 'Steam Workshop',
        version: mod.time_updated,
        fileSize: mod.file_size || 0,
        uploadDate: mod.time_created,
        lastUpdated: mod.time_updated
      }));

      return {
        results,
        total: response.data.response.total || 0,
        repository: repo.key
      };

    } catch (error) {
      console.error('Steam Workshop search error:', error);
      return { results: [], total: 0, repository: repo.key };
    }
  }

  /**
   * Search ModDB
   */
  async searchModDB(repo, query, gameSlug, options) {
    try {
      // ModDB doesn't have a public API, so we'll simulate results
      // In a real implementation, you'd need to scrape or use their RSS feeds
      const mockResults = [
        {
          id: `moddb_${Date.now()}_1`,
          name: `ModDB ${query} Mod`,
          description: `A ${query} mod found on ModDB`,
          author: 'ModDB Author',
          downloads: Math.floor(Math.random() * 1000),
          rating: Math.random() * 5,
          image: null,
          repository: 'moddb',
          repositoryUrl: 'https://moddb.com',
          category: 'ModDB',
          version: '1.0',
          fileSize: 0,
          uploadDate: new Date().toISOString(),
          lastUpdated: new Date().toISOString()
        }
      ];

      return {
        results: mockResults,
        total: mockResults.length,
        repository: repo.key
      };

    } catch (error) {
      console.error('ModDB search error:', error);
      return { results: [], total: 0, repository: repo.key };
    }
  }

  /**
   * Search GitHub
   */
  async searchGitHub(repo, query, gameSlug, options) {
    if (!repo.apiKey) {
      return { results: [], total: 0, repository: repo.key };
    }

    try {
      const searchQuery = `${query} ${gameSlug} mod`;
      const response = await axios.get(`${repo.baseUrl}/search/repositories`, {
        headers: { 'Authorization': `token ${repo.apiKey}` },
        params: {
          q: searchQuery,
          sort: 'stars',
          order: 'desc',
          per_page: options.limit || 50,
          page: options.page || 1
        }
      });

      const results = response.data.items.map(repo => ({
        id: repo.id,
        name: repo.name,
        description: repo.description,
        author: repo.owner.login,
        downloads: repo.stargazers_count,
        rating: repo.stargazers_count,
        image: repo.owner.avatar_url,
        repository: 'github',
        repositoryUrl: repo.html_url,
        category: 'GitHub Repository',
        version: repo.default_branch,
        fileSize: 0,
        uploadDate: repo.created_at,
        lastUpdated: repo.updated_at
      }));

      return {
        results,
        total: response.data.total_count,
        repository: repo.key
      };

    } catch (error) {
      console.error('GitHub search error:', error);
      return { results: [], total: 0, repository: repo.key };
    }
  }

  /**
   * Get trending mods for a game
   */
  async getTrendingMods(gameSlug, timeRange = 'week') {
    try {
      const cacheKey = `trending_${gameSlug}_${timeRange}`;
      const cached = this.cache.get(cacheKey);
      
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }

      const trendingPromises = [];
      const enabledRepos = Object.entries(this.repositories)
        .filter(([key, repo]) => repo.enabled)
        .map(([key, repo]) => ({ key, ...repo }));

      for (const repo of enabledRepos) {
        trendingPromises.push(
          this.getTrendingFromRepository(repo, gameSlug, timeRange)
            .catch(error => {
              console.error(`Error getting trending from ${repo.name}:`, error);
              return [];
            })
        );
      }

      const results = await Promise.all(trendingPromises);
      const combinedResults = results.flat();
      
      // Sort by popularity (downloads, rating, etc.)
      const sortedResults = combinedResults.sort((a, b) => {
        const scoreA = (a.downloads || 0) + (a.rating || 0) * 100;
        const scoreB = (b.downloads || 0) + (b.rating || 0) * 100;
        return scoreB - scoreA;
      });

      const trendingData = sortedResults.slice(0, 20);
      
      // Cache the results
      this.cache.set(cacheKey, {
        data: trendingData,
        timestamp: Date.now()
      });

      return trendingData;

    } catch (error) {
      console.error('Error getting trending mods:', error);
      return [];
    }
  }

  /**
   * Get trending mods from a specific repository
   */
  async getTrendingFromRepository(repo, gameSlug, timeRange) {
    switch (repo.key) {
      case 'nexus':
        return this.getNexusTrending(repo, gameSlug, timeRange);
      case 'steam':
        return this.getSteamTrending(repo, gameSlug, timeRange);
      default:
        return [];
    }
  }

  /**
   * Get trending mods from Nexus
   */
  async getNexusTrending(repo, gameSlug, timeRange) {
    if (!repo.apiKey) return [];

    try {
      const gameId = await this.getNexusGameId(gameSlug);
      if (!gameId) return [];

      const response = await axios.get(`${repo.baseUrl}/games/${gameId}/mods/trending`, {
        headers: { 'apikey': repo.apiKey },
        params: { time_range: timeRange }
      });

      return response.data.results.map(mod => ({
        id: mod.mod_id,
        name: mod.name,
        description: mod.summary,
        author: mod.author,
        downloads: mod.downloads,
        rating: mod.rating,
        image: mod.picture_url,
        repository: 'nexus',
        repositoryUrl: `https://www.nexusmods.com/${gameSlug}/mods/${mod.mod_id}`,
        trending: true
      }));

    } catch (error) {
      console.error('Nexus trending error:', error);
      return [];
    }
  }

  /**
   * Get trending mods from Steam
   */
  async getSteamTrending(repo, gameSlug, timeRange) {
    try {
      const appId = await this.getSteamAppId(gameSlug);
      if (!appId) return [];

      const response = await axios.get(`${repo.baseUrl}/ISteamWorkshop/QueryFiles/v1`, {
        params: {
          appid: appId,
          numperpage: 20,
          sort_method: 'trending',
          query_type: 0
        }
      });

      if (!response.data.response || !response.data.response.publishedfiledetails) {
        return [];
      }

      return response.data.response.publishedfiledetails.map(mod => ({
        id: mod.publishedfileid,
        name: mod.title,
        description: mod.description,
        author: mod.creator,
        downloads: mod.subscriptions || 0,
        rating: mod.vote_data?.score || 0,
        image: mod.preview_url,
        repository: 'steam',
        repositoryUrl: `https://steamcommunity.com/sharedfiles/filedetails/?id=${mod.publishedfileid}`,
        trending: true
      }));

    } catch (error) {
      console.error('Steam trending error:', error);
      return [];
    }
  }

  /**
   * Get mod recommendations based on installed mods
   */
  async getModRecommendations(installedMods, gameSlug, options = {}) {
    try {
      const { limit = 10 } = options;
      
      // Analyze installed mods to understand user preferences
      const preferences = this.analyzeUserPreferences(installedMods);
      
      // Search for mods that match preferences
      const searchQuery = this.buildRecommendationQuery(preferences, gameSlug);
      const searchResults = await this.searchMods(searchQuery, gameSlug, { limit: limit * 2 });
      
      // Score and rank results based on preferences
      const scoredResults = searchResults.results.map(mod => ({
        ...mod,
        recommendationScore: this.calculateRecommendationScore(mod, preferences),
        reason: this.generateRecommendationReason(mod, preferences)
      }));
      
      // Sort by recommendation score and return top results
      const recommendations = scoredResults
        .sort((a, b) => b.recommendationScore - a.recommendationScore)
        .slice(0, limit);
      
      return recommendations;

    } catch (error) {
      console.error('Error getting mod recommendations:', error);
      return [];
    }
  }

  /**
   * Analyze user preferences from installed mods
   */
  analyzeUserPreferences(installedMods) {
    const preferences = {
      categories: new Map(),
      authors: new Map(),
      themes: new Map(),
      complexity: 'medium'
    };

    installedMods.forEach(mod => {
      // Count category preferences
      if (mod.category) {
        preferences.categories.set(mod.category, (preferences.categories.get(mod.category) || 0) + 1);
      }
      
      // Count author preferences
      if (mod.author) {
        preferences.authors.set(mod.author, (preferences.authors.get(mod.author) || 0) + 1);
      }
      
      // Analyze themes from mod names and descriptions
      const themes = this.extractThemes(mod.name, mod.description);
      themes.forEach(theme => {
        preferences.themes.set(theme, (preferences.themes.get(theme) || 0) + 1);
      });
    });

    return preferences;
  }

  /**
   * Extract themes from mod names and descriptions
   */
  extractThemes(name, description) {
    const text = `${name} ${description}`.toLowerCase();
    const themes = [];
    
    const themeKeywords = {
      'graphics': ['graphics', 'visual', 'texture', 'model', 'animation'],
      'gameplay': ['gameplay', 'mechanics', 'combat', 'ai', 'balance'],
      'content': ['content', 'quest', 'story', 'character', 'world'],
      'ui': ['ui', 'interface', 'hud', 'menu', 'overlay'],
      'audio': ['audio', 'sound', 'music', 'voice', 'ambient']
    };

    Object.entries(themeKeywords).forEach(([theme, keywords]) => {
      if (keywords.some(keyword => text.includes(keyword))) {
        themes.push(theme);
      }
    });

    return themes;
  }

  /**
   * Build search query based on user preferences
   */
  buildRecommendationQuery(preferences, gameSlug) {
    const topCategories = Array.from(preferences.categories.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([category]) => category);
    
    const topThemes = Array.from(preferences.themes.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([theme]) => theme);
    
    const queryParts = [...topCategories, ...topThemes];
    return queryParts.join(' ');
  }

  /**
   * Calculate recommendation score for a mod
   */
  calculateRecommendationScore(mod, preferences) {
    let score = 0;
    
    // Category preference
    if (mod.category && preferences.categories.has(mod.category)) {
      score += preferences.categories.get(mod.category) * 10;
    }
    
    // Author preference
    if (mod.author && preferences.authors.has(mod.author)) {
      score += preferences.authors.get(mod.author) * 15;
    }
    
    // Theme preference
    const modThemes = this.extractThemes(mod.name, mod.description);
    modThemes.forEach(theme => {
      if (preferences.themes.has(theme)) {
        score += preferences.themes.get(theme) * 8;
      }
    });
    
    // Popularity bonus
    score += Math.min(mod.downloads || 0, 10000) / 1000;
    score += (mod.rating || 0) * 2;
    
    return score;
  }

  /**
   * Generate reason for recommendation
   */
  generateRecommendationReason(mod, preferences) {
    const reasons = [];
    
    if (mod.category && preferences.categories.has(mod.category)) {
      reasons.push(`You like ${mod.category} mods`);
    }
    
    if (mod.author && preferences.authors.has(mod.author)) {
      reasons.push(`From an author you trust`);
    }
    
    const modThemes = this.extractThemes(mod.name, mod.description);
    const matchingThemes = modThemes.filter(theme => preferences.themes.has(theme));
    if (matchingThemes.length > 0) {
      reasons.push(`Matches your ${matchingThemes.join(', ')} preferences`);
    }
    
    if (mod.downloads > 5000) {
      reasons.push('Popular in the community');
    }
    
    if (mod.rating > 4) {
      reasons.push('Highly rated');
    }
    
    return reasons.join('. ') || 'Recommended based on your preferences';
  }

  /**
   * Combine search results from multiple repositories
   */
  combineSearchResults(results, query) {
    const combined = [];
    const seenIds = new Set();
    
    results.forEach(repoResult => {
      repoResult.results.forEach(mod => {
        // Create unique ID to prevent duplicates
        const uniqueId = `${mod.repository}_${mod.id}`;
        
        if (!seenIds.has(uniqueId)) {
          seenIds.add(uniqueId);
          combined.push({
            ...mod,
            uniqueId,
            sourceRepository: mod.repository
          });
        }
      });
    });
    
    return combined;
  }

  /**
   * Filter and sort combined results
   */
  filterAndSortResults(results, options) {
    let filtered = results;
    
    // Apply NSFW filtering
    if (!options.nsfw) {
      filtered = filtered.filter(mod => {
        const text = `${mod.name} ${mod.description}`.toLowerCase();
        const nsfwKeywords = ['nsfw', 'adult', 'explicit', 'mature'];
        return !nsfwKeywords.some(keyword => text.includes(keyword));
      });
    }
    
    // Apply category filtering
    if (options.category) {
      filtered = filtered.filter(mod => 
        mod.category && mod.category.toLowerCase().includes(options.category.toLowerCase())
      );
    }
    
    // Apply sorting
    switch (options.sortBy) {
      case 'downloads':
        filtered.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
        break;
      case 'rating':
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'date':
        filtered.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
        break;
      case 'relevance':
      default:
        // Relevance is already handled by individual repository APIs
        break;
    }
    
    return filtered;
  }

  /**
   * Get Nexus game ID from game slug
   */
  async getNexusGameId(gameSlug) {
    // This would typically be a mapping or API call
    const gameMapping = {
      'cyberpunk2077': '4340',
      'skyrim': '110',
      'fallout4': '1151',
      'baldursgate3': '12345'
    };
    
    return gameMapping[gameSlug] || null;
  }

  /**
   * Get Steam app ID from game slug
   */
  async getSteamAppId(gameSlug) {
    // This would typically be a mapping or API call
    const gameMapping = {
      'cyberpunk2077': '1091500',
      'skyrim': '72850',
      'fallout4': '377160',
      'baldursgate3': '1086940'
    };
    
    return gameMapping[gameSlug] || null;
  }

  /**
   * Get mod details from a specific repository
   */
  async getModDetails(repoKey, modId, gameSlug) {
    const repo = this.repositories[repoKey];
    if (!repo || !repo.enabled) {
      throw new Error(`Repository ${repoKey} is not available`);
    }

    try {
      switch (repoKey) {
        case 'nexus':
          return await this.getNexusModDetails(repo, modId, gameSlug);
        case 'steam':
          return await this.getSteamModDetails(repo, modId, gameSlug);
        default:
          throw new Error(`Repository ${repoKey} not implemented`);
      }
    } catch (error) {
      console.error(`Error getting mod details from ${repoKey}:`, error);
      throw error;
    }
  }

  /**
   * Get detailed mod information from Nexus
   */
  async getNexusModDetails(repo, modId, gameSlug) {
    if (!repo.apiKey) {
      throw new Error('Nexus API key not configured');
    }

    const response = await axios.get(`${repo.baseUrl}/games/${gameSlug}/mods/${modId}`, {
      headers: { 'apikey': repo.apiKey }
    });

    const mod = response.data;
    return {
      id: mod.mod_id,
      name: mod.name,
      description: mod.description,
      author: mod.author,
      downloads: mod.downloads,
      rating: mod.rating,
      image: mod.picture_url,
      repository: 'nexus',
      repositoryUrl: `https://www.nexusmods.com/${gameSlug}/mods/${mod.mod_id}`,
      category: mod.category_name,
      version: mod.version,
      fileSize: mod.file_size,
      uploadDate: mod.uploaded_time,
      lastUpdated: mod.updated_time,
      files: mod.files || [],
      endorsements: mod.endorsements || 0,
      requirements: mod.requirements || []
    };
  }

  /**
   * Get detailed mod information from Steam
   */
  async getSteamModDetails(repo, modId, gameSlug) {
    const response = await axios.get(`${repo.baseUrl}/ISteamWorkshop/QueryFiles/v1`, {
      params: {
        publishedfileids: [modId]
      }
    });

    if (!response.data.response || !response.data.response.publishedfiledetails) {
      throw new Error('Mod not found');
    }

    const mod = response.data.response.publishedfiledetails[0];
    return {
      id: mod.publishedfileid,
      name: mod.title,
      description: mod.description,
      author: mod.creator,
      downloads: mod.subscriptions || 0,
      rating: mod.vote_data?.score || 0,
      image: mod.preview_url,
      repository: 'steam',
      repositoryUrl: `https://steamcommunity.com/sharedfiles/filedetails/?id=${mod.publishedfileid}`,
      category: 'Steam Workshop',
      version: mod.time_updated,
      fileSize: mod.file_size || 0,
      uploadDate: mod.time_created,
      lastUpdated: mod.time_updated,
      files: [],
      endorsements: 0,
      requirements: []
    };
  }
}

module.exports = ModRepositoryAggregator;
