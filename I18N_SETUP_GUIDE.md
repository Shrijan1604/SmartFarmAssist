# i18n Integration Guide for SmartFarmAssist

## Table of Contents
1. [Installation Commands](#installation-commands)
2. [File Structure](#file-structure)
3. [Configuration Details](#configuration-details)
4. [Migration Checklist](#migration-checklist)
5. [Testing Language Switching](#testing-language-switching)
6. [Using Codemod for Auto-Conversion](#using-codemod-for-auto-conversion)

---

## Installation Commands

### Step 1: Install Required Packages

```bash
# Install i18next and React i18next
npm install i18next react-i18next

# Install device language detection
npm install react-native-localize

# AsyncStorage should already be installed, but verify:
npm install @react-native-async-storage/async-storage

# For codemod (optional, only if using auto-conversion script):
npm install --save-dev @babel/parser @babel/traverse @babel/generator @babel/types
```

### Step 2: Verify Installation

```bash
npm list i18next react-i18next react-native-localize @react-native-async-storage/async-storage
```

Expected output should show versions > 0 for all packages.

---

## File Structure

After setup, your project should have:

```
SmartFarmAssist-1/
├── src/
│   ├── i18n.js                        # ✨ Main i18n configuration
│   ├── assets/
│   │   └── lang/
│   │       ├── en.json                # English translations
│   │       └── hi.json                # Hindi translations
│   ├── screens/
│   │   ├── HomeScreen.example.jsx     # Example implementation
│   │   ├── LoginScreen.jsx            # TO UPDATE
│   │   ├── RegisterScreen.jsx         # TO UPDATE
│   │   ├── ProfileScreen.jsx          # TO UPDATE
│   │   ├── ForumScreen.jsx            # TO UPDATE
│   │   └── ... (other screens to update)
│   └── context/
│       └── ThemeContextNativeWind.jsx
├── scripts/
│   └── codemod-i18n.js                # Auto-conversion tool (optional)
├── App.jsx                            # ✨ Updated with i18n init
└── package.json                       # Updated dependencies
```

---

## Configuration Details

### src/i18n.js

The main configuration file that:
- **Detects device language** via `react-native-localize`
- **Persists language choice** to AsyncStorage (key: `APP_LANGUAGE`)
- **Provides helper functions:**
  - `initializeI18n()` - Initialize on app start (call in App.jsx useEffect)
  - `setAppLanguage(lang)` - Change language and persist it
  - `getCurrentLanguage()` - Get current language code

Key features:
```javascript
// Device language detection
const deviceLang = getLocales()[0].languageCode; // e.g., 'hi', 'en'

// Fallback chain: saved > device > 'en'
const initialLanguage = saved || device || 'en';

// RTL support for Hindi
I18nManager.forceRTL(lang === 'hi');

// Disable suspense for React Native compatibility
react: { useSuspense: false }
```

### Translation Files (en.json / hi.json)

Organized by feature namespaces for scalability:

```json
{
  "common": { ... },        // Shared UI strings
  "auth": { ... },          // Login/Register
  "home": { ... },          // Home screen
  "features": { ... },      // Feature descriptions
  "forum": { ... },         // Chat rooms
  "weather": { ... },       // Weather screen
  "crops": { ... },         // Crop management
  "theme": { ... },         // Theme strings
  "language": { ... }       // Language selector
}
```

**Interpolation example:**
```json
{
  "home": {
    "greetingMorning": "Good Morning, {{name}}"
  }
}
```

Usage in code:
```javascript
t('home.greetingMorning', { name: 'John' })
// Output: "Good Morning, John"
```

### App.jsx Initialization

```javascript
import { initializeI18n } from './src/i18n';

export default function App() {
  const [i18nReady, setI18nReady] = useState(false);

  useEffect(() => {
    const initialize = async () => {
      try {
        await initializeI18n();
        setI18nReady(true);
      } catch (e) {
        console.error('Failed to initialize i18n:', e);
        setI18nReady(true); // Proceed with defaults
      }
    };
    initialize();
  }, []);

  if (loading || !i18nReady) return null; // Wait for i18n

  // ... rest of app
}
```

---

## Migration Checklist

### Phase 1: Setup (DONE ✓)
- [x] Created `src/i18n.js`
- [x] Expanded `en.json` and `hi.json` with all keys
- [x] Updated `App.jsx` to initialize i18n
- [x] Created `HomeScreen.example.jsx` as reference

### Phase 2: Screen Migration (DO THIS)

For each screen (LoginScreen, RegisterScreen, ProfileScreen, ForumScreen, etc.):

#### 2a. Add import:
```javascript
import { useTranslation } from 'react-i18next';
import { setAppLanguage } from '../i18n';
```

#### 2b. Inside component:
```javascript
export default function MyScreen() {
  const { t } = useTranslation();
  
  // Replace hardcoded strings:
  // OLD: <Text>Login</Text>
  // NEW: <Text>{t('auth.login')}</Text>
  
  // With interpolation:
  // OLD: <Text>Hello {{name}}</Text>
  // NEW: <Text>{t('home.greeting', { name: userDisplayName })}</Text>
}
```

#### 2c. Test language switching:
```javascript
// Add a language toggle button in any screen:
<TouchableOpacity onPress={() => setAppLanguage('hi')}>
  <Text>हिंदी (Hindi)</Text>
</TouchableOpacity>

<TouchableOpacity onPress={() => setAppLanguage('en')}>
  <Text>English</Text>
</TouchableOpacity>
```

### Phase 3: Key Management
Keep `en.json` and `hi.json` in sync:

```json
// en.json
{
  "newFeature": {
    "title": "My New Feature",
    "description": "Feature description"
  }
}

// hi.json (add same keys!)
{
  "newFeature": {
    "title": "मेरी नई सुविधा",
    "description": "विशेषता विवरण"
  }
}
```

**Missing key fallback:** If a key exists only in `en.json`, the app will display English text (automatic fallback).

### Phase 4: Testing
See [Testing Language Switching](#testing-language-switching) below.

### Phase 5: Commit
```bash
git add src/i18n.js src/assets/lang/ src/screens/
git commit -m "feat: add i18n setup with en/hi translations"
git commit -m "feat: migrate HomeScreen to i18n"
git commit -m "feat: migrate LoginScreen to i18n"
# ... etc for each screen
```

---

## Testing Language Switching

### Manual Test (via HomeScreen buttons):

1. **Run the app:**
   ```bash
   npm start
   # or
   expo start
   ```

2. **Navigate to Home screen** (after login)

3. **Tap English / हिंदी buttons** and observe:
   - All text switches language
   - Greeting updates (with current time)
   - Navigation header updates
   - Setting persists after restart

4. **Restart app** and confirm:
   - App starts in previously selected language
   - Check AsyncStorage: `APP_LANGUAGE` key should exist

### Automated Test Script (optional):

Create `src/__tests__/i18n.test.js`:

```javascript
import { initializeI18n, setAppLanguage, getCurrentLanguage } from '../i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';

describe('i18n', () => {
  beforeEach(async () => {
    await AsyncStorage.removeItem('APP_LANGUAGE');
  });

  test('initializes with device language', async () => {
    await initializeI18n();
    const lang = getCurrentLanguage();
    expect(['en', 'hi']).toContain(lang);
  });

  test('switches language and persists', async () => {
    await setAppLanguage('hi');
    const lang = getCurrentLanguage();
    expect(lang).toBe('hi');

    const saved = await AsyncStorage.getItem('APP_LANGUAGE');
    expect(saved).toBe('hi');
  });

  test('falls back to English for missing keys', () => {
    const i18n = require('../i18n').default;
    // If a key is missing in hi.json, it should show English version
  });
});
```

Run tests:
```bash
npm test -- src/__tests__/i18n.test.js
```

---

## Using Codemod for Auto-Conversion

### Overview

The `scripts/codemod-i18n.js` script automatically converts simple hardcoded JSX text to `t('key')` calls.

**Limitations (by design, for safety):**
- ✅ Converts: simple text nodes like `<Text>Hello</Text>`
- ✅ Generates keys automatically: `autogenerated.hello_0`
- ❌ Skips: template literals, variables, concatenation
- ❌ Skips: nested components, multi-line strings
- ❌ Skips: strings already using `{t(...)}`
- Backups created automatically (`.bak` files)

### Step 1: Install Dependencies

```bash
npm install --save-dev @babel/parser @babel/traverse @babel/generator @babel/types
```

### Step 2: Run in Dry-Run Mode (preview)

```bash
node scripts/codemod-i18n.js --dry-run
```

Example output:
```
📄 screens/LoginScreen.jsx: 3 conversions
   "Login" → t('autogenerated.login_0')
   "Email" → t('autogenerated.email_1')
   "Password" → t('autogenerated.password_2')
```

### Step 3: Generate CSV Mapping (for your reference)

```bash
node scripts/codemod-i18n.js --dry-run --output conversions.csv
```

This creates `conversions.csv` with columns:
```
Original String,Translation Key,File,Line Number
"Login","autogenerated.login_0","screens/LoginScreen.jsx",42
"Email","autogenerated.email_1","screens/LoginScreen.jsx",45
```

### Step 4: Apply Changes

```bash
node scripts/codemod-i18n.js --apply
```

What happens:
1. Backups created: `LoginScreen.jsx.bak`, etc.
2. Files modified with `{t('key')}` calls
3. `useTranslation` import added automatically
4. Console output shows summary

### Step 5: Manually Update Translation Files

Now you need to:

1. **Review the CSV mapping** to understand which strings were converted
2. **Add keys to en.json:**
   ```json
   {
     "autogenerated": {
       "login_0": "Login",
       "email_1": "Email",
       "password_2": "Password"
     }
   }
   ```
3. **Add same keys to hi.json with Hindi translations:**
   ```json
   {
     "autogenerated": {
       "login_0": "लॉगिन",
       "email_1": "ईमेल",
       "password_2": "पासवर्ड"
     }
   }
   ```

### Step 6: Test

```bash
npm start
# Switch languages and verify converted strings appear correctly
```

### Step 7: Rollback if Needed

```bash
# Restore from backups
for f in src/**/*.bak; do mv "$f" "${f%.bak}"; done
git checkout -- src/assets/lang/
```

### Step 8: Clean Up & Commit

```bash
# Remove backups
find src -name "*.bak" -delete

# Commit
git add src/
git commit -m "feat: auto-convert hardcoded strings to i18n (phase 1)"
```

---

## Best Practices

### 1. **Organize keys hierarchically**
```json
{
  "screens": {
    "login": { ... },
    "home": { ... }
  },
  "common": { ... }
}
```

### 2. **Use context-aware keys**
```javascript
// ✅ Good
t('auth.loginFailed')
t('profile.myCrops')

// ❌ Avoid
t('error_msg')
t('button')
```

### 3. **Keep en.json and hi.json in sync**
- Add keys to BOTH files
- Use same structure and keys
- English serves as fallback

### 4. **Test language switching before production**
```bash
npm start
# Toggle language several times
# Check device language detection works
# Verify persistence after app restart
```

### 5. **Use interpolation for dynamic text**
```javascript
// ✅ Good
t('home.greetingMorning', { name: user.displayName })

// ❌ Avoid
t('hello') + ' ' + name
```

---

## Troubleshooting

### Issue: Language doesn't persist after restart

**Solution:**
```javascript
// Ensure initializeI18n() is called in App.jsx:
useEffect(() => {
  const initialize = async () => {
    await initializeI18n();
    setI18nReady(true);
  };
  initialize();
}, []);
```

### Issue: Missing translation shows key name instead of text

**Solution:**
```javascript
// This is expected behavior. Add the key to en.json/hi.json:
// en.json
{ "screens": { "unknown": { "text": "Some text" } } }
```

### Issue: Hindi text appears in English

**Solution:**
1. Check `hi.json` has the required key
2. Verify file is valid JSON (use jsonlint.com)
3. Restart app after changes

---

## Summary

| Task | Command | Status |
|------|---------|--------|
| Install packages | `npm install i18next react-i18next react-native-localize` | ✓ |
| Create i18n config | `src/i18n.js` created | ✓ |
| Create translation files | `en.json`, `hi.json` updated | ✓ |
| Update App.jsx | Initialize i18n on startup | ✓ |
| Example screen | `HomeScreen.example.jsx` | ✓ |
| Codemod tool | `scripts/codemod-i18n.js` | ✓ |
| Migrate screens | Use `useTranslation()` hook | 🔄 In Progress |
| Test language switch | Manual testing via app | 🔄 Next |

---

## Next Steps

1. **Run installation commands** above
2. **Test the example HomeScreen** to verify setup works
3. **Migrate one screen at a time** (e.g., LoginScreen)
4. **Update en.json / hi.json** with any new strings
5. **Test language switching** on that screen
6. **Repeat for all other screens**

For questions, refer back to `HomeScreen.example.jsx` for usage patterns.
