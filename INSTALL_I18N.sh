#!/bin/bash
# ========================================
# i18n Installation & Setup Commands
# ========================================
# Copy and paste these commands into your terminal
# Run from the SmartFarmAssist-1 directory
# ========================================

echo "🚀 Starting i18n setup for SmartFarmAssist..."

# ========================================
# STEP 1: Install Core i18n Packages
# ========================================
echo "📦 Installing core i18n packages..."
npm install i18next react-i18next

# ========================================
# STEP 2: Install Device Language Detection
# ========================================
echo "📦 Installing device language detection..."
npm install react-native-localize

# ========================================
# STEP 3: Verify AsyncStorage (should already be installed)
# ========================================
echo "📦 Verifying AsyncStorage..."
npm install @react-native-async-storage/async-storage

# ========================================
# STEP 4: Install Codemod Dependencies (OPTIONAL)
# ========================================
echo "📦 Installing codemod dependencies (optional)..."
npm install --save-dev @babel/parser @babel/traverse @babel/generator @babel/types

# ========================================
# STEP 5: Verify Installation
# ========================================
echo ""
echo "✅ Verifying all packages installed..."
npm list i18next react-i18next react-native-localize @react-native-async-storage/async-storage

# ========================================
# STEP 6: Quick Test
# ========================================
echo ""
echo "🧪 Starting app to test i18n setup..."
echo "After app launches:"
echo "  1. Navigate to Home screen"
echo "  2. Tap 'English' and 'हिंदी' buttons"
echo "  3. Verify text changes language"
echo "  4. Close and restart app"
echo "  5. Verify language persists"
echo ""
npm start

# ========================================
# Additional Commands (Reference)
# ========================================

# Auto-convert hardcoded strings (preview):
# node scripts/codemod-i18n.js --dry-run

# Auto-convert hardcoded strings (apply):
# node scripts/codemod-i18n.js --apply

# Generate CSV mapping of conversions:
# node scripts/codemod-i18n.js --apply --output conversions.csv

# Run tests (if created):
# npm test -- src/__tests__/i18n.test.js

# ========================================
# Done!
# ========================================
echo ""
echo "✨ i18n setup complete!"
echo ""
echo "📚 Next steps:"
echo "  1. Review HomeScreen.example.jsx for reference"
echo "  2. Migrate screens one-by-one using useTranslation() hook"
echo "  3. Keep en.json and hi.json in sync"
echo "  4. Test language switching after each screen"
echo ""
echo "📖 Full guide: I18N_SETUP_GUIDE.md"
echo "⚡ Quick ref: I18N_QUICK_REFERENCE.txt"
echo ""
