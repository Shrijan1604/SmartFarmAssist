@echo off
REM ========================================
REM i18n Installation & Setup Commands (Windows)
REM ========================================
REM Copy and paste these commands into your terminal
REM Run from the SmartFarmAssist-1 directory (PowerShell or CMD)
REM ========================================

echo.
echo 🚀 Starting i18n setup for SmartFarmAssist...
echo.

REM ========================================
REM STEP 1: Install Core i18n Packages
REM ========================================
echo 📦 Installing core i18n packages...
call npm install i18next react-i18next

REM ========================================
REM STEP 2: Install Device Language Detection
REM ========================================
echo 📦 Installing device language detection...
call npm install react-native-localize

REM ========================================
REM STEP 3: Verify AsyncStorage
REM ========================================
echo 📦 Verifying AsyncStorage...
call npm install @react-native-async-storage/async-storage

REM ========================================
REM STEP 4: Install Codemod Dependencies (OPTIONAL)
REM ========================================
echo 📦 Installing codemod dependencies (optional)...
call npm install --save-dev @babel/parser @babel/traverse @babel/generator @babel/types

REM ========================================
REM STEP 5: Verify Installation
REM ========================================
echo.
echo ✅ Verifying all packages installed...
call npm list i18next react-i18next react-native-localize @react-native-async-storage/async-storage

REM ========================================
REM STEP 6: Quick Test
REM ========================================
echo.
echo 🧪 Starting app to test i18n setup...
echo.
echo After app launches:
echo   1. Navigate to Home screen
echo   2. Tap 'English' and 'हिंदी' buttons
echo   3. Verify text changes language
echo   4. Close and restart app
echo   5. Verify language persists
echo.
pause
call npm start

REM ========================================
REM Additional Commands (Reference)
REM ========================================
REM
REM Auto-convert hardcoded strings (preview):
REM node scripts/codemod-i18n.js --dry-run
REM
REM Auto-convert hardcoded strings (apply):
REM node scripts/codemod-i18n.js --apply
REM
REM Generate CSV mapping of conversions:
REM node scripts/codemod-i18n.js --apply --output conversions.csv

REM ========================================
REM Done!
REM ========================================
echo.
echo ✨ i18n setup complete!
echo.
echo 📚 Next steps:
echo   1. Review HomeScreen.example.jsx for reference
echo   2. Migrate screens one-by-one using useTranslation() hook
echo   3. Keep en.json and hi.json in sync
echo   4. Test language switching after each screen
echo.
echo 📖 Full guide: I18N_SETUP_GUIDE.md
echo ⚡ Quick ref: I18N_QUICK_REFERENCE.txt
echo.
pause
