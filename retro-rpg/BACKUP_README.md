# Retro RPG Backup Guide

## 🎮 Automatic Backup

Your Retro RPG project has been automatically backed up to:
```
C:\Users\rober\OneDrive\Documents\GameBackups\RetroRPG_Backup_2025-08-18_21-40-36.zip
```

## 📁 Manual Backup Options

### Option 1: Using NPM Script
```bash
npm run backup-rpg
```

### Option 2: Direct PowerShell
```bash
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup-retro-rpg-simple.ps1
```

### Option 3: Manual Copy
Simply copy the `retro-rpg` folder to your desired backup location.

## 🔄 What Gets Backed Up

The backup includes:
- ✅ Complete game source code (`index.html`)
- ✅ All game assets and resources
- ✅ Combat system implementation
- ✅ NPC and quest systems
- ✅ Enemy AI and mechanics
- ✅ UI and rendering systems
- ✅ Player progression and stats

## 📅 Backup Naming Convention

Backups are automatically named with timestamps:
```
RetroRPG_Backup_YYYY-MM-DD_HH-MM-SS.zip
```

## 🗂️ Backup Location

Default backup directory:
```
C:\Users\rober\OneDrive\Documents\GameBackups\
```

## 🚀 Restoring from Backup

To restore your game:
1. Extract the `.zip` backup file
2. Copy the contents back to your project directory
3. Open `index.html` in your browser

## 💡 Pro Tips

- **Regular Backups**: Run `npm run backup-rpg` before major changes
- **Multiple Versions**: Keep several backup versions for safety
- **Cloud Sync**: The backup folder syncs with OneDrive automatically
- **Before Testing**: Always backup before testing new features

## 🎯 Current Game Features (Backed Up)

- **Movement System**: WASD/Arrow key controls with collision detection
- **Combat System**: Turn-based battles with 3 enemy types (Goblin, Wolf, Troll)
- **NPC System**: Interactive characters with dialogue trees
- **Quest System**: Herb collection quest with rewards
- **Inventory System**: Gold and item management
- **Level System**: Experience points and character progression
- **Interactive Objects**: Chests, signs, coins, and magic herbs
- **Visual Effects**: Animations, health bars, and UI overlays

Your Retro RPG is now safely backed up! 🎉


