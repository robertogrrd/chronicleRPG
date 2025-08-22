# 🎮 Retro RPG - Movement Foundation

A pixel-perfect retro RPG built with vanilla JavaScript and HTML5 Canvas.

## ✨ Current Features

### 🚶‍♂️ Player Movement
- **WASD** or **Arrow Keys** for movement
- Smooth pixel-perfect movement with 2px speed
- Direction-aware sprite rendering (up, down, left, right)
- Boundary collision detection

### 🎨 Visual System
- **512x384** canvas with 16x16 tile grid
- Pixel-perfect rendering (no anti-aliasing)
- Retro color palette with dark green grass background
- Grid overlay for classic RPG feel

### 🎭 Animation System
- Walking animation with 4-frame cycle
- Arm and leg movement during walking
- Direction-based face rendering
- 200ms animation timing

### 🎮 Game Elements
- **Player Character**: Blue tunic hero with brown hair
- **Environment**: Trees and rocks as decorative elements
- **UI**: Health bar with color-coded status (green/yellow/red)
- **Stats Display**: Position coordinates and level/HP info

## 🚀 How to Run

1. Open `index.html` in any modern web browser
2. Use **WASD** or **Arrow Keys** to move the character
3. Watch the walking animation and position updates

## 🔮 Development Roadmap

### Phase 2: World Building
- [ ] Tile-based map system
- [ ] Collision detection with environment
- [ ] Multiple map areas/rooms
- [ ] Door/transition system

### Phase 3: Combat & Interaction
- [ ] Enemy NPCs
- [ ] Turn-based combat system
- [ ] Inventory system
- [ ] Item collection

### Phase 4: Story & Progression
- [ ] Quest system
- [ ] Character stats (STR, DEX, etc.)
- [ ] Experience and leveling
- [ ] Save/load functionality

### Phase 5: Polish & Features
- [ ] Sound effects and music
- [ ] Particle effects
- [ ] Multiple character classes
- [ ] Equipment system

## 🛠️ Technical Details

- **Engine**: Vanilla JavaScript ES6+
- **Rendering**: HTML5 Canvas 2D Context
- **Input**: Keyboard event handling
- **Animation**: RequestAnimationFrame loop
- **Architecture**: Class-based game object system

## 🎯 Design Principles

- **Pixel Perfect**: No anti-aliasing, crisp retro graphics
- **Smooth Movement**: Responsive controls with consistent timing
- **Modular Code**: Clean separation of rendering, input, and game logic
- **Performance**: Efficient rendering with minimal redraws

## 📁 Project Structure

```
retro-rpg/
├── index.html          # Main game file
├── README.md           # This documentation
└── assets/             # Future: sprites, sounds, maps
```

---

*Built with ❤️ for retro gaming enthusiasts*
