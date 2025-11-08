# ETT - Ephemeral Text Transfer

**Anonymous, secure text transfer between devices with zero accounts and zero tracking.**

![ETT Main Interface](screenshots/main-interphase.png)

![ETT Statistics](screenshots/effstats.png)

## The Problem

You're on your desktop and need to transfer an SSH key to your phone. Or you need to get an API token from your laptop to your tablet. Or you want to send a config snippet to yourself without using email or cloud services that harvest your data.

Traditional solutions require:
- Creating accounts
- Trusting third parties with your data
- Dealing with permanent storage
- Accepting tracking and data collection

## The Solution

ETT is a dead-simple anonymous clipboard service:

1. **Store**: Paste your text + create a two-field password (word + number)
2. **Retrieve**: Open ETT on any device, enter your password
3. **Auto-delete**: Text expires after 1 hour

No accounts. No tracking. No permanent storage. No nonsense.

## Features

- **Two-field password system**: Word + Number combination
- **100KB text capacity**: Large enough for most use cases (SSH keys, API tokens, configs, code snippets)
- **1-hour auto-deletion**: Automatic cleanup ensures nothing lingers
- **Zero backend retention**: Text is encrypted and temporary (see source code)
- **No accounts required**: Truly anonymous
- **No tracking**: No cookies, no analytics, no data collection
- **Self-hostable**: Run your own instance in minutes

## Use Cases

- Transfer SSH keys between devices
- Share API tokens securely
- Move configuration files
- Quick code snippet sharing
- Temporary credential passing
- Cross-device clipboard sync

## Privacy & Security

**What we DON'T collect:**
- Email addresses
- IP addresses
- User accounts
- Browsing history
- Analytics data
- Anything

**How it works:**
- Text is stored with a hash of your password
- Only retrievable with the exact word + number combination
- Automatically deleted after 1 hour
- Backend PHP is included in this repo - verify for yourself

**Trust but verify:** All source code is in this repository. Read `bridge.php` to see exactly what happens to your data.

## Installation

### Quick Start (Static Hosting)

1. Clone this repository
2. Upload `index.html`, `bridge.js`, and `bridge.php` to any PHP-enabled web host
3. Done. That's it.

### Requirements

- PHP 7.0+ (for backend storage)
- Writable `bridge_data/` directory (automatically created)

### Self-Hosting

```bash
# Clone the repo
git clone https://github.com/clarkezyz/ett.git
cd ett

# Ensure bridge_data directory exists with proper permissions
mkdir -p bridge_data
chmod 755 bridge_data

# Point your web server to the directory
# Works with Apache, Nginx, or any PHP-capable server
```

### Docker (Optional)

```dockerfile
FROM php:8-apache
COPY . /var/www/html/
RUN mkdir -p /var/www/html/bridge_data && chmod 755 /var/www/html/bridge_data
```

## Usage

### Storing Text

1. Open ETT in your browser
2. Paste your text in the "Store Text" section
3. Create a password:
   - **Word**: Any memorable word
   - **Number**: Any number (up to 10 digits)
4. Click "Store Text"
5. Remember your password

### Retrieving Text

1. Open ETT on any device
2. Enter your password in the "Retrieve Text" section:
   - **Word**: Same word you used
   - **Number**: Same number you used
3. Click "Retrieve Text"
4. Your text appears - copy it immediately
5. Text auto-deletes after retrieval or after 1 hour

## Technical Details

### Architecture

- **Frontend**: Vanilla JavaScript (no frameworks, no dependencies)
- **Backend**: Simple PHP storage with file-based persistence
- **Storage**: JSON files in `bridge_data/` directory
- **Security**: Password hashing, automatic cleanup, no user tracking

### File Structure

```
ett/
├── index.html       # Frontend interface
├── bridge.js        # Client-side logic
├── bridge.php       # Backend API
├── bridge_data/     # Temporary storage (auto-created)
└── README.md        # This file
```

### API Endpoints

**POST /bridge.php?action=store**
- Stores text with password hash
- Returns success/error status

**POST /bridge.php?action=retrieve**
- Retrieves text by password
- Auto-deletes after retrieval

**GET /bridge.php?action=status**
- Returns system statistics (active entries count)

### Automatic Cleanup

- Text expires after 1 hour
- Expired entries deleted on next backend request
- No manual cleanup required

## Browser Compatibility

Works in all modern browsers:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Contributing

This is a simple, focused tool. Contributions welcome for:
- Bug fixes
- Security improvements
- Documentation improvements

Please keep PRs focused and maintain the zero-dependency philosophy.

## Why ETT?

Built out of frustration with existing solutions that:
- Require accounts for simple tasks
- Track everything you do
- Store data permanently
- Over-complicate simple problems

ETT does one thing well: **anonymous ephemeral text transfer**.

## License

MIT License - see LICENSE file

## Credits

Created by Clarke Zyz (2025)

Part of the ZL.md suite of privacy-focused productivity tools.

## FAQ

**Q: Is this secure for sensitive data?**
A: ETT uses password hashing and temporary storage, but for highly sensitive data (like production passwords), use a dedicated password manager. ETT is designed for temporary transfers, not permanent storage.

**Q: What happens after 1 hour?**
A: Text is automatically deleted from the server. No recovery is possible.

**Q: Can I increase the storage time?**
A: Yes - edit the `$expirationTime` variable in `bridge.php` (default: 3600 seconds = 1 hour)

**Q: What if someone guesses my password?**
A: Use a unique word + number combination. The two-field system makes brute force impractical for short-lived data.

**Q: Does this work offline?**
A: No, it requires a backend server for storage. However, both devices need internet only briefly (to store/retrieve).

**Q: Can I use this commercially?**
A: Yes, MIT license allows commercial use. Please credit the original project.

## Support

Open an issue on GitHub for bugs or questions.

---

**ETT - Because text transfer shouldn't require selling your soul to big tech.**
